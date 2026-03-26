import { getRedisClient } from '@/config/redis'
import { AppError } from '@/utils/errors'
import { Transaction } from '@/models/Transaction'
import { Notification } from '@/models/Notification'
import { Product } from '@/models/Product'
import { NotificationRepository } from '@/modules/notifications/notification.repository'
import { notificationService } from '@/modules/notifications/notification.service'
import { transactionService } from '@/modules/transactions/transaction.service'
import stockTakeService from '@/modules/stockTakes/stockTake.service'
import StockTake from '@/models/StockTake'
import { Warehouse } from '@/models/Warehouse'
import crypto from 'crypto'
import { mobileRepository } from './mobile.repository'
import type {
  MobileMetaResponse,
  MobileMutationResult,
  MobileSyncMeta,
  MobileSyncQuery,
  MobileSyncResponse,
} from './mobile.types'
import type {
  MobileMutationInput,
  MobileStockTakeCountInput,
  MobileTransactionsBatchInput,
} from './mobile.schema'

const MAX_MUTATIONS_PER_PUSH = 100
const MAX_DELTA_RECORDS_PER_COLLECTION = 500
const MAX_BACKDATED_HOURS = 72
const MAX_BARCODES_PER_BATCH_SCAN = 50

const notificationRepository = new NotificationRepository()

function parseWarehouseIds(csv?: string): string[] | undefined {
  if (!csv) return undefined
  const parsed = csv
    .split(',')
    .map((value) => value.trim())
    .filter(Boolean)
  return parsed.length > 0 ? parsed : undefined
}

function toIso(dateValue: Date | string | undefined): string {
  if (!dateValue) return new Date().toISOString()
  const parsed = typeof dateValue === 'string' ? new Date(dateValue) : dateValue
  return parsed.toISOString()
}

function mapMobileTransactionType(type: string): string {
  const mapping: Record<string, string> = {
    stock_in: 'STOCK_IN',
    stock_out: 'STOCK_OUT',
    transfer: 'TRANSFER',
    adjustment_add: 'ADJUSTMENT',
    adjustment_remove: 'ADJUSTMENT',
    return_customer: 'RETURN_IN',
    return_to_supplier: 'RETURN_OUT',
    damaged: 'DAMAGED',
  }

  return mapping[type] ?? 'ADJUSTMENT'
}

function flattenStockLevels(products: any[]): any[] {
  const result: any[] = []
  for (const product of products) {
    const stock = Array.isArray(product.warehouseStock) ? product.warehouseStock : []
    for (const row of stock) {
      result.push({
        productId: String(product._id),
        warehouseId: row.warehouseId,
        binLocation: row.location ?? null,
        quantity: row.quantity ?? 0,
        availableQty: Math.max((row.quantity ?? 0) - (row.reservedQuantity ?? 0), 0),
        reservedQty: row.reservedQuantity ?? 0,
        incomingQty: 0,
        updatedAt: toIso(product.updatedAt),
      })
    }
  }

  if (result.length > MAX_DELTA_RECORDS_PER_COLLECTION) {
    return result.slice(0, MAX_DELTA_RECORDS_PER_COLLECTION)
  }

  return result
}

async function getDuplicateMutation(
  tenantId: string,
  idempotencyKey: string,
): Promise<{ serverEntityId?: string; serverUpdatedAt?: string } | null> {
  try {
    const cached = await getRedisClient().get(`mobile:mutation:${tenantId}:${idempotencyKey}`)
    if (!cached) return null
    return JSON.parse(cached) as { serverEntityId?: string; serverUpdatedAt?: string }
  } catch {
    return null
  }
}

async function cacheMutationResult(
  tenantId: string,
  idempotencyKey: string,
  result: { serverEntityId?: string; serverUpdatedAt?: string },
): Promise<void> {
  try {
    await getRedisClient().set(
      `mobile:mutation:${tenantId}:${idempotencyKey}`,
      JSON.stringify(result),
      'EX',
      60 * 60 * 24 * 30,
    )
  } catch {
    // best effort cache
  }
}

function makeWeakEtag(data: unknown): string {
  const hash = crypto.createHash('md5').update(JSON.stringify(data)).digest('hex')
  return `W/'${hash}'`
}

async function getScanCached(tenantId: string, barcode: string): Promise<any | null> {
  try {
    const cached = await getRedisClient().get(`scan:${tenantId}:${barcode}`)
    return cached ? JSON.parse(cached) : null
  } catch {
    return null
  }
}

async function setScanCached(tenantId: string, barcode: string, payload: unknown): Promise<void> {
  try {
    await getRedisClient().set(`scan:${tenantId}:${barcode}`, JSON.stringify(payload), 'EX', 30)
  } catch {
    // best effort cache write
  }
}

export const mobileService = {
  getMeta(input: {
    tier: string
    limits: {
      maxUsers: number
      maxWarehouses: number
      maxSkus: number
      maxTransactionsPerMonth: number
    }
    features: Record<string, boolean>
  }): MobileMetaResponse {
    return {
      plan: input.tier,
      limits: input.limits,
      features: input.features,
      sync: {
        maxMutationsPerPush: MAX_MUTATIONS_PER_PUSH,
        maxBarcodesPerBatchScan: 50,
        maxDeltaRecordsPerCollection: MAX_DELTA_RECORDS_PER_COLLECTION,
        maxBackdatedHours: MAX_BACKDATED_HOURS,
      },
      serverTime: new Date().toISOString(),
    }
  },

  async getSyncDelta(input: {
    tenantId: string
    userId: string
    warehouseIdsFromAuth: string[]
    query: MobileSyncQuery
  }): Promise<{ data: MobileSyncResponse; meta: MobileSyncMeta }> {
    const sinceDate = input.query.since ? new Date(input.query.since) : new Date(0)
    if (Number.isNaN(sinceDate.getTime())) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Invalid since timestamp')
    }

    const requestedWarehouseIds = parseWarehouseIds(input.query.warehouses)
    const scopedWarehouseIds =
      requestedWarehouseIds && input.warehouseIdsFromAuth.length > 0
        ? requestedWarehouseIds.filter((id) => input.warehouseIdsFromAuth.includes(id))
        : requestedWarehouseIds ?? (input.warehouseIdsFromAuth.length > 0 ? input.warehouseIdsFromAuth : undefined)

    const [
      products,
      warehouses,
      transactions,
      suppliers,
      notifications,
    ] = await Promise.all([
      mobileRepository.getProductDelta(input.tenantId, sinceDate),
      mobileRepository.getWarehouseDelta(input.tenantId, sinceDate, MAX_DELTA_RECORDS_PER_COLLECTION, scopedWarehouseIds),
      mobileRepository.getTransactionDelta(input.tenantId, sinceDate, MAX_DELTA_RECORDS_PER_COLLECTION, scopedWarehouseIds),
      mobileRepository.getSupplierDelta(input.tenantId, sinceDate),
      mobileRepository.getNotificationDelta(input.tenantId, input.userId, sinceDate),
    ])

    const stockLevelsUpdated = flattenStockLevels([...products.created, ...products.updated])

    const data: MobileSyncResponse = {
      products: {
        created: products.created,
        updated: products.updated,
        deletedIds: products.deletedIds,
      },
      warehouses: {
        created: warehouses.created,
        updated: warehouses.updated,
        deletedIds: warehouses.deletedIds,
      },
      stockLevels: {
        updated: stockLevelsUpdated,
      },
      transactions: {
        created: transactions.created,
      },
      suppliers: {
        created: suppliers.created,
        updated: suppliers.updated,
        deletedIds: suppliers.deletedIds,
      },
      notifications: {
        created: notifications.created,
      },
    }

    const hasMore =
      products.truncated ||
      warehouses.truncated ||
      transactions.truncated ||
      suppliers.truncated ||
      notifications.truncated ||
      stockLevelsUpdated.length >= MAX_DELTA_RECORDS_PER_COLLECTION

    const totalChanges =
      products.created.length +
      products.updated.length +
      products.deletedIds.length +
      warehouses.created.length +
      warehouses.updated.length +
      warehouses.deletedIds.length +
      stockLevelsUpdated.length +
      transactions.created.length +
      suppliers.created.length +
      suppliers.updated.length +
      suppliers.deletedIds.length +
      notifications.created.length

    return {
      data,
      meta: {
        serverTime: new Date().toISOString(),
        hasMore,
        nextCursor: hasMore ? (input.query.cursor ?? new Date().toISOString()) : null,
        totalChanges,
      },
    }
  },

  async pushMutations(input: {
    tenantId: string
    userId: string
    mutations: MobileMutationInput[]
  }): Promise<{ results: MobileMutationResult[]; meta: { totalSubmitted: number; successful: number; duplicate: number; failed: number; rejected: number } }> {
    if (input.mutations.length > MAX_MUTATIONS_PER_PUSH) {
      throw new AppError(400, 'TOO_MANY_MUTATIONS', `Maximum ${MAX_MUTATIONS_PER_PUSH} mutations per push request`)
    }

    const results: MobileMutationResult[] = []

    let successful = 0
    let duplicate = 0
    let failed = 0
    let rejected = 0

    for (const mutation of input.mutations) {
      try {
        if (!mutation.idempotencyKey) {
          rejected += 1
          results.push({
            id: mutation.id,
            status: 'rejected',
            error: {
              code: 'VALIDATION_ERROR',
              message: 'idempotencyKey is required',
            },
          })
          continue
        }

        const existing = await getDuplicateMutation(input.tenantId, mutation.idempotencyKey)
        if (existing) {
          duplicate += 1
          results.push({
            id: mutation.id,
            status: 'duplicate',
            serverEntityId: existing.serverEntityId,
            serverUpdatedAt: existing.serverUpdatedAt,
          })
          continue
        }

        if (mutation.type === 'transaction.create') {
          const transactedAtRaw = (mutation.payload.transactedAt as string | undefined) ?? mutation.createdAt
          const transactedAt = new Date(transactedAtRaw)

          if (Number.isNaN(transactedAt.getTime())) {
            rejected += 1
            results.push({
              id: mutation.id,
              status: 'rejected',
              error: { code: 'VALIDATION_ERROR', message: 'Invalid transactedAt' },
            })
            continue
          }

          const oldestAllowed = new Date(Date.now() - MAX_BACKDATED_HOURS * 60 * 60 * 1000)
          if (transactedAt < oldestAllowed) {
            rejected += 1
            results.push({
              id: mutation.id,
              status: 'rejected',
              error: { code: 'TOO_OLD', message: 'transactedAt cannot be more than 72 hours in the past' },
            })
            continue
          }

          const productId = String(mutation.payload.productId ?? '')
          const product = await mobileRepository.getProductById(input.tenantId, productId)
          if (!product) {
            failed += 1
            results.push({
              id: mutation.id,
              status: 'failed',
              error: { code: 'NOT_FOUND', message: 'Product not found' },
            })
            continue
          }

          const quantity = Number(mutation.payload.quantity ?? 0)
          if (!Number.isFinite(quantity) || quantity <= 0) {
            rejected += 1
            results.push({
              id: mutation.id,
              status: 'rejected',
              error: { code: 'VALIDATION_ERROR', message: 'quantity must be greater than 0' },
            })
            continue
          }

          const txTypeRaw = String(mutation.payload.type ?? 'adjustment_add')
          const txType = mapMobileTransactionType(txTypeRaw)

          const created = await Transaction.create({
            tenantId: input.tenantId,
            type: txType,
            status: 'completed',
            productId: String(product._id),
            sku: product.sku,
            productName: product.name,
            warehouseId: String(mutation.payload.warehouseId ?? ''),
            toWarehouseId: mutation.payload.toWarehouseId ? String(mutation.payload.toWarehouseId) : undefined,
            quantity: Math.trunc(quantity),
            unitCost: Number(product.costPrice ?? 0),
            totalCost: Math.trunc(quantity) * Number(product.costPrice ?? 0),
            notes: typeof mutation.payload.notes === 'string' ? mutation.payload.notes : undefined,
            performedBy: input.userId,
            metadata: {
              source: 'mobile',
              transactedAt: transactedAt.toISOString(),
              idempotencyKey: mutation.idempotencyKey,
            },
          })

          const payload = {
            serverEntityId: String(created._id),
            serverUpdatedAt: toIso(created.updatedAt),
          }

          await cacheMutationResult(input.tenantId, mutation.idempotencyKey, payload)

          successful += 1
          results.push({
            id: mutation.id,
            status: 'success',
            serverEntityId: payload.serverEntityId,
            serverUpdatedAt: payload.serverUpdatedAt,
          })
          continue
        }

        if (mutation.type === 'transaction.approve') {
          const transactionId = String(mutation.payload.transactionId ?? '')
          const updated = await Transaction.findOneAndUpdate(
            { _id: transactionId, tenantId: input.tenantId },
            {
              $set: {
                status: 'approved',
                approvedBy: input.userId,
                approvedAt: new Date(),
                updatedAt: new Date(),
              },
            },
            { new: true },
          )

          if (!updated) {
            failed += 1
            results.push({
              id: mutation.id,
              status: 'failed',
              error: { code: 'NOT_FOUND', message: 'Transaction not found' },
            })
            continue
          }

          await cacheMutationResult(input.tenantId, mutation.idempotencyKey, {
            serverEntityId: String(updated._id),
            serverUpdatedAt: toIso(updated.updatedAt),
          })

          successful += 1
          results.push({
            id: mutation.id,
            status: 'success',
            serverEntityId: String(updated._id),
            serverUpdatedAt: toIso(updated.updatedAt),
          })
          continue
        }

        if (mutation.type === 'notification.mark_read' || mutation.type === 'notification.dismiss') {
          const notificationId = String(mutation.payload.notificationId ?? '')
          const update =
            mutation.type === 'notification.mark_read'
              ? { isRead: true, readAt: new Date() }
              : { isDismissed: true, dismissedAt: new Date() }

          const updated = await Notification.findOneAndUpdate(
            { _id: notificationId, tenantId: input.tenantId },
            { $set: update },
            { new: true },
          )

          if (!updated) {
            failed += 1
            results.push({
              id: mutation.id,
              status: 'failed',
              error: { code: 'NOT_FOUND', message: 'Notification not found' },
            })
            continue
          }

          await cacheMutationResult(input.tenantId, mutation.idempotencyKey, {
            serverEntityId: String(updated._id),
            serverUpdatedAt: toIso(updated.createdAt),
          })

          successful += 1
          results.push({
            id: mutation.id,
            status: 'success',
            serverEntityId: String(updated._id),
            serverUpdatedAt: toIso(updated.createdAt),
          })
          continue
        }

        if (mutation.type === 'product.update') {
          const productId = String(mutation.payload.productId ?? '')
          const patch: Record<string, unknown> = {}

          if (typeof mutation.payload.name === 'string') patch.name = mutation.payload.name
          if (typeof mutation.payload.barcode === 'string') patch.barcode = mutation.payload.barcode
          if (typeof mutation.payload.status === 'string') patch.status = mutation.payload.status
          if (typeof mutation.payload.reorderPoint === 'number') patch.reorderPoint = mutation.payload.reorderPoint

          const updated = await Product.findOneAndUpdate(
            { _id: productId, tenantId: input.tenantId },
            { $set: patch },
            { new: true },
          )

          if (!updated) {
            failed += 1
            results.push({
              id: mutation.id,
              status: 'failed',
              error: { code: 'NOT_FOUND', message: 'Product not found' },
            })
            continue
          }

          await cacheMutationResult(input.tenantId, mutation.idempotencyKey, {
            serverEntityId: String(updated._id),
            serverUpdatedAt: toIso(updated.updatedAt),
          })

          successful += 1
          results.push({
            id: mutation.id,
            status: 'success',
            serverEntityId: String(updated._id),
            serverUpdatedAt: toIso(updated.updatedAt),
          })
          continue
        }

        rejected += 1
        results.push({
          id: mutation.id,
          status: 'rejected',
          error: {
            code: 'UNSUPPORTED_MUTATION',
            message: `${mutation.type} is not supported in the current backend build`,
          },
        })
      } catch (error) {
        failed += 1
        const message = error instanceof Error ? error.message : 'Mutation failed'
        results.push({
          id: mutation.id,
          status: 'failed',
          error: {
            code: 'INTERNAL_ERROR',
            message,
          },
        })
      }
    }

    return {
      results,
      meta: {
        totalSubmitted: input.mutations.length,
        successful,
        duplicate,
        failed,
        rejected,
      },
    }
  },

  async getCatalogDelta(input: {
    tenantId: string
    warehouseIdsFromAuth: string[]
  }): Promise<{ data: any[]; etag: string }> {
    const data = await mobileRepository.getCatalogDelta(
      input.tenantId,
      input.warehouseIdsFromAuth.length > 0 ? input.warehouseIdsFromAuth : undefined,
    )
    return { data, etag: makeWeakEtag(data) }
  },

  async getWarehousesMine(input: {
    tenantId: string
    warehouseIdsFromAuth: string[]
  }): Promise<{ data: any[]; etag: string }> {
    const data = await mobileRepository.getWarehousesMine(
      input.tenantId,
      input.warehouseIdsFromAuth.length > 0 ? input.warehouseIdsFromAuth : undefined,
    )
    return { data, etag: makeWeakEtag(data) }
  },

  async getNotifications(input: {
    tenantId: string
    userId: string
  }): Promise<{ notifications: any[]; unreadCount: number }> {
    const [notifications, unreadCount] = await Promise.all([
      mobileRepository.getNotifications(input.tenantId, input.userId),
      notificationRepository.countUnread(input.tenantId, input.userId),
    ])

    return {
      notifications,
      unreadCount,
    }
  },

  async getDashboard(input: {
    tenantId: string
    userId: string
    warehouseIdsFromAuth: string[]
  }): Promise<{ data: any; etag: string }> {
    const data = await mobileRepository.getDashboardSummary(
      input.tenantId,
      input.userId,
      input.warehouseIdsFromAuth.length > 0 ? input.warehouseIdsFromAuth : undefined,
    )
    return { data, etag: makeWeakEtag(data) }
  },

  async upsertDeviceToken(input: {
    tenantId: string
    userId: string
    tier: string
    token: string
    platform: 'ios' | 'android' | 'web'
  }): Promise<void> {
    await notificationService.upsertDeviceToken(
      input.tenantId,
      input.userId,
      { token: input.token, platform: input.platform },
      input.tier,
    )
  },

  async deleteDeviceToken(input: {
    tenantId: string
    userId: string
    tier: string
    token: string
  }): Promise<void> {
    await notificationService.deleteDeviceToken(input.tenantId, input.userId, input.token, input.tier)
  },

  async scanBarcode(input: {
    tenantId: string
    barcode: string
    warehouseIdsFromAuth: string[]
  }): Promise<any> {
    const cached = await getScanCached(input.tenantId, input.barcode)
    if (cached) {
      return cached
    }

    const product = await mobileRepository.findProductForScan(input.tenantId, input.barcode)
    if (!product) {
      const notFound = { found: false, barcode: input.barcode }
      await setScanCached(input.tenantId, input.barcode, notFound)
      return notFound
    }

    const stock = Array.isArray(product.warehouseStock) ? product.warehouseStock : []
    const scopedStock =
      input.warehouseIdsFromAuth.length > 0
        ? stock.filter((row: { warehouseId: string }) => input.warehouseIdsFromAuth.includes(String(row.warehouseId)))
        : stock

    const warehouseIds = scopedStock.map((row: { warehouseId: string }) => String(row.warehouseId))
    const warehouses = warehouseIds.length
      ? await Warehouse.find(
          { tenantId: input.tenantId, _id: { $in: warehouseIds } },
          { _id: 1, name: 1 },
        ).lean()
      : []

    const warehouseMap = new Map(warehouses.map((w) => [String(w._id), w.name]))

    const [lastTransaction, pendingApprovals] = await Promise.all([
      mobileRepository.getLastTransactionForProduct(input.tenantId, String(product._id)),
      mobileRepository.getPendingApprovalsCount(input.tenantId, String(product._id)),
    ])

    const response = {
      found: true,
      product: {
        _id: String(product._id),
        name: product.name,
        sku: product.sku,
        barcode: product.barcode,
        unit: product.unitOfMeasure,
        imageUrl: Array.isArray(product.images) ? product.images[0] ?? null : null,
        categoryName: product.category ?? null,
        variantSkus: [],
      },
      matchedVariantSku: null,
      stockLevels: scopedStock.map((row: { warehouseId: string; location?: string; quantity?: number; reservedQuantity?: number }) => ({
        warehouseId: row.warehouseId,
        warehouseName: warehouseMap.get(String(row.warehouseId)) ?? null,
        zoneId: null,
        zoneName: null,
        binLocation: row.location ?? null,
        quantity: row.quantity ?? 0,
        availableQty: Math.max((row.quantity ?? 0) - (row.reservedQuantity ?? 0), 0),
        reservedQty: row.reservedQuantity ?? 0,
      })),
      lastTransaction: lastTransaction
        ? {
            type: lastTransaction.type,
            quantity: lastTransaction.quantity,
            createdAt: toIso(lastTransaction.createdAt),
            createdByName: lastTransaction.performedBy,
          }
        : null,
      pendingApprovals,
    }

    await setScanCached(input.tenantId, input.barcode, response)
    return response
  },

  async scanBatch(input: {
    tenantId: string
    barcodes: string[]
    warehouseIdsFromAuth: string[]
  }): Promise<{ results: Record<string, any> }> {
    if (input.barcodes.length > MAX_BARCODES_PER_BATCH_SCAN) {
      throw new AppError(400, 'VALIDATION_ERROR', `Maximum ${MAX_BARCODES_PER_BATCH_SCAN} barcodes per batch scan`)
    }

    const results: Record<string, any> = {}
    for (const barcode of input.barcodes) {
      results[barcode] = await this.scanBarcode({
        tenantId: input.tenantId,
        barcode,
        warehouseIdsFromAuth: input.warehouseIdsFromAuth,
      })
    }

    return { results }
  },

  async createTransactionsBatch(input: {
    tenantId: string
    userId: string
    requester: { features: Record<string, boolean>; tier: string }
    payload: MobileTransactionsBatchInput
  }): Promise<{
    results: Array<{
      index: number
      status: 'success' | 'failed'
      transactionId?: string
      error?: { code: string; message: string }
    }>
    summary: { submitted: number; successful: number; failed: number }
  }> {
    const results: Array<{
      index: number
      status: 'success' | 'failed'
      transactionId?: string
      error?: { code: string; message: string }
    }> = []

    let successful = 0
    let failed = 0

    for (let index = 0; index < input.payload.transactions.length; index += 1) {
      const item = input.payload.transactions[index]

      try {
        const unitCost = item.unitCost ?? 0
        let createdId: string | undefined

        if (item.type === 'stock_in') {
          const warehouseId = item.warehouseId ?? item.toWarehouseId
          if (!warehouseId) {
            throw new AppError(400, 'VALIDATION_ERROR', 'warehouseId is required for stock_in')
          }

          const created = await transactionService.createStockIn(input.tenantId, input.userId, {
            productId: item.productId,
            warehouseId,
            quantity: item.quantity,
            unitCost,
            reference: item.reference,
            notes: item.notes,
            requiresApproval: item.requiresApproval ?? false,
          })
          createdId = created.id
        } else if (item.type === 'stock_out') {
          const warehouseId = item.warehouseId ?? item.fromWarehouseId
          if (!warehouseId) {
            throw new AppError(400, 'VALIDATION_ERROR', 'warehouseId is required for stock_out')
          }

          const created = await transactionService.createStockOut(input.tenantId, input.userId, {
            productId: item.productId,
            warehouseId,
            quantity: item.quantity,
            unitCost,
            reference: item.reference,
            notes: item.notes,
            requiresApproval: item.requiresApproval ?? false,
          })
          createdId = created.id
        } else if (item.type === 'transfer') {
          const fromWarehouseId = item.fromWarehouseId ?? item.warehouseId
          const toWarehouseId = item.toWarehouseId
          if (!fromWarehouseId || !toWarehouseId) {
            throw new AppError(400, 'VALIDATION_ERROR', 'fromWarehouseId and toWarehouseId are required for transfer')
          }

          const created = await transactionService.createTransfer(
            input.tenantId,
            input.userId,
            {
              productId: item.productId,
              fromWarehouseId,
              toWarehouseId,
              quantity: item.quantity,
              unitCost,
              reference: item.reference,
              notes: item.notes,
              requiresApproval: item.requiresApproval ?? false,
            },
            input.requester,
          )
          createdId = created.id
        } else {
          const warehouseId = item.warehouseId ?? item.fromWarehouseId
          if (!warehouseId) {
            throw new AppError(400, 'VALIDATION_ERROR', 'warehouseId is required for adjustment')
          }

          const signedQty = item.type === 'adjustment_remove' ? -item.quantity : item.quantity

          const created = await transactionService.createAdjustment(input.tenantId, input.userId, {
            productId: item.productId,
            warehouseId,
            quantity: signedQty,
            unitCost,
            reference: item.reference,
            notes: item.notes ?? 'Mobile batch adjustment',
          })
          createdId = created.id
        }

        successful += 1
        results.push({
          index,
          status: 'success',
          transactionId: createdId,
        })
      } catch (error) {
        failed += 1
        const message = error instanceof Error ? error.message : 'Failed to create transaction'
        results.push({
          index,
          status: 'failed',
          error: {
            code: 'TRANSACTION_CREATE_FAILED',
            message,
          },
        })
      }
    }

    return {
      results,
      summary: {
        submitted: input.payload.transactions.length,
        successful,
        failed,
      },
    }
  },

  async countStockTakeLine(input: {
    tenantId: string
    stockTakeId: string
    payload: MobileStockTakeCountInput
    requester: { features: Record<string, boolean>; tier: string }
  }): Promise<any> {
    return stockTakeService.updateCountLine(
      input.tenantId,
      input.stockTakeId,
      input.payload.lineIndex,
      {
        countedQty: input.payload.countedQty,
        recount: input.payload.recount,
        notes: input.payload.notes,
      },
      input.requester,
    )
  },

  async getStockTakeProgress(input: {
    tenantId: string
    stockTakeId: string
  }): Promise<{ counted: number; total: number; remaining: number; completedPct: number; status: string }> {
    const stockTake = await StockTake.findOne(
      {
        _id: input.stockTakeId,
        tenantId: input.tenantId,
        deletedAt: null,
      },
      {
        status: 1,
        countLines: 1,
      },
    ).lean()

    if (!stockTake) {
      throw new AppError(404, 'NOT_FOUND', 'Stock take not found')
    }

    const total = Array.isArray(stockTake.countLines) ? stockTake.countLines.length : 0
    const counted = Array.isArray(stockTake.countLines)
      ? stockTake.countLines.filter((line: any) => line.countedQty !== null && line.countedQty !== undefined).length
      : 0

    const remaining = Math.max(total - counted, 0)
    const completedPct = total === 0 ? 0 : Math.round((counted / total) * 10000) / 100

    return {
      counted,
      total,
      remaining,
      completedPct,
      status: String(stockTake.status),
    }
  },
}
