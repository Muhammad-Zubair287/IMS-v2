import { Router } from 'express'
import { authenticate } from '@/middleware/authenticate'
import { authorize } from '@/middleware/authorize'
import { featureGuard } from '@/middleware/featureGuard'
import { validate } from '@/middleware/validate'
import { asyncHandler } from '@/utils/asyncHandler'
import { FEATURES, ROLES } from '@/constants'
import { patchWhiteLabelSchema } from './whiteLabel.schema'
import {
	getWhiteLabelConfig,
	getWhiteLabelDomainStatus,
	patchWhiteLabelConfig,
	verifyWhiteLabelEmailDomain,
} from './whiteLabel.controller'

const router = Router()

router.use(authenticate())
router.use(featureGuard(FEATURES.WHITE_LABEL))
router.use(authorize([ROLES.OWNER]))

router.get('/', asyncHandler(getWhiteLabelConfig))
router.patch('/', validate(patchWhiteLabelSchema), asyncHandler(patchWhiteLabelConfig))
router.get('/domain-status', asyncHandler(getWhiteLabelDomainStatus))
router.post('/email/verify-domain', asyncHandler(verifyWhiteLabelEmailDomain))

export { router as whiteLabelRouter }
