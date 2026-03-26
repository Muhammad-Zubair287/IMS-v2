import { Router } from 'express'
import { authenticate } from '@/middleware/authenticate'
import { authorize } from '@/middleware/authorize'
import { featureGuard } from '@/middleware/featureGuard'
import { validate } from '@/middleware/validate'
import { asyncHandler } from '@/utils/asyncHandler'
import { ROLES, FEATURES } from '@/constants'
import {
  listTransactionsSchema,
  stockInSchema,
  stockOutSchema,
  transferSchema,
  adjustmentSchema,
} from './transaction.schema'
import {
  listTransactions,
  getTransactionStats,
  getTransaction,
  createStockIn,
  createStockOut,
  createTransfer,
  createAdjustment,
  approveTransaction,
  rejectTransaction,
} from './transaction.controller'

const router = Router()

router.use(authenticate())

// GET /transactions — list with filters + cursor pagination
router.get('/', validate(listTransactionsSchema, 'query'), asyncHandler(listTransactions))

// GET /transactions/stats — summary stats for dashboard header cards
router.get('/stats', asyncHandler(getTransactionStats))

// GET /transactions/:id
router.get('/:id', asyncHandler(getTransaction))

// POST /transactions/stock-in (admin + manager + staff)
router.post('/stock-in', authorize([ROLES.ADMIN, ROLES.MANAGER, ROLES.STAFF]), validate(stockInSchema), asyncHandler(createStockIn))

// POST /transactions/stock-out
router.post('/stock-out', authorize([ROLES.ADMIN, ROLES.MANAGER, ROLES.STAFF]), validate(stockOutSchema), asyncHandler(createStockOut))

// POST /transactions/transfer (Growth+ tier feature)
router.post('/transfer', featureGuard(FEATURES.MULTI_WAREHOUSE), authorize([ROLES.ADMIN, ROLES.MANAGER, ROLES.STAFF]), validate(transferSchema), asyncHandler(createTransfer))

// POST /transactions/adjustment (admin + manager only)
router.post('/adjustment', authorize([ROLES.ADMIN, ROLES.MANAGER]), validate(adjustmentSchema), asyncHandler(createAdjustment))

// POST /transactions/:id/approve (admin + manager)
router.post('/:id/approve', authorize([ROLES.ADMIN, ROLES.MANAGER]), asyncHandler(approveTransaction))

// POST /transactions/:id/reject (admin + manager)
router.post('/:id/reject', authorize([ROLES.ADMIN, ROLES.MANAGER]), asyncHandler(rejectTransaction))

export { router as transactionRouter }
