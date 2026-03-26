/// <reference path="../../types/express.d.ts" />
import type { Request, Response } from 'express'
import { sendSuccess } from '@/utils/apiResponse'
import { settingsService } from './settings.service'
import type { UpdateSsoInput, TestSsoInput } from './settings.schema'

export const getSsoConfig = async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.user!.tenantId
  const data = await settingsService.getSsoConfig(tenantId)
  sendSuccess(res, data)
}

export const putSsoConfig = async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.user!.tenantId
  const payload = req.body as UpdateSsoInput
  const data = await settingsService.updateSsoConfig(tenantId, payload)
  sendSuccess(res, data)
}

export const deleteSsoConfig = async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.user!.tenantId
  await settingsService.deleteSsoConfig(tenantId)
  sendSuccess(res, { deleted: true })
}

export const testSsoConfig = async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.user!.tenantId
  const payload = req.body as TestSsoInput
  const data = await settingsService.testSsoConfig(tenantId, payload)
  sendSuccess(res, data)
}
