import type { FilterQuery, QueryOptions } from 'mongoose'
import { BaseRepository } from '@/repositories/BaseRepository'
import { GoodsReceiptNote } from '@/models'
import type { IGoodsReceiptNote } from '@/models/GoodsReceiptNote'

export class GoodsReceiptNoteRepository extends BaseRepository<IGoodsReceiptNote> {
  constructor() {
    super(GoodsReceiptNote as any)
  }

  async nextGrnNumber(tenantId: string): Promise<string> {
    const latest = await this.find(
      tenantId,
      { deletedAt: null } as FilterQuery<IGoodsReceiptNote>,
      { sort: { createdAt: -1 }, limit: 1 }
    )

    if (latest.length === 0) {
      return `GRN-${new Date().getFullYear()}-0001`
    }

    const lastNum = latest[0].grnNumber
    const match = lastNum.match(/GRN-(\d{4})-(\d+)/)
    if (!match) return `GRN-${new Date().getFullYear()}-0001`

    const [, year, num] = match
    const currentYear = new Date().getFullYear().toString()

    if (year === currentYear) {
      const nextNum = (parseInt(num, 10) + 1).toString().padStart(4, '0')
      return `GRN-${currentYear}-${nextNum}`
    }

    return `GRN-${currentYear}-0001`
  }

  async listWithCursor(
    tenantId: string,
    filters: {
      cursor?: string
      limit: number
      status?: string
      poId?: string
      supplierId?: string
      warehouseId?: string
      search?: string
    },
  ): Promise<{ grnList: IGoodsReceiptNote[]; nextCursor: string | undefined; total: number }> {
    const { cursor, limit = 50, status, poId, supplierId, warehouseId, search } = filters

    const baseFilter: FilterQuery<IGoodsReceiptNote> = { deletedAt: null } as FilterQuery<IGoodsReceiptNote>
    if (status) baseFilter.status = status
    if (poId) baseFilter.poId = poId
    if (supplierId) baseFilter.supplierId = supplierId
    if (warehouseId) baseFilter.warehouseId = warehouseId
    if (search) {
      const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
      ;(baseFilter as Record<string, unknown>).$or = [
        { grnNumber: new RegExp(escaped, 'i') },
        { poNumber: new RegExp(escaped, 'i') },
        { notes: new RegExp(escaped, 'i') },
      ]
    }

    const paginatedFilter: FilterQuery<IGoodsReceiptNote> = { ...baseFilter }
    if (cursor) {
      paginatedFilter._id = { $lt: cursor } as FilterQuery<IGoodsReceiptNote>['_id']
    }

    const options: QueryOptions = { sort: { _id: -1 }, limit: limit + 1 }

    const [grnList, total] = await Promise.all([
      this.find(tenantId, paginatedFilter, options),
      this.count(tenantId, baseFilter),
    ])

    const hasMore = grnList.length > limit
    const items = hasMore ? grnList.slice(0, limit) : grnList

    return {
      grnList: items,
      nextCursor: hasMore ? String(items[items.length - 1]._id) : undefined,
      total,
    }
  }

  async findByPoId(tenantId: string, poId: string): Promise<IGoodsReceiptNote[]> {
    return this.find(tenantId, { poId, deletedAt: null } as FilterQuery<IGoodsReceiptNote>)
  }
}
