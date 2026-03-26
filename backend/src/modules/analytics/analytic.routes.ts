import { Router } from 'express'
import { authenticate } from '@/middleware/authenticate'
import { featureGuard } from '@/middleware/featureGuard'
import { FEATURES } from '@/constants'
import { validate } from '@/middleware/validate'
import { asyncHandler } from '@/utils/asyncHandler'
import {
	analyticsFiltersSchema,
	demandFiltersSchema,
	dashboardActivityFiltersSchema,
	dashboardAlertsFiltersSchema,
	stockAnalyticsFiltersSchema,
	topProductsFiltersSchema,
	aiForecastParamsSchema,
	aiFiltersSchema,
} from './analytic.schema'
import {
	getForecastAnalytics,
	getDemandAnalytics,
	getDashboardKpisAnalytics,
	getDashboardActivityAnalytics,
	getDashboardAlertsAnalytics,
	getStockMovementAnalytics,
	getStockValueTrendAnalytics,
	getTopProductsAnalytics,
	getTransactionBreakdownAnalytics,
	getCategoryDistributionAnalytics,
	getDeadStockSummaryAnalytics,
	getWarehouseUtilisationAnalytics,
	getWarehouseActivityAnalytics,
	getTransferVolumeAnalytics,
	getSupplierDeliveryAnalytics,
	getPoSpendTrendAnalytics,
	getStockTakeAccuracyAnalytics,
	getAiForecastAnalytics,
	getAiStockoutRiskAnalytics,
	getAiSeasonalHeatmapAnalytics,
	getAiReorderCalendarAnalytics,
	getAiInsightsSummaryAnalytics,
} from './analytic.controller'

const router = Router()

router.use(authenticate())

router.get('/dashboard/kpis', asyncHandler(getDashboardKpisAnalytics))
router.get('/dashboard/activity', validate(dashboardActivityFiltersSchema, 'query'), asyncHandler(getDashboardActivityAnalytics))
router.get('/dashboard/alerts', validate(dashboardAlertsFiltersSchema, 'query'), asyncHandler(getDashboardAlertsAnalytics))

router.get('/stock-movement', validate(stockAnalyticsFiltersSchema, 'query'), asyncHandler(getStockMovementAnalytics))
router.get('/stock-value-trend', validate(stockAnalyticsFiltersSchema, 'query'), asyncHandler(getStockValueTrendAnalytics))
router.get('/top-products', validate(topProductsFiltersSchema, 'query'), asyncHandler(getTopProductsAnalytics))
router.get('/transaction-breakdown', validate(stockAnalyticsFiltersSchema, 'query'), asyncHandler(getTransactionBreakdownAnalytics))
router.get('/category-distribution', asyncHandler(getCategoryDistributionAnalytics))
router.get('/dead-stock-summary', asyncHandler(getDeadStockSummaryAnalytics))

router.get(
	'/warehouse-utilisation',
	featureGuard(FEATURES.ADVANCED_REPORTS),
	validate(stockAnalyticsFiltersSchema, 'query'),
	asyncHandler(getWarehouseUtilisationAnalytics),
)
router.get(
	'/warehouse-activity',
	featureGuard(FEATURES.ADVANCED_REPORTS),
	validate(stockAnalyticsFiltersSchema, 'query'),
	asyncHandler(getWarehouseActivityAnalytics),
)
router.get(
	'/transfer-volume',
	featureGuard(FEATURES.ADVANCED_REPORTS),
	validate(stockAnalyticsFiltersSchema, 'query'),
	asyncHandler(getTransferVolumeAnalytics),
)
router.get(
	'/supplier-delivery',
	featureGuard(FEATURES.ADVANCED_REPORTS),
	validate(stockAnalyticsFiltersSchema, 'query'),
	asyncHandler(getSupplierDeliveryAnalytics),
)
router.get(
	'/po-spend-trend',
	featureGuard(FEATURES.ADVANCED_REPORTS),
	validate(stockAnalyticsFiltersSchema, 'query'),
	asyncHandler(getPoSpendTrendAnalytics),
)
router.get('/stock-take-accuracy', featureGuard(FEATURES.ADVANCED_REPORTS), asyncHandler(getStockTakeAccuracyAnalytics))

router.get(
	'/ai/forecast/:productId',
	featureGuard(FEATURES.PREDICTIVE_ANALYTICS),
	validate(aiForecastParamsSchema, 'params'),
	asyncHandler(getAiForecastAnalytics),
)
router.get(
	'/ai/stockout-risk',
	featureGuard(FEATURES.PREDICTIVE_ANALYTICS),
	validate(aiFiltersSchema, 'query'),
	asyncHandler(getAiStockoutRiskAnalytics),
)
router.get(
	'/ai/seasonal-heatmap',
	featureGuard(FEATURES.PREDICTIVE_ANALYTICS),
	validate(aiFiltersSchema, 'query'),
	asyncHandler(getAiSeasonalHeatmapAnalytics),
)
router.get(
	'/ai/reorder-calendar',
	featureGuard(FEATURES.PREDICTIVE_ANALYTICS),
	validate(aiFiltersSchema, 'query'),
	asyncHandler(getAiReorderCalendarAnalytics),
)
router.get(
	'/ai/insights-summary',
	featureGuard(FEATURES.PREDICTIVE_ANALYTICS),
	asyncHandler(getAiInsightsSummaryAnalytics),
)

router.get(
	'/forecast',
	featureGuard(FEATURES.PREDICTIVE_ANALYTICS),
	validate(analyticsFiltersSchema, 'query'),
	asyncHandler(getForecastAnalytics),
)

router.get('/demand', featureGuard(FEATURES.PREDICTIVE_ANALYTICS), validate(demandFiltersSchema, 'query'), asyncHandler(getDemandAnalytics))

export { router as analyticsRouter }
