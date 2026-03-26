import { Router } from 'express'
import { authenticate } from '@/middleware/authenticate'
import { featureGuard } from '@/middleware/featureGuard'
import { authorize } from '@/middleware/authorize'
import { validate } from '@/middleware/validate'
import { asyncHandler } from '@/utils/asyncHandler'
import stockTakeController from './stockTake.controller'
import { ROLES, FEATURES } from '@/constants'
import {
  createStockTakeSchema,
  updateStockTakeSchema,
  listStockTakesSchema,
  updateCountLineSchema,
  approveDiscrepanciesSchema,
  ignoreDiscrepancyLineSchema,
  assignUsersSchema,
  unassignUsersSchema,
} from './stockTake.schema'

const router = Router()

/**
 * All routes require authentication and Growth+ tier (stockTakes available from Growth)
 */
router.use(authenticate())
router.use(featureGuard(FEATURES.STOCK_TAKES))

/**
 * GET /stock-takes — List stock takes
 */
router.get('/', validate(listStockTakesSchema, 'query'), asyncHandler(stockTakeController.listStockTakes))

/**
 * POST /stock-takes — Create stock take (Manager+)
 */
router.post(
  '/',
  authorize([ROLES.MANAGER, ROLES.ADMIN]),
  validate(createStockTakeSchema),
  asyncHandler(stockTakeController.createStockTake)
)

/**
 * GET /stock-takes/:id — Get stock take detail
 */
router.get('/:id', asyncHandler(stockTakeController.getStockTake))

/**
 * PATCH /stock-takes/:id — Update stock take metadata (Manager+)
 */
router.patch(
  '/:id',
  authorize([ROLES.MANAGER, ROLES.ADMIN]),
  validate(updateStockTakeSchema),
  asyncHandler(stockTakeController.updateStockTake)
)

/**
 * DELETE /stock-takes/:id — Cancel stock take (Admin only)
 */
router.delete('/:id', authorize([ROLES.ADMIN]), asyncHandler(stockTakeController.deleteStockTake))

/**
 * PATCH /stock-takes/:id/start — Start stock take (Manager+)
 */
router.patch(
  '/:id/start',
  authorize([ROLES.MANAGER, ROLES.ADMIN]),
  asyncHandler(stockTakeController.startStockTake)
)

/**
 * PATCH /stock-takes/:id/lines/:lineIndex — Update count line (Staff+)
 */
router.patch(
  '/:id/lines/:lineIndex',
  authorize([ROLES.STAFF, ROLES.MANAGER, ROLES.ADMIN]),
  validate(updateCountLineSchema),
  asyncHandler(stockTakeController.updateCountLine)
)

/**
 * GET /stock-takes/:id/discrepancies — Get discrepancy lines (Manager+)
 */
router.get('/:id/discrepancies', authorize([ROLES.MANAGER, ROLES.ADMIN]), asyncHandler(stockTakeController.getDiscrepancies))

/**
 * POST /stock-takes/:id/approve — Approve discrepancies (Manager+)
 */
router.post(
  '/:id/approve',
  authorize([ROLES.MANAGER, ROLES.ADMIN]),
  validate(approveDiscrepanciesSchema),
  asyncHandler(stockTakeController.approveDiscrepancies)
)

/**
 * POST /stock-takes/:id/submit-for-review — Move stock take to review state (Manager+)
 */
router.post(
  '/:id/submit-for-review',
  authorize([ROLES.MANAGER, ROLES.ADMIN]),
  asyncHandler(stockTakeController.submitForReview)
)

/**
 * POST /stock-takes/:id/freeze — Freeze warehouse outbound movements (Manager+)
 */
router.post(
  '/:id/freeze',
  authorize([ROLES.MANAGER, ROLES.ADMIN]),
  asyncHandler(stockTakeController.freezeStockTake)
)

/**
 * POST /stock-takes/:id/unfreeze — Unfreeze warehouse outbound movements (Manager+)
 */
router.post(
  '/:id/unfreeze',
  authorize([ROLES.MANAGER, ROLES.ADMIN]),
  asyncHandler(stockTakeController.unfreezeStockTake)
)

/**
 * POST /stock-takes/:id/complete — Complete stock take (Manager+)
 */
router.post(
  '/:id/complete',
  authorize([ROLES.MANAGER, ROLES.ADMIN]),
  asyncHandler(stockTakeController.completeStockTake)
)

router.post(
  '/:id/reveal',
  authorize([ROLES.MANAGER, ROLES.ADMIN]),
  asyncHandler(stockTakeController.revealStockTake)
)

router.post(
  '/:id/reopen',
  authorize([ROLES.MANAGER, ROLES.ADMIN]),
  asyncHandler(stockTakeController.reopenStockTake)
)

router.post(
  '/:id/lines/ignore',
  authorize([ROLES.MANAGER, ROLES.ADMIN]),
  validate(ignoreDiscrepancyLineSchema),
  asyncHandler(stockTakeController.ignoreDiscrepancyLine)
)

router.post(
  '/:id/assign',
  authorize([ROLES.MANAGER, ROLES.ADMIN]),
  validate(assignUsersSchema),
  asyncHandler(stockTakeController.assignStockTake)
)

router.post(
  '/:id/unassign',
  authorize([ROLES.MANAGER, ROLES.ADMIN]),
  validate(unassignUsersSchema),
  asyncHandler(stockTakeController.unassignStockTake)
)

router.get(
  '/:id/progress',
  authorize([ROLES.STAFF, ROLES.MANAGER, ROLES.ADMIN]),
  asyncHandler(stockTakeController.getStockTakeProgress)
)

router.get(
  '/:id/accuracy',
  authorize([ROLES.MANAGER, ROLES.ADMIN]),
  asyncHandler(stockTakeController.getStockTakeAccuracy)
)

router.get(
  '/:id/export',
  authorize([ROLES.MANAGER, ROLES.ADMIN]),
  asyncHandler(stockTakeController.exportStockTake)
)

router.get(
  '/:id/history',
  authorize([ROLES.MANAGER, ROLES.ADMIN]),
  asyncHandler(stockTakeController.getStockTakeHistory)
)

export default router
