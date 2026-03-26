import { nanoid } from 'nanoid'
import { webhookService } from '@/modules/webhooks/webhook.service'
import { ProductRepository } from './product.repository'
import { NotFoundError, LimitExceededError } from '@/utils/errors'
import type { ProductResponse } from './product.types'
import type { IProduct } from '@/models'
import type { ListProductsInput, CreateProductInput, UpdateProductInput } from './product.schema'

const repo = new ProductRepository()

// Transform IProduct → ProductResponse (adds computed totalQuantity)
function toProductResponse(product: IProduct): ProductResponse {
  const totalQuantity = (product.warehouseStock ?? []).reduce(
    (sum, ws) => sum + ws.quantity,
    0,
  )
  return {
    id: String(product._id),
    tenantId: product.tenantId,
    sku: product.sku,
    name: product.name,
    description: product.description,
    category: product.category,
    tags: product.tags ?? [],
    status: product.status,
    unitOfMeasure: product.unitOfMeasure,
    weight: product.weight,
    costPrice: product.costPrice,
    sellingPrice: product.sellingPrice,
    reorderPoint: product.reorderPoint,
    reorderQuantity: product.reorderQuantity,
    barcode: product.barcode,
    supplierId: product.supplierId,
    images: product.images ?? [],
    totalQuantity,
    warehouseStock: product.warehouseStock ?? [],
    amazonAsin: product.amazonAsin,
    shopifyProductId: product.shopifyProductId,
    customFields: product.customFields,
    createdBy: product.createdBy,
    updatedBy: product.updatedBy,
    createdAt: product.createdAt.toISOString(),
    updatedAt: product.updatedAt.toISOString(),
  }
}

export const productService = {
  async list(
    tenantId: string,
    query: ListProductsInput,
    _skuLimit: number,
  ): Promise<{ products: ProductResponse[]; nextCursor: string | undefined; total: number }> {
    const { products, nextCursor, total } = await repo.listWithCursor(tenantId, {
      cursor: query.cursor,
      limit: query.limit ?? 50,
      search: query.search,
      status: query.status,
      category: query.category,
      sort: query.sort ?? 'createdAt',
      order: query.order ?? 'desc',
      lowStock: query.lowStock,
      outOfStock: query.outOfStock,
    })

    return {
      products: products.map(toProductResponse),
      nextCursor,
      total,
    }
  },

  async getById(tenantId: string, productId: string): Promise<ProductResponse> {
    const product = await repo.findById(tenantId, productId)
    if (!product) throw new NotFoundError('Product')
    return toProductResponse(product)
  },

  async create(
    tenantId: string,
    userId: string,
    body: CreateProductInput,
    skuLimit: number,
  ): Promise<ProductResponse> {
    // Check SKU limit
    const currentCount = await repo.count(tenantId, { deletedAt: null } as Record<string, unknown>)
    if (currentCount >= skuLimit) {
      throw new LimitExceededError('SKU', currentCount, skuLimit, 'current')
    }

    // Auto-generate SKU if not provided
    const sku = body.sku ? body.sku.toUpperCase() : `SKU-${nanoid(8).toUpperCase()}`

    // Check for duplicate SKU
    const existing = await repo.findBySku(tenantId, sku)
    if (existing) {
      const err = new Error('A product with this SKU already exists') as Error & { statusCode: number; code: string }
      err.statusCode = 409
      err.code = 'DUPLICATE_ENTITY'
      throw err
    }

    const warehouseStock = body.warehouseId && (body.initialQuantity ?? 0) > 0
      ? [{ warehouseId: body.warehouseId, quantity: body.initialQuantity ?? 0, reservedQuantity: 0 }]
      : []

    const product = await repo.create({
      tenantId,
      sku,
      name: body.name,
      description: body.description,
      category: body.category,
      tags: body.tags ?? [],
      status: 'active',
      unitOfMeasure: body.unitOfMeasure ?? 'each',
      costPrice: body.costPrice,
      sellingPrice: body.sellingPrice ?? 0,
      reorderPoint: body.reorderPoint ?? 0,
      reorderQuantity: body.reorderQuantity ?? 0,
      barcode: body.barcode,
      supplierId: body.supplierId,
      images: [],
      warehouseStock,
      createdBy: userId,
    })
    const response = toProductResponse(product)

    void webhookService.emitWebhookEvent(tenantId, 'product.created', {
      id: response.id,
      sku: response.sku,
      name: response.name,
    })

    return response
  },

  async update(
    tenantId: string,
    userId: string,
    productId: string,
    body: UpdateProductInput,
  ): Promise<ProductResponse> {
    const product = await repo.updateById(tenantId, productId, {
      $set: { ...body, updatedBy: userId },
    })
    if (!product) throw new NotFoundError('Product')
    const response = toProductResponse(product)

    void webhookService.emitWebhookEvent(tenantId, 'product.updated', {
      id: response.id,
      sku: response.sku,
      name: response.name,
    })

    return response
  },

  async delete(tenantId: string, productId: string): Promise<void> {
    const existing = await repo.findById(tenantId, productId)
    const deleted = await repo.hardDelete(tenantId, productId)
    if (!deleted) throw new NotFoundError('Product')

    if (existing) {
      void webhookService.emitWebhookEvent(tenantId, 'product.deleted', {
        id: String(existing._id),
        sku: existing.sku,
      })
    }
  },
}
