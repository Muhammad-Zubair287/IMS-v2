/// <reference path="../../types/express.d.ts" />
import type { Request, Response } from 'express'
import { sendSuccess } from '@/utils/apiResponse'
import { integrationsService } from './integrations.service'
import type {
  IntegrationIdParamsInput,
  IntegrationMappingIdParamsInput,
  UpdateIntegrationSettingsInput,
  SyncLogQueryInput,
  CreateProductMappingInput,
  UpdateProductMappingInput,
  AutoMatchMappingsInput,
} from './integrations.schema'

export const listIntegrationDetails = async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.user!.tenantId
  const data = await integrationsService.list(tenantId)
  sendSuccess(res, data)
}

export const getIntegrationDetail = async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.user!.tenantId
  const { id } = req.params as unknown as IntegrationIdParamsInput
  const data = await integrationsService.getById(tenantId, id)
  sendSuccess(res, data)
}

export const patchIntegrationSettings = async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.user!.tenantId
  const { id } = req.params as unknown as IntegrationIdParamsInput
  const body = req.body as UpdateIntegrationSettingsInput
  const data = await integrationsService.updateSettings(tenantId, id, body)
  sendSuccess(res, data)
}

export const triggerIntegrationSync = async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.user!.tenantId
  const { id } = req.params as unknown as IntegrationIdParamsInput
  const data = await integrationsService.triggerSync(tenantId, id)
  sendSuccess(res, data)
}

export const getIntegrationSyncLog = async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.user!.tenantId
  const { id } = req.params as unknown as IntegrationIdParamsInput
  const query = req.query as unknown as SyncLogQueryInput
  const data = await integrationsService.getSyncLog(tenantId, id, query.limit, query.status, query.cursor)
  sendSuccess(res, data.rows, 200, { cursor: data.nextCursor, total: data.total })
}

export const getIntegrationErrors = async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.user!.tenantId
  const { id } = req.params as unknown as IntegrationIdParamsInput
  const data = await integrationsService.getErrors(tenantId, id)
  sendSuccess(res, data)
}

export const clearIntegrationErrors = async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.user!.tenantId
  const { id } = req.params as unknown as IntegrationIdParamsInput
  const data = await integrationsService.clearErrors(tenantId, id)
  sendSuccess(res, data)
}

export const reconnectIntegration = async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.user!.tenantId
  const { id } = req.params as unknown as IntegrationIdParamsInput
  const data = await integrationsService.reconnect(tenantId, id)
  sendSuccess(res, data)
}

export const disconnectIntegration = async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.user!.tenantId
  const { id } = req.params as unknown as IntegrationIdParamsInput
  const data = await integrationsService.disconnect(tenantId, id)
  sendSuccess(res, data)
}

export const listIntegrationMappings = async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.user!.tenantId
  const { id } = req.params as unknown as IntegrationIdParamsInput
  const data = await integrationsService.listMappings(tenantId, id)
  sendSuccess(res, data)
}

export const createIntegrationMapping = async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.user!.tenantId
  const { id } = req.params as unknown as IntegrationIdParamsInput
  const body = req.body as CreateProductMappingInput
  const data = await integrationsService.createMapping(tenantId, id, body)
  sendSuccess(res, data, 201)
}

export const updateIntegrationMapping = async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.user!.tenantId
  const { id, mappingId } = req.params as unknown as IntegrationMappingIdParamsInput
  const body = req.body as UpdateProductMappingInput
  const data = await integrationsService.updateMapping(tenantId, id, mappingId, body)
  sendSuccess(res, data)
}

export const deleteIntegrationMapping = async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.user!.tenantId
  const { id, mappingId } = req.params as unknown as IntegrationMappingIdParamsInput
  const data = await integrationsService.deleteMapping(tenantId, id, mappingId)
  sendSuccess(res, data)
}

export const autoMatchIntegrationMappings = async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.user!.tenantId
  const { id } = req.params as unknown as IntegrationIdParamsInput
  const body = req.body as AutoMatchMappingsInput
  const data = await integrationsService.autoMatchMappings(tenantId, id, body)
  sendSuccess(res, data)
}
