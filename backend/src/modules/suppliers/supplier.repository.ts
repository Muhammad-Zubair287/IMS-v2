import type { FilterQuery, QueryOptions } from 'mongoose'
import { BaseRepository } from '@/repositories/BaseRepository'
import { Supplier } from '@/models'
import type { ISupplier } from '@/models/Supplier'
import type { ListSuppliersInput } from './supplier.schema'

export class SupplierRepository extends BaseRepository<ISupplier> {
  constructor() {
    super(Supplier as any)
  }

  async listWithCursor(
    tenantId: string,
    filters: ListSuppliersInput,
  ): Promise<{ suppliers: ISupplier[]; nextCursor: string | undefined; total: number }> {
    const { cursor, limit = 50, status, search } = filters

    const baseFilter: FilterQuery<ISupplier> = { deletedAt: null } as FilterQuery<ISupplier>
    if (status) baseFilter.status = status
    if (search) {
      const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
      ;(baseFilter as Record<string, unknown>).$or = [
        { name: new RegExp(escaped, 'i') },
        { code: new RegExp(escaped, 'i') },
        { contactEmail: new RegExp(escaped, 'i') },
      ]
    }

    const paginatedFilter: FilterQuery<ISupplier> = { ...baseFilter }
    if (cursor) {
      paginatedFilter._id = { $gt: cursor } as FilterQuery<ISupplier>['_id']
    }

    const options: QueryOptions = { sort: { _id: 1 }, limit: limit + 1 }

    const [suppliers, total] = await Promise.all([
      this.find(tenantId, paginatedFilter, options),
      this.count(tenantId, baseFilter),
    ])

    const hasMore = suppliers.length > limit
    const items = hasMore ? suppliers.slice(0, limit) : suppliers

    return {
      suppliers: items,
      nextCursor: hasMore ? String(items[items.length - 1]._id) : undefined,
      total,
    }
  }

  async findByCode(tenantId: string, code: string): Promise<ISupplier | null> {
    return this.findOne(tenantId, { code: code.toUpperCase(), deletedAt: null } as FilterQuery<ISupplier>)
  }
}
