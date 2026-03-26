import { Router } from 'express'
import { authenticate } from '@/middleware/authenticate'
import { authorize } from '@/middleware/authorize'
import { featureGuard } from '@/middleware/featureGuard'
import { validate } from '@/middleware/validate'
import { asyncHandler } from '@/utils/asyncHandler'
import { FEATURES, ROLES } from '@/constants'
import {
  createUserSchema,
  updateUserSchema,
  listUsersSchema,
  inviteUserSchema,
  updateMyProfileSchema,
  changeMyPasswordSchema,
	sessionParamsSchema,
	enforceMfaSchema,
} from './user.schema'
import {
	listUsers,
	createUser,
	inviteUser,
	getUser,
	updateUser,
	deactivateUser,
	reinviteUser,
	suspendUser,
	unsuspendUser,
	revokeUserSessions,
	getMyProfile,
	updateMyProfile,
	changeMyPassword,
	revokeMySessions,
	listMySessions,
	revokeMySessionById,
	transferOwnership,
	enforceUserMfa,
} from './user.controller'

const router = Router()

router.use(authenticate())

router.get('/me', asyncHandler(getMyProfile))
router.patch('/me', validate(updateMyProfileSchema), asyncHandler(updateMyProfile))
router.post('/me/change-password', validate(changeMyPasswordSchema), asyncHandler(changeMyPassword))
router.get('/me/sessions', asyncHandler(listMySessions))
router.delete('/me/sessions/:sessionId', validate(sessionParamsSchema, 'params'), asyncHandler(revokeMySessionById))
router.delete('/me/sessions', asyncHandler(revokeMySessions))
router.post('/me/revoke-sessions', asyncHandler(revokeMySessions))

router.use(authorize([ROLES.ADMIN, ROLES.MANAGER]))

// GET /users (admin + manager)
router.get('/', validate(listUsersSchema, 'query'), asyncHandler(listUsers))

// POST /users (admin only)
router.post('/', authorize([ROLES.ADMIN]), validate(createUserSchema), asyncHandler(createUser))

// POST /users/invite (admin only)
router.post('/invite', authorize([ROLES.ADMIN]), validate(inviteUserSchema), asyncHandler(inviteUser))

// GET /users/:id
router.get('/:id', asyncHandler(getUser))

// PUT /users/:id (admin only)
router.put('/:id', authorize([ROLES.ADMIN]), validate(updateUserSchema), asyncHandler(updateUser))

// PATCH /users/:id (admin only)
router.patch('/:id', authorize([ROLES.ADMIN]), validate(updateUserSchema), asyncHandler(updateUser))

// DELETE /users/:id — deactivate (admin only)
router.delete('/:id', authorize([ROLES.ADMIN]), asyncHandler(deactivateUser))

router.post('/:id/reinvite', authorize([ROLES.ADMIN]), asyncHandler(reinviteUser))
router.post('/:id/suspend', authorize([ROLES.ADMIN]), asyncHandler(suspendUser))
router.post('/:id/unsuspend', authorize([ROLES.ADMIN]), asyncHandler(unsuspendUser))
router.post('/:id/revoke-sessions', authorize([ROLES.ADMIN]), asyncHandler(revokeUserSessions))
router.post('/:id/transfer-ownership', authorize([ROLES.OWNER]), asyncHandler(transferOwnership))
router.post(
	'/:id/enforce-mfa',
	authorize([ROLES.ADMIN]),
	featureGuard(FEATURES.MFA_ENFORCEMENT),
	validate(enforceMfaSchema),
	asyncHandler(enforceUserMfa),
)

export { router as userRouter }
