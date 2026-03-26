import mongoose from 'mongoose'
import { nanoid } from 'nanoid'
import { TransactionRepository } from './transaction.repository'
import { NotFoundError } from '@/utils/errors'
import { Transaction, Warehouse, Product } from '@/models'
import { FEATURES, TRANSACTION_TYPES, TRANSACTION_STATUSES } from '@/constants'
import { assertFeatureEnabled } from '@/utils/featureAccess'
import { isWarehouseFrozen } from '@/utils/stockTakeFreeze'
import { getRedisClient } from '@/config/redis'
import { webhookService } from '@/modules/webhooks/webhook.service'
import type { ITransaction } from '@/models/Transaction'
import type { IWarehouse } from '@/models/Warehouse'
import type { TransactionResponse, TransactionStats } from './transaction.types'
import type {
  ListTransactionsInput,
  StockInInput,
  StockOutInput,
  TransferInput,
  AdjustmentInput,
} from './transaction.schema'
import { ValidationError } from '@/utils/errors'

const repo = new TransactionRepository()

// Resolve warehouse names in one query
async function resolveWarehouseNames(tenantId: string, ids: string[]): Promise<Map<string, string>> {
  if (ids.length === 0) return new Map()
  const warehouses = await (Warehouse as mongoose.Model<IWarehouse>).find(
    { tenantId, _id: { $in: ids } },
    { _id: 1, name: 1 },
  ).lean()
  return new Map(warehouses.map((w) => [String(w._id), w.name]))
}

function toTransactionResponse(tx: ITransaction, nameMap: Map<string, string>): TransactionResponse {
  return {
    id: String(tx._id),
    tenantId: tx.tenantId,
    type: tx.type,
    status: tx.status,
    productId: tx.productId,
    sku: tx.sku,
    productName: tx.productName,
    warehouseId: tx.warehouseId,
    warehouseName: nameMap.get(tx.warehouseId) ?? tx.warehouseId,
    toWarehouseId: tx.toWarehouseId,
    toWarehouseName: tx.toWarehouseId ? (nameMap.get(tx.toWarehouseId) ?? tx.toWarehouseId) : undefined,
    quantity: tx.quantity,
    unitCost: tx.unitCost,
    totalCost: tx.totalCost,
    reference: tx.reference,
    notes: tx.notes,
    supplierId: tx.supplierId,
    performedBy: tx.performedBy,
    approvedBy: tx.approvedBy,
    approvedAt: tx.approvedAt?.toISOString(),
    rejectedBy: tx.rejectedBy,
    rejectedAt: tx.rejectedAt?.toISOString(),
    rejectionReason: tx.rejectionReason,
    createdAt: tx.createdAt.toISOString(),
    updatedAt: tx.updatedAt.toISOString(),
  }
}

// Fetch product snapshot for creating a transaction
async function getProductSnapshot(tenantId: string, productId: string): Promise<{ sku: string; name: string }> {
  const product = await (Product as mongoose.Model<any>).findOne({ tenantId, _id: productId }).lean() as { sku: string; name: string } | null
  if (!product) throw new NotFoundError('Product')
  return product
}

/**
 * Atomically apply a stock delta (+/-) to a product's warehouseStock subdocument.
 * If no entry exists for the warehouse yet (and delta > 0), inserts a new one.
 */
async function applyStockChange(
  tenantId: string,
  productId: string,
  warehouseId: string,
  delta: number,
): Promise<void> {
  if (delta === 0) return

  // Try to increment/decrement the existing warehouse sub-document
  const result = await (Product as mongoose.Model<any>).updateOne(
    { tenantId, _id: productId, 'warehouseStock.warehouseId': warehouseId },
    { $inc: { 'warehouseStock.$.quantity': delta } },
  )

  // No existing entry for this warehouse — push a new one (only for positive delta)
  if (result.matchedCount === 0 && delta > 0) {
    await (Product as mongoose.Model<any>).updateOne(
      { tenantId, _id: productId },
      {
        $push: {
          warehouseStock: { warehouseId, quantity: delta, reservedQuantity: 0 },
        },
      },
    )
  }
}

async function assertWarehouseNotFrozenForOutbound(tenantId: string, warehouseId: string): Promise<void> {
  const frozen = await isWarehouseFrozen(tenantId, warehouseId)
  if (frozen) {
    throw new ValidationError('Warehouse is currently frozen for stock take. Outbound movements are temporarily blocked.', {
      warehouseId,
      reason: 'stock_take_freeze',
    })
  }
}

async function publishKpiInvalidation(tenantId: string): Promise<void> {
  try {
    const redis = getRedisClient()
    const keyPattern = `kpi:${tenantId}:*`
    let cursor = '0'
    do {
      const [nextCursor, keys] = await redis.scan(cursor, 'MATCH', keyPattern, 'COUNT', 100)
      cursor = nextCursor
      if (keys.length > 0) {
        await redis.del(...keys)
      }
    } while (cursor !== '0')

    await redis.publish(
      'analytics:kpi:invalidate',
      JSON.stringify({ tenantId, at: new Date().toISOString() }),
    )
  } catch {
    // If Redis is unavailable, mutation must still succeed.
  }
}

export const transactionService = {
  async list(
    tenantId: string,
    query: ListTransactionsInput,
  ): Promise<{ transactions: TransactionResponse[]; nextCursor: string | undefined; total: number }> {
    const { transactions, nextCursor, total } = await repo.listWithCursor(tenantId, {
      cursor: query.cursor,
      limit: query.limit ?? 50,
      type: query.type,
      status: query.status,
      warehouseId: query.warehouseId,
      productId: query.productId,
      supplierId: query.supplierId,
      search: query.search,
      from: query.from,
      to: query.to,
    })

    // Collect all unique warehouseIds
    const ids = new Set<string>()
    for (const tx of transactions) {
      ids.add(tx.warehouseId)
      if (tx.toWarehouseId) ids.add(tx.toWarehouseId)
    }
    const nameMap = await resolveWarehouseNames(tenantId, Array.from(ids))

    return {
      transactions: transactions.map((tx) => toTransactionResponse(tx, nameMap)),
      nextCursor,
      total,
    }
  },

  async getById(tenantId: string, transactionId: string): Promise<TransactionResponse> {
    const tx = await repo.findById(tenantId, transactionId)
    if (!tx) throw new NotFoundError('Transaction')
    const nameMap = await resolveWarehouseNames(tenantId, [
      tx.warehouseId,
      ...(tx.toWarehouseId ? [tx.toWarehouseId] : []),
    ])
    return toTransactionResponse(tx, nameMap)
  },

  async getStats(tenantId: string): Promise<TransactionStats> {
    const todayStart = new Date()
    todayStart.setHours(0, 0, 0, 0)

    const [todayStats, pendingCount] = await Promise.all([
      (Transaction as mongoose.Model<any>).aggregate([
        { $match: { tenantId, createdAt: { $gte: todayStart } } },
        {
          $group: {
            _id: null,
            todayCount: { $sum: 1 },
            stockInValue: {
              $sum: {
                $cond: [{ $eq: ['$type', TRANSACTION_TYPES.STOCK_IN] }, '$totalCost', 0],
              },
            },
            stockOutValue: {
              $sum: {
                $cond: [{ $eq: ['$type', TRANSACTION_TYPES.STOCK_OUT] }, '$totalCost', 0],
              },
            },
          },
        },
      ]),
      repo.count(tenantId, { status: TRANSACTION_STATUSES.PENDING_APPROVAL } as any),
    ])

    const stats = todayStats[0] ?? { todayCount: 0, stockInValue: 0, stockOutValue: 0 }

    return {
      todayCount: stats.todayCount,
      todayStockInValueCents: stats.stockInValue,
      todayStockOutValueCents: stats.stockOutValue,
      pendingCount,
    }
  },

  async createStockIn(tenantId: string, userId: string, body: StockInInput): Promise<TransactionResponse> {
    const product = await getProductSnapshot(tenantId, body.productId)
    const status = body.requiresApproval ? TRANSACTION_STATUSES.PENDING_APPROVAL : TRANSACTION_STATUSES.COMPLETED

    const tx = await repo.create({
      tenantId,
      type: TRANSACTION_TYPES.STOCK_IN,
      status,
      productId: body.productId,
      sku: product.sku,
      productName: product.name,
      warehouseId: body.warehouseId,
      quantity: body.quantity,
      unitCost: body.unitCost,
      totalCost: body.quantity * body.unitCost,
      supplierId: body.supplierId,
      reference: body.reference ?? `REF-${nanoid(8).toUpperCase()}`,
      notes: body.notes,
      batchNumber: body.batchNumber,
      expiryDate: body.expiryDate ? new Date(body.expiryDate) : undefined,
      performedBy: userId,
    })

    // Apply stock immediately for completed transactions
    if (status === TRANSACTION_STATUSES.COMPLETED) {
      await applyStockChange(tenantId, body.productId, body.warehouseId, body.quantity)
      await publishKpiInvalidation(tenantId)
    }

    const nameMap = await resolveWarehouseNames(tenantId, [body.warehouseId])
    const response = toTransactionResponse(tx, nameMap)

    void webhookService.emitWebhookEvent(tenantId, 'transaction.created', {
      id: response.id,
      type: response.type,
      status: response.status,
      productId: response.productId,
      quantity: response.quantity,
      totalCost: response.totalCost,
    })

    void webhookService.emitWebhookEvent(tenantId, 'transfer.initiated', {
      id: response.id,
      status: response.status,
      productId: response.productId,
      fromWarehouseId: response.warehouseId,
      toWarehouseId: response.toWarehouseId,
      quantity: response.quantity,
    })

    if (response.status === TRANSACTION_STATUSES.COMPLETED) {
      void webhookService.emitWebhookEvent(tenantId, 'transfer.completed', {
        id: response.id,
        status: response.status,
        productId: response.productId,
        fromWarehouseId: response.warehouseId,
        toWarehouseId: response.toWarehouseId,
        quantity: response.quantity,
      })
    }

    return response
  },

  async createStockOut(tenantId: string, userId: string, body: StockOutInput): Promise<TransactionResponse> {
    await assertWarehouseNotFrozenForOutbound(tenantId, body.warehouseId)

    const product = await getProductSnapshot(tenantId, body.productId)
    const status = body.requiresApproval ? TRANSACTION_STATUSES.PENDING_APPROVAL : TRANSACTION_STATUSES.COMPLETED

    const tx = await repo.create({
      tenantId,
      type: TRANSACTION_TYPES.STOCK_OUT,
      status,
      productId: body.productId,
      sku: product.sku,
      productName: product.name,
      warehouseId: body.warehouseId,
      quantity: body.quantity,
      unitCost: body.unitCost,
      totalCost: body.quantity * body.unitCost,
      reference: body.reference ?? `REF-${nanoid(8).toUpperCase()}`,
      notes: body.notes,
      performedBy: userId,
    })

    // Decrement stock immediately for completed transactions
    if (status === TRANSACTION_STATUSES.COMPLETED) {
      await applyStockChange(tenantId, body.productId, body.warehouseId, -body.quantity)
      await publishKpiInvalidation(tenantId)
    }

    const nameMap = await resolveWarehouseNames(tenantId, [body.warehouseId])
    const response = toTransactionResponse(tx, nameMap)

    void webhookService.emitWebhookEvent(tenantId, 'transaction.created', {
      id: response.id,
      type: response.type,
      status: response.status,
      productId: response.productId,
      quantity: response.quantity,
      totalCost: response.totalCost,
    })

    return response
  },

  async createTransfer(
    tenantId: string,
    userId: string,
    body: TransferInput,
    requester: { features: Record<string, boolean>; tier: string },
  ): Promise<TransactionResponse> {
    await assertWarehouseNotFrozenForOutbound(tenantId, body.fromWarehouseId)

    assertFeatureEnabled(
      requester.features,
      FEATURES.MULTI_WAREHOUSE,
      requester.tier,
    )

    const product = await getProductSnapshot(tenantId, body.productId)
    const status = body.requiresApproval ? TRANSACTION_STATUSES.PENDING_APPROVAL : TRANSACTION_STATUSES.COMPLETED

    const tx = await repo.create({
      tenantId,
      type: TRANSACTION_TYPES.TRANSFER,
      status,
      productId: body.productId,
      sku: product.sku,
      productName: product.name,
      warehouseId: body.fromWarehouseId,
      toWarehouseId: body.toWarehouseId,
      quantity: body.quantity,
      unitCost: body.unitCost,
      totalCost: body.quantity * body.unitCost,
      reference: body.reference ?? `TRF-${nanoid(8).toUpperCase()}`,
      notes: body.notes,
      performedBy: userId,
    })

    // Move stock between warehouses immediately for completed transfers
    if (status === TRANSACTION_STATUSES.COMPLETED) {
      await applyStockChange(tenantId, body.productId, body.fromWarehouseId, -body.quantity)
      await applyStockChange(tenantId, body.productId, body.toWarehouseId, body.quantity)
      await publishKpiInvalidation(tenantId)
    }

    const nameMap = await resolveWarehouseNames(tenantId, [body.fromWarehouseId, body.toWarehouseId])
    const response = toTransactionResponse(tx, nameMap)

    void webhookService.emitWebhookEvent(tenantId, 'transaction.created', {
      id: response.id,
      type: response.type,
      status: response.status,
      productId: response.productId,
      quantity: response.quantity,
      totalCost: response.totalCost,
    })

    return response
  },

  async createAdjustment(tenantId: string, userId: string, body: AdjustmentInput): Promise<TransactionResponse> {
    const product = await getProductSnapshot(tenantId, body.productId)
    const absQty = Math.abs(body.quantity)

    const tx = await repo.create({
      tenantId,
      type: TRANSACTION_TYPES.ADJUSTMENT,
      status: TRANSACTION_STATUSES.COMPLETED,
      productId: body.productId,
      sku: product.sku,
      productName: product.name,
      warehouseId: body.warehouseId,
      quantity: absQty,
      unitCost: body.unitCost,
      totalCost: absQty * body.unitCost,
      reference: body.reference ?? `ADJ-${nanoid(8).toUpperCase()}`,
      notes: body.notes,
      performedBy: userId,
    })

    // Adjustments are always completed — apply signed delta immediately
    await applyStockChange(tenantId, body.productId, body.warehouseId, body.quantity)
    await publishKpiInvalidation(tenantId)

    const nameMap = await resolveWarehouseNames(tenantId, [body.warehouseId])
    const response = toTransactionResponse(tx, nameMap)

    void webhookService.emitWebhookEvent(tenantId, 'transaction.created', {
      id: response.id,
      type: response.type,
      status: response.status,
      productId: response.productId,
      quantity: response.quantity,
      totalCost: response.totalCost,
    })

    return response
  },

  async approve(tenantId: string, userId: string, transactionId: string): Promise<TransactionResponse> {
    // Fetch before update to confirm it's still pending
    const pending = await repo.findById(tenantId, transactionId)
    if (!pending) throw new NotFoundError('Transaction')

    const tx = await repo.updateById(tenantId, transactionId, {
      $set: {
        status: TRANSACTION_STATUSES.APPROVED,
        approvedBy: userId,
        approvedAt: new Date(),
      },
    })
    if (!tx) throw new NotFoundError('Transaction')

    // Apply stock changes for previously-pending transactions now being approved
    if (pending.status === TRANSACTION_STATUSES.PENDING_APPROVAL) {
      let stockChanged = false
      if (tx.type === TRANSACTION_TYPES.STOCK_IN || tx.type === TRANSACTION_TYPES.RETURN_IN) {
        await applyStockChange(tenantId, tx.productId, tx.warehouseId, tx.quantity)
        stockChanged = true
      } else if (tx.type === TRANSACTION_TYPES.STOCK_OUT || tx.type === TRANSACTION_TYPES.RETURN_OUT || tx.type === TRANSACTION_TYPES.DAMAGED) {
        await applyStockChange(tenantId, tx.productId, tx.warehouseId, -tx.quantity)
        stockChanged = true
      } else if (tx.type === TRANSACTION_TYPES.TRANSFER && tx.toWarehouseId) {
        await applyStockChange(tenantId, tx.productId, tx.warehouseId, -tx.quantity)
        await applyStockChange(tenantId, tx.productId, tx.toWarehouseId, tx.quantity)
        stockChanged = true
      }

      if (stockChanged) {
        await publishKpiInvalidation(tenantId)
      }
    }

    const nameMap = await resolveWarehouseNames(tenantId, [
      tx.warehouseId,
      ...(tx.toWarehouseId ? [tx.toWarehouseId] : []),
    ])
    const response = toTransactionResponse(tx, nameMap)

    void webhookService.emitWebhookEvent(tenantId, 'transaction.completed', {
      id: response.id,
      type: response.type,
      productId: response.productId,
      status: response.status,
    })

    if (response.type === TRANSACTION_TYPES.TRANSFER) {
      void webhookService.emitWebhookEvent(tenantId, 'transfer.completed', {
        id: response.id,
        status: response.status,
        productId: response.productId,
        fromWarehouseId: response.warehouseId,
        toWarehouseId: response.toWarehouseId,
        quantity: response.quantity,
      })
    }

    return response
  },

  async reject(
    tenantId: string,
    userId: string,
    transactionId: string,
    rejectionReason?: string,
  ): Promise<TransactionResponse> {
    const tx = await repo.updateById(tenantId, transactionId, {
      $set: {
        status: TRANSACTION_STATUSES.REJECTED,
        rejectedBy: userId,
        rejectedAt: new Date(),
        rejectionReason: rejectionReason ?? 'No reason provided',
      },
    })
    if (!tx) throw new NotFoundError('Transaction')
    const nameMap = await resolveWarehouseNames(tenantId, [tx.warehouseId])
    const response = toTransactionResponse(tx, nameMap)

    void webhookService.emitWebhookEvent(tenantId, 'transaction.rejected', {
      id: response.id,
      type: response.type,
      productId: response.productId,
      rejectionReason: response.rejectionReason,
    })

    return response
  },
}
