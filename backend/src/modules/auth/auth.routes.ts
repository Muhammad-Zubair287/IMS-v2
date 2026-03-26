import { Router } from 'express'
import { authenticate } from '@/middleware/authenticate'
import { featureGuard } from '@/middleware/featureGuard'
import { validate } from '@/middleware/validate'
import { FEATURES } from '@/constants'
import {
	loginHandler,
	refreshHandler,
	logoutHandler,
	meHandler,
	registerHandler,
	verifyEmailHandler,
	resendVerificationHandler,
	forgotPasswordHandler,
	resetPasswordHandler,
	verifyInviteHandler,
	acceptInviteHandler,
	ssoMetadataHandler,
	ssoInitiateHandler,
	ssoCallbackHandler,
	mfaSetupHandler,
	mfaEnableHandler,
	mfaDisableHandler,
} from './auth.controller'
import {
	loginSchema,
	registerSchema,
	verifyEmailSchema,
	resendVerificationSchema,
	forgotPasswordSchema,
	resetPasswordSchema,
	verifyInviteSchema,
	acceptInviteSchema,
	ssoMetadataParamsSchema,
	ssoInitiateQuerySchema,
	ssoCallbackSchema,
	mfaVerifySchema,
	mfaDisableSchema,
} from './auth.schema'

const router = Router()

// POST /api/v2/auth/register
router.post('/register', validate(registerSchema), registerHandler)

// GET /api/v2/auth/verify-email  — public token verification endpoint
router.get('/verify-email', validate(verifyEmailSchema, 'query'), verifyEmailHandler)

// POST /api/v2/auth/verify-email/resend  — public resend endpoint
router.post('/verify-email/resend', validate(resendVerificationSchema), resendVerificationHandler)

// POST /api/v2/auth/login
router.post('/login', validate(loginSchema), loginHandler)

// POST /api/v2/auth/refresh  — reads HttpOnly cookie, returns new access token
router.post('/refresh', refreshHandler)

// POST /api/v2/auth/logout  — optional Bearer token, clears cookie
router.post('/logout', logoutHandler)

// GET /api/v2/auth/me  — returns current user from JWT payload
router.get('/me', authenticate(), meHandler)

// POST /api/v2/auth/forgot-password  — public; rate-limited per email in service
router.post('/forgot-password', validate(forgotPasswordSchema), forgotPasswordHandler)

// POST /api/v2/auth/reset-password  — public; token is the auth mechanism
router.post('/reset-password', validate(resetPasswordSchema), resetPasswordHandler)

// GET /api/v2/auth/accept-invite  — public token verification endpoint
router.get('/accept-invite', validate(verifyInviteSchema, 'query'), verifyInviteHandler)

// POST /api/v2/auth/accept-invite  — public invite acceptance endpoint
router.post('/accept-invite', validate(acceptInviteSchema), acceptInviteHandler)

// GET /api/v2/auth/sso/metadata/:tenantSlug
router.get('/sso/metadata/:tenantSlug', validate(ssoMetadataParamsSchema, 'params'), ssoMetadataHandler)

// GET /api/v2/auth/sso/initiate?tenantSlug=...
router.get('/sso/initiate', validate(ssoInitiateQuerySchema, 'query'), ssoInitiateHandler)

// POST /api/v2/auth/sso/callback
router.post('/sso/callback', validate(ssoCallbackSchema), ssoCallbackHandler)

// POST /api/v2/auth/mfa/setup
router.post('/mfa/setup', authenticate(), featureGuard(FEATURES.MFA_ENFORCEMENT), mfaSetupHandler)

// POST /api/v2/auth/mfa/enable
router.post('/mfa/enable', authenticate(), featureGuard(FEATURES.MFA_ENFORCEMENT), validate(mfaVerifySchema), mfaEnableHandler)

// POST /api/v2/auth/mfa/disable
router.post('/mfa/disable', authenticate(), featureGuard(FEATURES.MFA_ENFORCEMENT), validate(mfaDisableSchema), mfaDisableHandler)

export { router as authRouter }
