import type { FilterQuery, QueryOptions } from 'mongoose'
import { BaseRepository } from '@/repositories/BaseRepository'
import { Warehouse } from '@/models'
import type { IWarehouse } from '@/models/Warehouse'
import type { ListWarehousesInput } from './warehouse.schema'

export class WarehouseRepository extends BaseRepository<IWarehouse> {
  constructor() {
    super(Warehouse as any)
  }

  async listWithCursor(
    tenantId: string,
    filters: ListWarehousesInput,
  ): Promise<{ warehouses: IWarehouse[]; nextCursor: string | undefined; total: number }> {
    const { cursor, limit = 50, status, search } = filters

    const baseFilter: FilterQuery<IWarehouse> = { deletedAt: null } as FilterQuery<IWarehouse>
    if (status) baseFilter.status = status
    if (search) {
      const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
      ;(baseFilter as Record<string, unknown>).$or = [
        { name: new RegExp(escaped, 'i') },
        { code: new RegExp(escaped, 'i') },
      ]
    }

    const paginatedFilter: FilterQuery<IWarehouse> = { ...baseFilter }
    if (cursor) {
      paginatedFilter._id = { $gt: cursor } as FilterQuery<IWarehouse>['_id']
    }

    const options: QueryOptions = { sort: { _id: 1 }, limit: limit + 1 }

    const [warehouses, total] = await Promise.all([
      this.find(tenantId, paginatedFilter, options),
      this.count(tenantId, baseFilter),
    ])

    const hasMore = warehouses.length > limit
    const items = hasMore ? warehouses.slice(0, limit) : warehouses

    return {
      warehouses: items,
      nextCursor: hasMore ? String(items[items.length - 1]._id) : undefined,
      total,
    }
  }

  async findAll(tenantId: string): Promise<IWarehouse[]> {
    return this.find(tenantId, { deletedAt: null } as FilterQuery<IWarehouse>)
  }

  async findByCode(tenantId: string, code: string): Promise<IWarehouse | null> {
    return this.findOne(tenantId, { code: code.toUpperCase(), deletedAt: null } as FilterQuery<IWarehouse>)
  }
}
