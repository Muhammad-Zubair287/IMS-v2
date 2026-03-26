/// <reference path="../../types/express.d.ts" />
import type { Request, Response } from 'express'
import { userService } from './user.service'
import { sendSuccess } from '@/utils/apiResponse'
import type {
  ListUsersInput,
  CreateUserInput,
  UpdateUserInput,
  InviteUserInput,
  UpdateMyProfileInput,
  ChangeMyPasswordInput,
  SessionParamsInput,
  EnforceMfaInput,
} from './user.schema'

export const listUsers = async (req: Request, res: Response): Promise<void> => {
  const query = req.query as unknown as ListUsersInput
  const tenantId = req.user!.tenantId
  const result = await userService.list(tenantId, query)
  sendSuccess(res, result.users, 200, { cursor: result.nextCursor, total: result.total })
}

export const createUser = async (req: Request, res: Response): Promise<void> => {
  const body = req.body as CreateUserInput
  const tenantId = req.user!.tenantId
  const createdBy = req.user!.sub
  const user = await userService.create(tenantId, createdBy, body)
  sendSuccess(res, user, 201)
}

export const inviteUser = async (req: Request, res: Response): Promise<void> => {
  const body = req.body as InviteUserInput
  const tenantId = req.user!.tenantId
  const invitedBy = req.user!.sub
  const user = await userService.invite(tenantId, invitedBy, body)
  sendSuccess(res, user, 201)
}

export const getUser = async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.user!.tenantId
  const { id } = req.params
  const user = await userService.getById(tenantId, id)
  sendSuccess(res, user)
}

export const updateUser = async (req: Request, res: Response): Promise<void> => {
  const body = req.body as UpdateUserInput
  const tenantId = req.user!.tenantId
  const updatedBy = req.user!.sub
  const { id } = req.params
  const user = await userService.update(tenantId, updatedBy, id, body)
  sendSuccess(res, user)
}

export const deactivateUser = async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.user!.tenantId
  const actorUserId = req.user!.sub
  const { id } = req.params
  await userService.deactivate(tenantId, actorUserId, id)
  sendSuccess(res, { deactivated: true })
}

export const reinviteUser = async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.user!.tenantId
  const invitedBy = req.user!.sub
  const { id } = req.params
  const user = await userService.reinvite(tenantId, invitedBy, id)
  sendSuccess(res, user)
}

export const suspendUser = async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.user!.tenantId
  const { id } = req.params
  const user = await userService.setStatus(tenantId, id, 'suspended')
  sendSuccess(res, user)
}

export const unsuspendUser = async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.user!.tenantId
  const { id } = req.params
  const user = await userService.setStatus(tenantId, id, 'active')
  sendSuccess(res, user)
}

export const revokeUserSessions = async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.user!.tenantId
  const { id } = req.params
  await userService.revokeSessions(tenantId, id)
  sendSuccess(res, { revoked: true })
}

export const getMyProfile = async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.user!.tenantId
  const userId = req.user!.sub
  const user = await userService.getById(tenantId, userId)
  sendSuccess(res, user)
}

export const updateMyProfile = async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.user!.tenantId
  const userId = req.user!.sub
  const body = req.body as UpdateMyProfileInput
  const user = await userService.updateMyProfile(tenantId, userId, body)
  sendSuccess(res, user)
}

export const changeMyPassword = async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.user!.tenantId
  const userId = req.user!.sub
  const body = req.body as ChangeMyPasswordInput
  await userService.changeMyPassword(tenantId, userId, body)
  sendSuccess(res, { updated: true })
}

export const revokeMySessions = async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.user!.tenantId
  const userId = req.user!.sub
  await userService.revokeAllMySessions(tenantId, userId)
  sendSuccess(res, { revoked: true })
}

export const listMySessions = async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.user!.tenantId
  const userId = req.user!.sub
  const sessions = await userService.listMySessions(tenantId, userId)
  sendSuccess(res, sessions)
}

export const revokeMySessionById = async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.user!.tenantId
  const userId = req.user!.sub
  const { sessionId } = req.params as SessionParamsInput

  await userService.revokeMySession(tenantId, userId, sessionId)
  sendSuccess(res, { revoked: true })
}

export const transferOwnership = async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.user!.tenantId
  const currentOwnerId = req.user!.sub
  const { id } = req.params

  await userService.transferOwnership(tenantId, currentOwnerId, id)
  sendSuccess(res, { transferred: true })
}

export const enforceUserMfa = async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.user!.tenantId
  const { id } = req.params
  const body = req.body as EnforceMfaInput

  await userService.enforceMfaForUser(tenantId, id, body)
  sendSuccess(res, { updated: true })
}
