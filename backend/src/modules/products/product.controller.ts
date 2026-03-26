/// <reference path="../../types/express.d.ts" />
import type { Request, Response } from 'express'
import { productService } from './product.service'
import { sendSuccess } from '@/utils/apiResponse'
import type { ListProductsInput, CreateProductInput, UpdateProductInput } from './product.schema'

export const listProducts = async (req: Request, res: Response): Promise<void> => {
  const query = req.query as unknown as ListProductsInput
  const tenantId = req.user!.tenantId
  const skuLimit = req.user!.limits?.maxSkus ?? 500

  const result = await productService.list(tenantId, query, skuLimit)
  sendSuccess(res, result.products, 200, { cursor: result.nextCursor, total: result.total })
}

export const createProduct = async (req: Request, res: Response): Promise<void> => {
  const body = req.body as CreateProductInput
  const tenantId = req.user!.tenantId
  const userId = req.user!.sub
  const skuLimit = req.user!.limits?.maxSkus ?? 500

  const product = await productService.create(tenantId, userId, body, skuLimit)
  sendSuccess(res, product, 201)
}

export const getProduct = async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.user!.tenantId
  const { id } = req.params

  const product = await productService.getById(tenantId, id)
  sendSuccess(res, product)
}

export const updateProduct = async (req: Request, res: Response): Promise<void> => {
  const body = req.body as UpdateProductInput
  const tenantId = req.user!.tenantId
  const userId = req.user!.sub
  const { id } = req.params

  const product = await productService.update(tenantId, userId, id, body)
  sendSuccess(res, product)
}

export const deleteProduct = async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.user!.tenantId
  const { id } = req.params

  await productService.delete(tenantId, id)
  sendSuccess(res, { deleted: true })
}

export const getLowStockProducts = async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.user!.tenantId
  const skuLimit = req.user!.limits?.maxSkus ?? 500

  const result = await productService.list(
    tenantId,
    { limit: 50, lowStock: true, sort: 'createdAt', order: 'desc' },
    skuLimit,
  )
  sendSuccess(res, result.products, 200, { total: result.total })
}

export const getOutOfStockProducts = async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.user!.tenantId
  const skuLimit = req.user!.limits?.maxSkus ?? 500

  const result = await productService.list(
    tenantId,
    { limit: 50, outOfStock: true, sort: 'createdAt', order: 'desc' },
    skuLimit,
  )

  sendSuccess(res, result.products, 200, { total: result.total })
}
