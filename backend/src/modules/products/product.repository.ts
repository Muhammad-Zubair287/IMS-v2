import type { FilterQuery, QueryOptions } from 'mongoose'
import { BaseRepository } from '@/repositories/BaseRepository'
import { Product } from '@/models'
import type { IProduct } from '@/models'

export class ProductRepository extends BaseRepository<IProduct> {
  constructor() {
    super(Product)
  }

  async findBySku(tenantId: string, sku: string): Promise<IProduct | null> {
    return this.findOne(tenantId, { sku: sku.toUpperCase() } as FilterQuery<IProduct>)
  }

  async listWithCursor(
    tenantId: string,
    filters: {
      cursor?: string
      limit: number
      search?: string
      status?: string
      category?: string
      sort: string
      order: 'asc' | 'desc'
      lowStock?: boolean
      outOfStock?: boolean
    },
  ): Promise<{ products: IProduct[]; nextCursor: string | undefined; total: number }> {
    const baseFilter: FilterQuery<IProduct> = { deletedAt: null } as FilterQuery<IProduct>

    if (filters.status) {
      baseFilter.status = filters.status
    }

    if (filters.category) {
      baseFilter.category = new RegExp(filters.category.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i') as unknown as string
    }

    if (filters.search) {
      const escaped = filters.search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
      baseFilter.$or = [
        { name: new RegExp(escaped, 'i') },
        { sku: new RegExp(escaped, 'i') },
        { barcode: filters.search },
      ] as FilterQuery<IProduct>['$or']
    }

    if (filters.lowStock) {
      baseFilter.$expr = {
        $lt: [{ $sum: '$warehouseStock.quantity' }, '$reorderPoint'],
      } as FilterQuery<IProduct>['$expr']
    }

    if (filters.outOfStock) {
      baseFilter.$expr = {
        $eq: [{ $sum: '$warehouseStock.quantity' }, 0],
      } as FilterQuery<IProduct>['$expr']
    }

    // Cursor filter (separate from count filter)
    const paginatedFilter: FilterQuery<IProduct> = { ...baseFilter }
    if (filters.cursor) {
      paginatedFilter._id = (
        filters.order === 'asc' ? { $gt: filters.cursor } : { $lt: filters.cursor }
      ) as FilterQuery<IProduct>['_id']
    }

    const sortDir = filters.order === 'asc' ? 1 : -1
    const options: QueryOptions = {
      sort: { [filters.sort]: sortDir, _id: sortDir },
      limit: filters.limit + 1,
    }

    const [products, total] = await Promise.all([
      this.find(tenantId, paginatedFilter, options),
      this.count(tenantId, baseFilter),
    ])

    const hasMore = products.length > filters.limit
    const items = hasMore ? products.slice(0, filters.limit) : products

    return {
      products: items,
      nextCursor: hasMore ? String(items[items.length - 1]._id) : undefined,
      total,
    }
  }
}
