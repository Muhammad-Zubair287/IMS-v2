import type { FilterQuery, QueryOptions } from 'mongoose'
import { BaseRepository } from '@/repositories/BaseRepository'
import { Transaction } from '@/models'
import type { ITransaction } from '@/models/Transaction'

export class TransactionRepository extends BaseRepository<ITransaction> {
  constructor() {
    super(Transaction as any)
  }

  async listWithCursor(
    tenantId: string,
    filters: {
      cursor?: string
      limit: number
      type?: string
      status?: string
      warehouseId?: string
      productId?: string
      supplierId?: string
      search?: string
      from?: string
      to?: string
    },
  ): Promise<{ transactions: ITransaction[]; nextCursor: string | undefined; total: number }> {
    const baseFilter: FilterQuery<ITransaction> = {}

    if (filters.type) baseFilter.type = filters.type
    if (filters.status) baseFilter.status = filters.status
    if (filters.warehouseId) baseFilter.warehouseId = filters.warehouseId
    if (filters.productId) baseFilter.productId = filters.productId
    if (filters.supplierId) baseFilter.supplierId = filters.supplierId
    if (filters.search) {
      const escaped = filters.search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
      ;(baseFilter as Record<string, unknown>).$or = [
        { sku: new RegExp(escaped, 'i') },
        { productName: new RegExp(escaped, 'i') },
        { reference: new RegExp(escaped, 'i') },
      ]
    }
    if (filters.from || filters.to) {
      const createdAtFilter: Record<string, Date> = {}
      if (filters.from) createdAtFilter.$gte = new Date(filters.from)
      if (filters.to) createdAtFilter.$lte = new Date(filters.to)
      ;(baseFilter as Record<string, unknown>).createdAt = createdAtFilter
    }

    const paginatedFilter: FilterQuery<ITransaction> = { ...baseFilter }
    if (filters.cursor) {
      paginatedFilter._id = { $lt: filters.cursor } as FilterQuery<ITransaction>['_id']
    }

    const options: QueryOptions = { sort: { _id: -1 }, limit: filters.limit + 1 }

    const [transactions, total] = await Promise.all([
      this.find(tenantId, paginatedFilter, options),
      this.count(tenantId, baseFilter),
    ])

    const hasMore = transactions.length > filters.limit
    const items = hasMore ? transactions.slice(0, filters.limit) : transactions

    return {
      transactions: items,
      nextCursor: hasMore ? String(items[items.length - 1]._id) : undefined,
      total,
    }
  }
}
