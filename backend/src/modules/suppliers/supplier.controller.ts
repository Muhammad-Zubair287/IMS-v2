/// <reference path="../../types/express.d.ts" />
import type { Request, Response } from 'express'
import { supplierService } from './supplier.service'
import { sendSuccess } from '@/utils/apiResponse'
import type { ListSuppliersInput, CreateSupplierInput, UpdateSupplierInput } from './supplier.schema'

export const listSuppliers = async (req: Request, res: Response): Promise<void> => {
  const query = req.query as unknown as ListSuppliersInput
  const tenantId = req.user!.tenantId
  const result = await supplierService.list(tenantId, query, { features: req.user!.features, tier: req.user!.tier })
  sendSuccess(res, result.suppliers, 200, { cursor: result.nextCursor, total: result.total })
}

export const createSupplier = async (req: Request, res: Response): Promise<void> => {
  const body = req.body as CreateSupplierInput
  const tenantId = req.user!.tenantId
  const userId = req.user!.sub
  const supplier = await supplierService.create(tenantId, userId, body, { features: req.user!.features, tier: req.user!.tier })
  sendSuccess(res, supplier, 201)
}

export const getSupplier = async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.user!.tenantId
  const { id } = req.params
  const supplier = await supplierService.getById(tenantId, id, { features: req.user!.features, tier: req.user!.tier })
  sendSuccess(res, supplier)
}

export const updateSupplier = async (req: Request, res: Response): Promise<void> => {
  const body = req.body as UpdateSupplierInput
  const tenantId = req.user!.tenantId
  const userId = req.user!.sub
  const { id } = req.params
  const supplier = await supplierService.update(tenantId, userId, id, body, { features: req.user!.features, tier: req.user!.tier })
  sendSuccess(res, supplier)
}

export const approveSupplier = async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.user!.tenantId
  const { id } = req.params
  const supplier = await supplierService.approve(tenantId, id, { features: req.user!.features, tier: req.user!.tier })
  sendSuccess(res, supplier)
}

export const blacklistSupplier = async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.user!.tenantId
  const { id } = req.params
  const supplier = await supplierService.blacklist(tenantId, id, { features: req.user!.features, tier: req.user!.tier })
  sendSuccess(res, supplier)
}

export const unblacklistSupplier = async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.user!.tenantId
  const { id } = req.params
  const supplier = await supplierService.unblacklist(tenantId, id, { features: req.user!.features, tier: req.user!.tier })
  sendSuccess(res, supplier)
}
