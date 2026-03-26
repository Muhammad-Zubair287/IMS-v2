import { Router } from 'express'
import { authenticate } from '@/middleware/authenticate'
import { authorize } from '@/middleware/authorize'
import { featureGuard } from '@/middleware/featureGuard'
import { validate } from '@/middleware/validate'
import { asyncHandler } from '@/utils/asyncHandler'
import { FEATURES, ROLES } from '@/constants'
import { getSsoConfig, putSsoConfig, deleteSsoConfig, testSsoConfig } from './settings.controller'
import { updateSsoSchema, testSsoSchema } from './settings.schema'

const router = Router()

router.use(authenticate())
router.use(featureGuard(FEATURES.SSO))
router.use(authorize([ROLES.OWNER]))

router.get('/sso', asyncHandler(getSsoConfig))
router.put('/sso', validate(updateSsoSchema), asyncHandler(putSsoConfig))
router.delete('/sso', asyncHandler(deleteSsoConfig))
router.post('/sso/test', validate(testSsoSchema), asyncHandler(testSsoConfig))

export { router as settingsRouter }
