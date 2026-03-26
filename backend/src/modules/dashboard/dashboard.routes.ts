import { Router } from 'express'
import { authenticate } from '@/middleware/authenticate'
import { validate } from '@/middleware/validate'
import { asyncHandler } from '@/utils/asyncHandler'
import { getStats } from './dashboard.controller'
import { dashboardStatsQuerySchema } from './dashboard.schema'

const router = Router()

router.use(authenticate())

// GET /api/v2/dashboard/stats?period=7d|30d|90d
router.get('/stats', validate(dashboardStatsQuerySchema, 'query'), asyncHandler(getStats))

export { router as dashboardRouter }
