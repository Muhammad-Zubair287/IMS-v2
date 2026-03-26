import { Router } from 'express'

import { FEATURES, ROLES } from '@/constants'
import { authenticate } from '@/middleware/authenticate'
import { authorize } from '@/middleware/authorize'
import { featureGuard } from '@/middleware/featureGuard'
import { validate } from '@/middleware/validate'
import { asyncHandler } from '@/utils/asyncHandler'

import { aiForecastingController } from './ai.controller'
import {
  forecastJobParamsSchema,
  forecastQuerySchema,
  productForecastParamsSchema,
  recomputeForecastSchema,
  updateForecastSettingsSchema,
  warehouseForecastParamsSchema,
} from './ai.schema'

const router = Router()

router.use(authenticate())
router.use(featureGuard(FEATURES.PREDICTIVE_ANALYTICS))

router.get(
  '/product/:productId',
  authorize([ROLES.ADMIN, ROLES.MANAGER]),
  validate(productForecastParamsSchema, 'params'),
  validate(forecastQuerySchema, 'query'),
  asyncHandler(aiForecastingController.getProductForecast.bind(aiForecastingController)),
)

router.get(
  '/warehouse/:warehouseId',
  authorize([ROLES.ADMIN, ROLES.MANAGER]),
  validate(warehouseForecastParamsSchema, 'params'),
  validate(forecastQuerySchema, 'query'),
  asyncHandler(aiForecastingController.getWarehouseForecasts.bind(aiForecastingController)),
)

router.get(
  '/risk',
  authorize([ROLES.ADMIN, ROLES.MANAGER]),
  validate(forecastQuerySchema, 'query'),
  asyncHandler(aiForecastingController.getStockoutRisk.bind(aiForecastingController)),
)

router.get(
  '/reorder-calendar',
  authorize([ROLES.ADMIN, ROLES.MANAGER]),
  validate(forecastQuerySchema, 'query'),
  asyncHandler(aiForecastingController.getReorderCalendar.bind(aiForecastingController)),
)

router.get(
  '/insights',
  authorize([ROLES.ADMIN, ROLES.MANAGER]),
  validate(forecastQuerySchema, 'query'),
  asyncHandler(aiForecastingController.getInsightsSummary.bind(aiForecastingController)),
)

router.get(
  '/seasonal',
  authorize([ROLES.ADMIN, ROLES.MANAGER]),
  validate(forecastQuerySchema, 'query'),
  asyncHandler(aiForecastingController.getSeasonalHeatmap.bind(aiForecastingController)),
)

router.post(
  '/recompute',
  authorize([ROLES.ADMIN, ROLES.MANAGER]),
  validate(recomputeForecastSchema),
  asyncHandler(aiForecastingController.recomputeForecasts.bind(aiForecastingController)),
)

router.post(
  '/recompute-all',
  authorize([ROLES.ADMIN]),
  validate(recomputeForecastSchema),
  asyncHandler(aiForecastingController.recomputeAllForecasts.bind(aiForecastingController)),
)

router.get(
  '/jobs',
  authorize([ROLES.ADMIN, ROLES.MANAGER]),
  validate(forecastQuerySchema, 'query'),
  asyncHandler(aiForecastingController.listJobs.bind(aiForecastingController)),
)

router.get(
  '/jobs/:jobId',
  authorize([ROLES.ADMIN, ROLES.MANAGER]),
  validate(forecastJobParamsSchema, 'params'),
  asyncHandler(aiForecastingController.getJobById.bind(aiForecastingController)),
)

router.get(
  '/settings',
  authorize([ROLES.ADMIN]),
  asyncHandler(aiForecastingController.getSettings.bind(aiForecastingController)),
)

router.patch(
  '/settings',
  authorize([ROLES.ADMIN]),
  validate(updateForecastSettingsSchema),
  asyncHandler(aiForecastingController.updateSettings.bind(aiForecastingController)),
)

export { router as aiForecastingRouter }
