import { Product } from '@/models/Product'
import { Warehouse } from '@/models/Warehouse'
import { Supplier } from '@/models/Supplier'
import { Notification } from '@/models/Notification'
import { Transaction } from '@/models/Transaction'

const DEFAULT_LIMIT = 500

type DeltaResult<T> = {
  created: T[]
  updated: T[]
  deletedIds: string[]
  truncated: boolean
}

function splitCreatedUpdated<T extends { createdAt?: Date; updatedAt?: Date }>(
  rows: T[],
  sinceDate: Date,
): { created: T[]; updated: T[] } {
  const created: T[] = []
  const updated: T[] = []

  for (const row of rows) {
    const createdAt = row.createdAt ? new Date(row.createdAt) : undefined
    if (createdAt && createdAt > sinceDate) {
      created.push(row)
    } else {
      updated.push(row)
    }
  }

  return { created, updated }
}

export class MobileRepository {
  async getDashboardSummary(tenantId: string, userId: string, warehouseIds?: string[]): Promise<any> {
    const productFilter: Record<string, unknown> = {
      tenantId,
      deletedAt: { $exists: false },
    }

    const txFilter: Record<string, unknown> = { tenantId }
    if (warehouseIds && warehouseIds.length > 0) {
      txFilter.$or = [{ warehouseId: { $in: warehouseIds } }, { toWarehouseId: { $in: warehouseIds } }]
    }

    const [totalProducts, totalWarehouses, todayTransactions, unreadNotifications] = await Promise.all([
      Product.countDocuments(productFilter),
      Warehouse.countDocuments({
        tenantId,
        deletedAt: { $exists: false },
        ...(warehouseIds && warehouseIds.length > 0 ? { _id: { $in: warehouseIds } } : {}),
      }),
      Transaction.countDocuments({
        ...txFilter,
        createdAt: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) },
      }),
      Notification.countDocuments({
        tenantId,
        isRead: false,
        isDismissed: false,
        $or: [{ userId }, { userId: null }],
      }),
    ])

    return {
      totalProducts,
      totalWarehouses,
      todayTransactions,
      unreadNotifications,
      recentAlerts: [],
    }
  }

  async getCatalogDelta(tenantId: string, warehouseIds?: string[]): Promise<any[]> {
    const products = await Product.find(
      { tenantId, deletedAt: { $exists: false } },
      {
        _id: 1,
        name: 1,
        sku: 1,
        barcode: 1,
        status: 1,
        unitOfMeasure: 1,
        warehouseStock: 1,
        updatedAt: 1,
      },
      { sort: { updatedAt: -1 }, limit: DEFAULT_LIMIT },
    ).lean()

    return products.map((product) => {
      const stockRows = Array.isArray(product.warehouseStock) ? product.warehouseStock : []
      const filtered =
        warehouseIds && warehouseIds.length > 0
          ? stockRows.filter((row) => warehouseIds.includes(String(row.warehouseId)))
          : stockRows

      return {
        id: String(product._id),
        name: product.name,
        sku: product.sku,
        barcode: product.barcode,
        status: product.status,
        unit: product.unitOfMeasure,
        totalQty: filtered.reduce((sum, row) => sum + Number(row.quantity ?? 0), 0),
        availableQty: filtered.reduce(
          (sum, row) => sum + Math.max(Number(row.quantity ?? 0) - Number(row.reservedQuantity ?? 0), 0),
          0,
        ),
        updatedAt: product.updatedAt,
      }
    })
  }

  async getWarehousesMine(tenantId: string, warehouseIds?: string[]): Promise<any[]> {
    const filter: Record<string, unknown> = {
      tenantId,
      deletedAt: { $exists: false },
      status: 'active',
    }

    if (warehouseIds && warehouseIds.length > 0) {
      filter._id = { $in: warehouseIds }
    }

    return Warehouse.find(
      filter,
      {
        _id: 1,
        name: 1,
        code: 1,
        status: 1,
        zones: 1,
        updatedAt: 1,
      },
      { sort: { name: 1 } },
    ).lean()
  }

  async getNotifications(tenantId: string, userId: string): Promise<any[]> {
    return Notification.find(
      {
        tenantId,
        isDismissed: false,
        $or: [{ userId }, { userId: null }],
      },
      {
        _id: 1,
        type: 1,
        severity: 1,
        title: 1,
        message: 1,
        actionUrl: 1,
        isRead: 1,
        createdAt: 1,
      },
      { sort: { createdAt: -1 }, limit: 50 },
    ).lean()
  }

  async findProductForScan(tenantId: string, barcode: string): Promise<any | null> {
    let product = await Product.findOne(
      { tenantId, barcode },
      {
        _id: 1,
        name: 1,
        sku: 1,
        barcode: 1,
        unitOfMeasure: 1,
        category: 1,
        images: 1,
        warehouseStock: 1,
      },
    ).lean()

    if (!product) {
      product = await Product.findOne(
        { tenantId, sku: barcode.toUpperCase() },
        {
          _id: 1,
          name: 1,
          sku: 1,
          barcode: 1,
          unitOfMeasure: 1,
          category: 1,
          images: 1,
          warehouseStock: 1,
        },
      ).lean()
    }

    return product
  }

  async getLastTransactionForProduct(tenantId: string, productId: string): Promise<any | null> {
    return Transaction.findOne(
      { tenantId, productId },
      {
        type: 1,
        quantity: 1,
        createdAt: 1,
        performedBy: 1,
      },
      { sort: { createdAt: -1 } },
    ).lean()
  }

  async getPendingApprovalsCount(tenantId: string, productId: string): Promise<number> {
    return Transaction.countDocuments({
      tenantId,
      productId,
      status: 'pending_approval',
    })
  }

  async getProductDelta(tenantId: string, sinceDate: Date, limit = DEFAULT_LIMIT): Promise<DeltaResult<any>> {
    const rows = await Product.find(
      { tenantId, updatedAt: { $gt: sinceDate } },
      {
        _id: 1,
        name: 1,
        sku: 1,
        barcode: 1,
        unitOfMeasure: 1,
        category: 1,
        reorderPoint: 1,
        status: 1,
        images: 1,
        warehouseStock: 1,
        updatedAt: 1,
        createdAt: 1,
      },
      { sort: { updatedAt: 1 }, limit: limit + 1 },
    ).lean()

    const deletedRows = await Product.find(
      { tenantId, deletedAt: { $gt: sinceDate } },
      { _id: 1 },
      { sort: { deletedAt: 1 }, limit },
    ).lean()

    const truncated = rows.length > limit
    const windowRows = truncated ? rows.slice(0, limit) : rows
    const { created, updated } = splitCreatedUpdated(windowRows as any[], sinceDate)

    return {
      created,
      updated,
      deletedIds: deletedRows.map((row) => String(row._id)),
      truncated,
    }
  }

  async getWarehouseDelta(
    tenantId: string,
    sinceDate: Date,
    limit = DEFAULT_LIMIT,
    warehouseIds?: string[],
  ): Promise<DeltaResult<any>> {
    const filter: Record<string, unknown> = { tenantId, updatedAt: { $gt: sinceDate } }
    if (warehouseIds && warehouseIds.length > 0) {
      filter._id = { $in: warehouseIds }
    }

    const rows = await Warehouse.find(
      filter,
      {
        _id: 1,
        name: 1,
        code: 1,
        status: 1,
        zones: 1,
        updatedAt: 1,
        createdAt: 1,
      },
      { sort: { updatedAt: 1 }, limit: limit + 1 },
    ).lean()

    const deletedFilter: Record<string, unknown> = {
      tenantId,
      deletedAt: { $gt: sinceDate },
    }

    if (warehouseIds && warehouseIds.length > 0) {
      deletedFilter._id = { $in: warehouseIds }
    }

    const deletedRows = await Warehouse.find(
      deletedFilter,
      { _id: 1 },
      { sort: { deletedAt: 1 }, limit },
    ).lean()

    const truncated = rows.length > limit
    const windowRows = truncated ? rows.slice(0, limit) : rows
    const { created, updated } = splitCreatedUpdated(windowRows as any[], sinceDate)

    return {
      created,
      updated,
      deletedIds: deletedRows.map((row) => String(row._id)),
      truncated,
    }
  }

  async getSupplierDelta(tenantId: string, sinceDate: Date, limit = DEFAULT_LIMIT): Promise<DeltaResult<any>> {
    const rows = await Supplier.find(
      { tenantId, updatedAt: { $gt: sinceDate } },
      {
        _id: 1,
        name: 1,
        code: 1,
        status: 1,
        contactName: 1,
        contactEmail: 1,
        contactPhone: 1,
        leadTimeDays: 1,
        updatedAt: 1,
        createdAt: 1,
      },
      { sort: { updatedAt: 1 }, limit: limit + 1 },
    ).lean()

    const deletedRows = await Supplier.find(
      { tenantId, deletedAt: { $gt: sinceDate } },
      { _id: 1 },
      { sort: { deletedAt: 1 }, limit },
    ).lean()

    const truncated = rows.length > limit
    const windowRows = truncated ? rows.slice(0, limit) : rows
    const { created, updated } = splitCreatedUpdated(windowRows as any[], sinceDate)

    return {
      created,
      updated,
      deletedIds: deletedRows.map((row) => String(row._id)),
      truncated,
    }
  }

  async getTransactionDelta(
    tenantId: string,
    sinceDate: Date,
    limit = DEFAULT_LIMIT,
    warehouseIds?: string[],
  ): Promise<{ created: any[]; truncated: boolean }> {
    const minDate = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
    const filter: Record<string, unknown> = {
      tenantId,
      createdAt: { $gt: sinceDate > minDate ? sinceDate : minDate },
    }

    if (warehouseIds && warehouseIds.length > 0) {
      filter.$or = [{ warehouseId: { $in: warehouseIds } }, { toWarehouseId: { $in: warehouseIds } }]
    }

    const rows = await Transaction.find(
      filter,
      {
        _id: 1,
        type: 1,
        status: 1,
        productId: 1,
        sku: 1,
        productName: 1,
        warehouseId: 1,
        toWarehouseId: 1,
        quantity: 1,
        unitCost: 1,
        totalCost: 1,
        createdAt: 1,
        metadata: 1,
      },
      { sort: { createdAt: 1 }, limit: limit + 1 },
    ).lean()

    const truncated = rows.length > limit
    return {
      created: truncated ? rows.slice(0, limit) : rows,
      truncated,
    }
  }

  async getNotificationDelta(tenantId: string, userId: string, sinceDate: Date, limit = DEFAULT_LIMIT): Promise<{ created: any[]; truncated: boolean }> {
    const minDate = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)

    const rows = await Notification.find(
      {
        tenantId,
        createdAt: { $gt: sinceDate > minDate ? sinceDate : minDate },
        isDismissed: false,
        $or: [{ userId }, { userId: null }],
      },
      {
        _id: 1,
        type: 1,
        severity: 1,
        title: 1,
        message: 1,
        actionUrl: 1,
        isRead: 1,
        createdAt: 1,
      },
      { sort: { createdAt: 1 }, limit: limit + 1 },
    ).lean()

    const truncated = rows.length > limit
    return {
      created: truncated ? rows.slice(0, limit) : rows,
      truncated,
    }
  }

  async getProductById(tenantId: string, productId: string): Promise<any | null> {
    return Product.findOne(
      { tenantId, _id: productId },
      { _id: 1, sku: 1, name: 1, costPrice: 1 },
    ).lean()
  }
}

export const mobileRepository = new MobileRepository()
