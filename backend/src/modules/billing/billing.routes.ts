import { Router } from 'express'
import { authenticate } from '@/middleware/authenticate'
import { authorize } from '@/middleware/authorize'
import { validate } from '@/middleware/validate'
import { asyncHandler } from '@/utils/asyncHandler'
import { ROLES } from '@/constants'
import { upgradePlanSchema } from './billing.schema'
import {
	getAccountDetail,
	upgradePlan,
	listInvoices,
	getUsage,
} from './billing.controller'

const router = Router()

router.use(authenticate())

router.get('/', asyncHandler(getAccountDetail))
router.post('/upgrade', authorize([ROLES.ADMIN]), validate(upgradePlanSchema), asyncHandler(upgradePlan))
router.get('/invoices', asyncHandler(listInvoices))
router.get('/usage', asyncHandler(getUsage))

export { router as billingRouter }
