import type { Request, Response } from 'express'
import { sendSuccess } from '@/utils/apiResponse'
import { getDashboardStats } from './dashboard.service'

export async function getStats(req: Request, res: Response): Promise<void> {
  const tenantId = req.user!.tenantId
  const period = (['7d', '30d', '90d'].includes(req.query['period'] as string)
    ? (req.query['period'] as '7d' | '30d' | '90d')
    : '30d')

  const data = await getDashboardStats(tenantId, period)
  sendSuccess(res, data)
}
