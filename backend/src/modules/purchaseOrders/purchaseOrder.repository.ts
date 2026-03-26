import type { FilterQuery, QueryOptions } from 'mongoose'
import { BaseRepository } from '@/repositories/BaseRepository'
import { PurchaseOrder } from '@/models'
import type { IPurchaseOrder } from '@/models/PurchaseOrder'

export class PurchaseOrderRepository extends BaseRepository<IPurchaseOrder> {
  constructor() {
    super(PurchaseOrder as any)
  }

  async nextPoNumber(tenantId: string): Promise<string> {
    const latest = await this.find(
      tenantId,
      { deletedAt: null } as FilterQuery<IPurchaseOrder>,
      { sort: { createdAt: -1 }, limit: 1 }
    )

    if (latest.length === 0) {
      return `PO-${new Date().getFullYear()}-0001`
    }

    const lastNum = latest[0].poNumber
    const match = lastNum.match(/PO-(\d{4})-(\d+)/)
    if (!match) return `PO-${new Date().getFullYear()}-0001`

    const [, year, num] = match
    const currentYear = new Date().getFullYear().toString()

    if (year === currentYear) {
      const nextNum = (parseInt(num, 10) + 1).toString().padStart(4, '0')
      return `PO-${currentYear}-${nextNum}`
    }

    return `PO-${currentYear}-0001`
  }

  async listWithCursor(
    tenantId: string,
    filters: {
      cursor?: string
      limit: number
      status?: string
      supplierId?: string
      warehouseId?: string
      search?: string
    },
  ): Promise<{ purchaseOrders: IPurchaseOrder[]; nextCursor: string | undefined; total: number }> {
    const { cursor, limit = 50, status, supplierId, warehouseId, search } = filters

    const baseFilter: FilterQuery<IPurchaseOrder> = { deletedAt: null } as FilterQuery<IPurchaseOrder>
    if (status) baseFilter.status = status
    if (supplierId) baseFilter.supplierId = supplierId
    if (warehouseId) baseFilter.warehouseId = warehouseId
    if (search) {
      const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
      ;(baseFilter as Record<string, unknown>).$or = [
        { poNumber: new RegExp(escaped, 'i') },
        { notes: new RegExp(escaped, 'i') },
      ]
    }

    const paginatedFilter: FilterQuery<IPurchaseOrder> = { ...baseFilter }
    if (cursor) {
      paginatedFilter._id = { $lt: cursor } as FilterQuery<IPurchaseOrder>['_id']
    }

    const options: QueryOptions = { sort: { _id: -1 }, limit: limit + 1 }

    const [purchaseOrders, total] = await Promise.all([
      this.find(tenantId, paginatedFilter, options),
      this.count(tenantId, baseFilter),
    ])

    const hasMore = purchaseOrders.length > limit
    const items = hasMore ? purchaseOrders.slice(0, limit) : purchaseOrders

    return {
      purchaseOrders: items,
      nextCursor: hasMore ? String(items[items.length - 1]._id) : undefined,
      total,
    }
  }
}
