/// <reference path="../../types/express.d.ts" />
import type { Request, Response } from 'express'
import { sendSuccess } from '@/utils/apiResponse'
import { billingService } from './billing.service'
import type { UpgradePlanInput } from './billing.schema'

export const getAccountDetail = async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.user!.tenantId
  const data = await billingService.getAccountDetail(tenantId, req.user!.tier)
  sendSuccess(res, data)
}

export const upgradePlan = async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.user!.tenantId
  const body = req.body as UpgradePlanInput
  const data = await billingService.upgradePlan(tenantId, body.targetPlan)
  sendSuccess(res, data)
}

export const listInvoices = async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.user!.tenantId
  const data = await billingService.listInvoices(tenantId)
  sendSuccess(res, data)
}

export const getUsage = async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.user!.tenantId
  const data = await billingService.getUsage(tenantId)
  sendSuccess(res, data)
}
