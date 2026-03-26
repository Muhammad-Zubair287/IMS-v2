/// <reference path="../../types/express.d.ts" />
import type { Request, Response } from 'express'
import { warehouseService } from './warehouse.service'
import { sendSuccess } from '@/utils/apiResponse'
import type { ListWarehousesInput, CreateWarehouseInput, UpdateWarehouseInput } from './warehouse.schema'

export const listWarehouses = async (req: Request, res: Response): Promise<void> => {
  const query = req.query as unknown as ListWarehousesInput
  const tenantId = req.user!.tenantId
  const result = await warehouseService.list(tenantId, query)
  sendSuccess(res, result.warehouses, 200, { cursor: result.nextCursor, total: result.total })
}

export const listWarehousesSimple = async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.user!.tenantId
  const warehouses = await warehouseService.listSimple(tenantId)
  sendSuccess(res, warehouses)
}

export const createWarehouse = async (req: Request, res: Response): Promise<void> => {
  const body = req.body as CreateWarehouseInput
  const tenantId = req.user!.tenantId
  const userId = req.user!.sub
  const warehouse = await warehouseService.create(tenantId, userId, body)
  sendSuccess(res, warehouse, 201)
}

export const getWarehouse = async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.user!.tenantId
  const { id } = req.params
  const warehouse = await warehouseService.getById(tenantId, id)
  sendSuccess(res, warehouse)
}

export const updateWarehouse = async (req: Request, res: Response): Promise<void> => {
  const body = req.body as UpdateWarehouseInput
  const tenantId = req.user!.tenantId
  const userId = req.user!.sub
  const { id } = req.params
  const warehouse = await warehouseService.update(tenantId, userId, id, body)
  sendSuccess(res, warehouse)
}
