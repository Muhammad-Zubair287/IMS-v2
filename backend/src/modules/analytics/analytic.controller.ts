/// <reference path="../../types/express.d.ts" />
import type { Request, Response } from 'express'
import { sendSuccess } from '@/utils/apiResponse'
import { analyticsService } from './analytic.service'
import type {
  DemandFiltersInput,
  DashboardActivityFiltersInput,
  DashboardAlertsFiltersInput,
  StockAnalyticsFiltersInput,
  TopProductsFiltersInput,
  AiForecastParamsInput,
  AiFiltersInput,
} from './analytic.schema'

export const getDashboardKpisAnalytics = async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.user!.tenantId
  const data = await analyticsService.getDashboardKpis(tenantId, req.user!.warehouseIds)
  sendSuccess(res, data)
}

export const getDashboardActivityAnalytics = async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.user!.tenantId
  const query = req.query as unknown as DashboardActivityFiltersInput
  const data = await analyticsService.getDashboardActivity(tenantId, query.limit)
  sendSuccess(res, data)
}

export const getDashboardAlertsAnalytics = async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.user!.tenantId
  const query = req.query as unknown as DashboardAlertsFiltersInput
  const data = await analyticsService.getDashboardAlerts(tenantId, query.limit)
  sendSuccess(res, data)
}

export const getForecastAnalytics = async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.user!.tenantId
  const data = await analyticsService.getForecast(tenantId, {
    features: req.user!.features,
    tier: req.user!.tier,
  })
  sendSuccess(res, data)
}

export const getDemandAnalytics = async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.user!.tenantId
  const query = req.query as unknown as DemandFiltersInput
  const data = await analyticsService.getDemand(tenantId, query.groupBy, {
    features: req.user!.features,
    tier: req.user!.tier,
  })
  sendSuccess(res, data)
}

export const getStockMovementAnalytics = async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.user!.tenantId
  const query = req.query as unknown as StockAnalyticsFiltersInput
  const data = await analyticsService.getStockMovement(tenantId, query, req.user!.warehouseIds)
  sendSuccess(res, data)
}

export const getStockValueTrendAnalytics = async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.user!.tenantId
  const query = req.query as unknown as StockAnalyticsFiltersInput
  const data = await analyticsService.getStockValueTrend(tenantId, query, req.user!.warehouseIds)
  sendSuccess(res, data)
}

export const getTopProductsAnalytics = async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.user!.tenantId
  const query = req.query as unknown as TopProductsFiltersInput
  const data = await analyticsService.getTopProducts(tenantId, query, req.user!.warehouseIds)
  sendSuccess(res, data)
}

export const getTransactionBreakdownAnalytics = async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.user!.tenantId
  const query = req.query as unknown as StockAnalyticsFiltersInput
  const data = await analyticsService.getTransactionBreakdown(tenantId, query, req.user!.warehouseIds)
  sendSuccess(res, data)
}

export const getCategoryDistributionAnalytics = async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.user!.tenantId
  const data = await analyticsService.getCategoryDistribution(tenantId)
  sendSuccess(res, data)
}

export const getDeadStockSummaryAnalytics = async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.user!.tenantId
  const data = await analyticsService.getDeadStockSummary(tenantId)
  sendSuccess(res, data)
}

export const getWarehouseUtilisationAnalytics = async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.user!.tenantId
  const query = req.query as unknown as StockAnalyticsFiltersInput
  const data = await analyticsService.getWarehouseUtilisation(tenantId, query, req.user!.warehouseIds)
  sendSuccess(res, data)
}

export const getWarehouseActivityAnalytics = async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.user!.tenantId
  const query = req.query as unknown as StockAnalyticsFiltersInput
  const data = await analyticsService.getWarehouseActivity(tenantId, query, req.user!.warehouseIds)
  sendSuccess(res, data)
}

export const getTransferVolumeAnalytics = async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.user!.tenantId
  const query = req.query as unknown as StockAnalyticsFiltersInput
  const data = await analyticsService.getTransferVolume(tenantId, query, req.user!.warehouseIds)
  sendSuccess(res, data)
}

export const getSupplierDeliveryAnalytics = async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.user!.tenantId
  const query = req.query as unknown as StockAnalyticsFiltersInput
  const data = await analyticsService.getSupplierDelivery(tenantId, query, req.user!.warehouseIds)
  sendSuccess(res, data)
}

export const getPoSpendTrendAnalytics = async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.user!.tenantId
  const query = req.query as unknown as StockAnalyticsFiltersInput
  const data = await analyticsService.getPoSpendTrend(tenantId, query, req.user!.warehouseIds)
  sendSuccess(res, data)
}

export const getStockTakeAccuracyAnalytics = async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.user!.tenantId
  const data = await analyticsService.getStockTakeAccuracy(tenantId)
  sendSuccess(res, data)
}

export const getAiForecastAnalytics = async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.user!.tenantId
  const params = req.params as unknown as AiForecastParamsInput
  const data = await analyticsService.getAiForecast(tenantId, params.productId, {
    features: req.user!.features,
    tier: req.user!.tier,
  })
  sendSuccess(res, data)
}

export const getAiStockoutRiskAnalytics = async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.user!.tenantId
  const query = req.query as unknown as AiFiltersInput
  const data = await analyticsService.getAiStockoutRisk(tenantId, query, {
    features: req.user!.features,
    tier: req.user!.tier,
  })
  sendSuccess(res, data)
}

export const getAiSeasonalHeatmapAnalytics = async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.user!.tenantId
  const query = req.query as unknown as AiFiltersInput
  const data = await analyticsService.getAiSeasonalHeatmap(tenantId, query, {
    features: req.user!.features,
    tier: req.user!.tier,
  })
  sendSuccess(res, data)
}

export const getAiReorderCalendarAnalytics = async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.user!.tenantId
  const query = req.query as unknown as AiFiltersInput
  const data = await analyticsService.getAiReorderCalendar(tenantId, query, {
    features: req.user!.features,
    tier: req.user!.tier,
  })
  sendSuccess(res, data)
}

export const getAiInsightsSummaryAnalytics = async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.user!.tenantId
  const data = await analyticsService.getAiInsightsSummary(tenantId, {
    features: req.user!.features,
    tier: req.user!.tier,
  })
  sendSuccess(res, data)
}
