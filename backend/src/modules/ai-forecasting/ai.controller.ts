import { Request, Response } from 'express'

import { sendSuccess } from '@/utils/apiResponse'

import { aiForecastingService } from './ai.service'

export class AiForecastingController {
  async getProductForecast(req: Request, res: Response): Promise<void> {
    const data = await aiForecastingService.getProductForecast(
      req.user!.tenantId,
      req.params.productId,
      Number(req.query.horizonDays),
    )
    sendSuccess(res, data)
  }

  async getWarehouseForecasts(req: Request, res: Response): Promise<void> {
    const data = await aiForecastingService.getWarehouseForecasts(
      req.user!.tenantId,
      req.params.warehouseId,
      Number(req.query.horizonDays),
    )
    sendSuccess(res, data)
  }

  async getStockoutRisk(req: Request, res: Response): Promise<void> {
    const data = await aiForecastingService.getStockoutRisk(
      req.user!.tenantId,
      Number(req.query.horizonDays),
    )
    sendSuccess(res, data)
  }

  async getReorderCalendar(req: Request, res: Response): Promise<void> {
    const data = await aiForecastingService.getReorderCalendar(
      req.user!.tenantId,
      Number(req.query.horizonDays),
    )
    sendSuccess(res, data)
  }

  async getInsightsSummary(req: Request, res: Response): Promise<void> {
    const data = await aiForecastingService.getInsightsSummary(
      req.user!.tenantId,
      Number(req.query.horizonDays),
    )
    sendSuccess(res, data)
  }

  async getSeasonalHeatmap(req: Request, res: Response): Promise<void> {
    const data = await aiForecastingService.getSeasonalHeatmap(
      req.user!.tenantId,
      Number(req.query.horizonDays),
    )
    sendSuccess(res, data)
  }

  async recomputeForecasts(req: Request, res: Response): Promise<void> {
    const data = await aiForecastingService.recomputeForecasts(req.user!.tenantId, req.user!.sub, req.body)
    sendSuccess(res, data)
  }

  async recomputeAllForecasts(req: Request, res: Response): Promise<void> {
    const horizonDays = Number(req.body.horizonDays) as 30 | 60 | 90
    const data = await aiForecastingService.recomputeAllForecasts(req.user!.tenantId, req.user!.sub, horizonDays)
    sendSuccess(res, data)
  }

  async listJobs(req: Request, res: Response): Promise<void> {
    const data = await aiForecastingService.listJobs(req.user!.tenantId, Number(req.query.limit ?? 50))
    sendSuccess(res, data)
  }

  async getJobById(req: Request, res: Response): Promise<void> {
    const data = await aiForecastingService.getJobById(req.user!.tenantId, req.params.jobId)
    sendSuccess(res, data)
  }

  async getSettings(req: Request, res: Response): Promise<void> {
    const data = await aiForecastingService.getSettings(req.user!.tenantId)
    sendSuccess(res, data)
  }

  async updateSettings(req: Request, res: Response): Promise<void> {
    const data = await aiForecastingService.updateSettings(req.user!.tenantId, req.body)
    sendSuccess(res, data)
  }
}

export const aiForecastingController = new AiForecastingController()
