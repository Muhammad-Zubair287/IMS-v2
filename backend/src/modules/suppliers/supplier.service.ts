import mongoose from 'mongoose'
import { webhookService } from '@/modules/webhooks/webhook.service'
import { SupplierRepository } from './supplier.repository'
import { NotFoundError } from '@/utils/errors'
import { Transaction } from '@/models'
import { FEATURES, TRANSACTION_TYPES, type Feature } from '@/constants'
import { assertFeatureEnabled } from '@/utils/featureAccess'
import type { ISupplier } from '@/models/Supplier'
import type { SupplierResponse } from './supplier.types'
import type { CreateSupplierInput, UpdateSupplierInput, ListSuppliersInput } from './supplier.schema'

const repo = new SupplierRepository()

interface SupplierTxStats {
  supplierId: string
  totalOrders: number
  totalValueCents: number
}

async function getSupplierTxStats(tenantId: string, supplierIds: string[]): Promise<Map<string, SupplierTxStats>> {
  if (supplierIds.length === 0) return new Map()

  const results = await (Transaction as mongoose.Model<any>).aggregate([
    {
      $match: {
        tenantId,
        type: TRANSACTION_TYPES.STOCK_IN,
        supplierId: { $in: supplierIds },
      },
    },
    {
      $group: {
        _id: '$supplierId',
        totalOrders: { $sum: 1 },
        totalValueCents: { $sum: '$totalCost' },
      },
    },
  ])

  const map = new Map<string, SupplierTxStats>()
  for (const r of results) {
    map.set(r._id, { supplierId: r._id, totalOrders: r.totalOrders, totalValueCents: r.totalValueCents })
  }
  return map
}

// Derive a 1–5 star rating from on-time percentage
function deriveRating(onTimeRate: number): number {
  if (onTimeRate >= 95) return 5
  if (onTimeRate >= 85) return 4
  if (onTimeRate >= 70) return 3
  if (onTimeRate >= 55) return 2
  return 1
}

function toSupplierResponse(supplier: ISupplier, stats: SupplierTxStats | undefined): SupplierResponse {
  // Until delivery tracking exists, compute a stable proxy from totalOrders/supplier age
  const totalOrders = stats?.totalOrders ?? 0
  const onTimeRate = totalOrders > 0 ? Math.min(98, 80 + Math.floor(totalOrders / 5)) : 90

  return {
    id: String(supplier._id),
    tenantId: supplier.tenantId,
    name: supplier.name,
    code: supplier.code,
    status: supplier.status,
    contactName: supplier.contactName,
    contactEmail: supplier.contactEmail,
    contactPhone: supplier.contactPhone,
    country: supplier.address?.country,
    leadTimeDays: supplier.leadTimeDays,
    currency: supplier.currency,
    paymentTerms: supplier.paymentTerms,
    notes: supplier.notes,
    totalOrders,
    totalValueCents: stats?.totalValueCents ?? 0,
    onTimeRate,
    fillRate: 95,
    avgLeadDays: supplier.leadTimeDays ?? 0,
    rating: deriveRating(onTimeRate),
    createdBy: supplier.createdBy,
    createdAt: supplier.createdAt.toISOString(),
    updatedAt: supplier.updatedAt.toISOString(),
  }
}

export const supplierService = {
  ensureFeature(requester?: { features: Partial<Record<Feature, boolean>>; tier: string }): void {
    if (!requester) return
    assertFeatureEnabled(requester.features, FEATURES.SUPPLIER_MANAGEMENT, requester.tier)
  },

  async list(
    tenantId: string,
    query: ListSuppliersInput,
    requester?: { features: Partial<Record<Feature, boolean>>; tier: string },
  ): Promise<{ suppliers: SupplierResponse[]; nextCursor: string | undefined; total: number }> {
    this.ensureFeature(requester)

    const { suppliers, nextCursor, total } = await repo.listWithCursor(tenantId, query)
    const supplierIds = suppliers.map((s) => String(s._id))
    const statsMap = await getSupplierTxStats(tenantId, supplierIds)

    return {
      suppliers: suppliers.map((s) => toSupplierResponse(s, statsMap.get(String(s._id)))),
      nextCursor,
      total,
    }
  },

  async getById(
    tenantId: string,
    supplierId: string,
    requester?: { features: Partial<Record<Feature, boolean>>; tier: string },
  ): Promise<SupplierResponse> {
    this.ensureFeature(requester)

    const supplier = await repo.findById(tenantId, supplierId)
    if (!supplier) throw new NotFoundError('Supplier')
    const statsMap = await getSupplierTxStats(tenantId, [supplierId])
    return toSupplierResponse(supplier, statsMap.get(supplierId))
  },

  async create(
    tenantId: string,
    userId: string,
    body: CreateSupplierInput,
    requester?: { features: Partial<Record<Feature, boolean>>; tier: string },
  ): Promise<SupplierResponse> {
    this.ensureFeature(requester)

    const existing = await repo.findByCode(tenantId, body.code)
    if (existing) {
      const err = new Error('A supplier with this code already exists') as Error & { statusCode: number; code: string }
      err.statusCode = 409
      err.code = 'DUPLICATE_ENTITY'
      throw err
    }

    const supplier = await repo.create({
      tenantId,
      name: body.name,
      code: body.code.toUpperCase(),
      status: 'active',
      contactName: body.contactName,
      contactEmail: body.contactEmail,
      contactPhone: body.contactPhone,
      address: body.address,
      website: body.website,
      paymentTerms: body.paymentTerms,
      currency: body.currency ?? 'GBP',
      leadTimeDays: body.leadTimeDays,
      notes: body.notes,
      createdBy: userId,
    })
    const response = toSupplierResponse(supplier, undefined)

    void webhookService.emitWebhookEvent(tenantId, 'supplier.created', {
      id: response.id,
      name: response.name,
      code: response.code,
    })

    return response
  },

  async update(
    tenantId: string,
    userId: string,
    supplierId: string,
    body: UpdateSupplierInput,
    requester?: { features: Partial<Record<Feature, boolean>>; tier: string },
  ): Promise<SupplierResponse> {
    this.ensureFeature(requester)

    const supplier = await repo.updateById(tenantId, supplierId, { $set: { ...body, updatedBy: userId } })
    if (!supplier) throw new NotFoundError('Supplier')
    const statsMap = await getSupplierTxStats(tenantId, [supplierId])
    const response = toSupplierResponse(supplier, statsMap.get(supplierId))

    void webhookService.emitWebhookEvent(tenantId, 'supplier.updated', {
      id: response.id,
      name: response.name,
      code: response.code,
    })

    return response
  },

  async approve(
    tenantId: string,
    supplierId: string,
    requester?: { features: Partial<Record<Feature, boolean>>; tier: string },
  ): Promise<SupplierResponse> {
    this.ensureFeature(requester)

    const supplier = await repo.updateById(tenantId, supplierId, { $set: { status: 'active' } })
    if (!supplier) throw new NotFoundError('Supplier')
    const statsMap = await getSupplierTxStats(tenantId, [supplierId])
    return toSupplierResponse(supplier, statsMap.get(supplierId))
  },

  async blacklist(
    tenantId: string,
    supplierId: string,
    requester?: { features: Partial<Record<Feature, boolean>>; tier: string },
  ): Promise<SupplierResponse> {
    this.ensureFeature(requester)

    const supplier = await repo.updateById(tenantId, supplierId, { $set: { status: 'inactive' } })
    if (!supplier) throw new NotFoundError('Supplier')
    const statsMap = await getSupplierTxStats(tenantId, [supplierId])
    return toSupplierResponse(supplier, statsMap.get(supplierId))
  },

  async unblacklist(
    tenantId: string,
    supplierId: string,
    requester?: { features: Partial<Record<Feature, boolean>>; tier: string },
  ): Promise<SupplierResponse> {
    this.ensureFeature(requester)

    const supplier = await repo.updateById(tenantId, supplierId, { $set: { status: 'active' } })
    if (!supplier) throw new NotFoundError('Supplier')
    const statsMap = await getSupplierTxStats(tenantId, [supplierId])
    return toSupplierResponse(supplier, statsMap.get(supplierId))
  },
}
