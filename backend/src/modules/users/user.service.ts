import bcrypt from 'bcrypt'
import crypto from 'crypto'
import mongoose from 'mongoose'
import { UserRepository } from './user.repository'
import { NotFoundError } from '@/utils/errors'
import { Warehouse } from '@/models'
import { webhookService } from '@/modules/webhooks/webhook.service'
import type { IUser } from '@/models/User'
import type { IWarehouse } from '@/models/Warehouse'
import type { UserResponse, UserSessionResponse } from './user.types'
import { AppError } from '@/utils/errors'
import { ROLES } from '@/constants'
import type {
  CreateUserInput,
  UpdateUserInput,
  ListUsersInput,
  InviteUserInput,
  UpdateMyProfileInput,
  ChangeMyPasswordInput,
  EnforceMfaInput,
} from './user.schema'

const repo = new UserRepository()

async function resolveWarehouseLabel(tenantId: string, warehouseIds: string[]): Promise<string> {
  if (!warehouseIds || warehouseIds.length === 0) return 'All Warehouses'
  const wh = await (Warehouse as mongoose.Model<IWarehouse>).findOne(
    { tenantId, _id: warehouseIds[0] },
    { name: 1 },
  ).lean()
  const name = wh?.name ?? warehouseIds[0]
  return warehouseIds.length > 1 ? `${name} +${warehouseIds.length - 1}` : name
}

function toUserResponse(user: IUser, warehouseLabel: string): UserResponse {
  return {
    id: String(user._id),
    tenantId: user.tenantId,
    email: user.email,
    firstName: user.firstName,
    lastName: user.lastName,
    role: user.role,
    status: user.status,
    warehouseIds: user.warehouseIds ?? [],
    warehouseLabel,
    lastLoginAt: user.lastLoginAt?.toISOString(),
    createdAt: user.createdAt.toISOString(),
    updatedAt: user.updatedAt.toISOString(),
  }
}

export const userService = {
  async list(
    tenantId: string,
    query: ListUsersInput,
  ): Promise<{ users: UserResponse[]; nextCursor: string | undefined; total: number }> {
    const { users, nextCursor, total } = await repo.listWithCursor(tenantId, query)

    // Resolve warehouse labels in parallel
    const responses = await Promise.all(
      users.map(async (u) => {
        const label = await resolveWarehouseLabel(tenantId, u.warehouseIds ?? [])
        return toUserResponse(u, label)
      }),
    )

    return { users: responses, nextCursor, total }
  },

  async getById(tenantId: string, userId: string): Promise<UserResponse> {
    const user = await repo.findById(tenantId, userId)
    if (!user) throw new NotFoundError('User')
    const label = await resolveWarehouseLabel(tenantId, user.warehouseIds ?? [])
    return toUserResponse(user, label)
  },

  async create(tenantId: string, createdBy: string, body: CreateUserInput): Promise<UserResponse> {
        if (body.role === ROLES.OWNER) {
          throw new AppError(400, 'VALIDATION_ERROR', 'Use transfer ownership flow to assign owner role.')
        }

    const existing = await repo.findByEmail(tenantId, body.email)
    if (existing) {
      const err = new Error('A user with this email already exists') as Error & { statusCode: number; code: string }
      err.statusCode = 409
      err.code = 'DUPLICATE_ENTITY'
      throw err
    }

    const passwordHash = await bcrypt.hash(body.password, 12)

    const user = await repo.create({
      tenantId,
      email: body.email.toLowerCase(),
      firstName: body.firstName,
      lastName: body.lastName,
      role: body.role,
      status: 'active',
      warehouseIds: body.warehouseIds ?? [],
      passwordHash,
      mfaEnabled: false,
      failedLoginAttempts: 0,
      createdBy,
    } as any)

    void webhookService.emitWebhookEvent(tenantId, 'user.created', {
      id: String(user._id),
      email: user.email,
      role: user.role,
      status: user.status,
    })

    void webhookService.emitWebhookEvent(tenantId, 'user.invited', {
      id: String(user._id),
      email: user.email,
      role: user.role,
      status: user.status,
    })

    const label = await resolveWarehouseLabel(tenantId, user.warehouseIds ?? [])
    return toUserResponse(user, label)
  },

  async invite(tenantId: string, invitedBy: string, body: InviteUserInput): Promise<UserResponse> {
        if (body.role === ROLES.OWNER) {
          throw new AppError(400, 'VALIDATION_ERROR', 'Cannot invite owner role directly.')
        }

    const existing = await repo.findByEmail(tenantId, body.email)
    if (existing) {
      const err = new Error('A user with this email already exists') as Error & { statusCode: number; code: string }
      err.statusCode = 409
      err.code = 'DUPLICATE_ENTITY'
      throw err
    }

    const rawToken = crypto.randomUUID()
    const inviteToken = crypto.createHash('sha256').update(rawToken).digest('hex')

    const user = await repo.create({
      tenantId,
      email: body.email.toLowerCase(),
      firstName: body.firstName,
      lastName: body.lastName,
      role: body.role,
      status: 'invited',
      warehouseIds: body.warehouseIds ?? [],
      inviteToken,
      inviteExpiresAt: new Date(Date.now() + 72 * 60 * 60 * 1000),
      invitedBy,
      mfaEnabled: false,
      failedLoginAttempts: 0,
      createdBy: invitedBy,
    } as any)

    void webhookService.emitWebhookEvent(tenantId, 'user.created', {
      id: String(user._id),
      email: user.email,
      role: user.role,
      status: user.status,
    })

    const label = await resolveWarehouseLabel(tenantId, user.warehouseIds ?? [])
    return toUserResponse(user, label)
  },

  async update(tenantId: string, _updatedBy: string, userId: string, body: UpdateUserInput): Promise<UserResponse> {
    if (body.role === ROLES.OWNER) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Use transfer ownership flow to assign owner role.')
    }

    const user = await repo.updateById(tenantId, userId, { $set: body })
    if (!user) throw new NotFoundError('User')

    void webhookService.emitWebhookEvent(tenantId, 'user.updated', {
      id: String(user._id),
      email: user.email,
      role: user.role,
      status: user.status,
    })

    if (body.status === 'active') {
      void webhookService.emitWebhookEvent(tenantId, 'user.activated', {
        id: String(user._id),
        email: user.email,
        role: user.role,
        status: user.status,
      })
    }

    const label = await resolveWarehouseLabel(tenantId, user.warehouseIds ?? [])
    return toUserResponse(user, label)
  },

  async deactivate(tenantId: string, actorUserId: string, userId: string): Promise<void> {
    if (actorUserId === userId) {
      throw new AppError(400, 'VALIDATION_ERROR', 'You cannot deactivate your own account.')
    }

    const targetUser = await repo.findById(tenantId, userId)
    if (!targetUser) throw new NotFoundError('User')
    if (targetUser.role === ROLES.OWNER) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Owner account cannot be deactivated.')
    }

    const user = await repo.updateById(
      tenantId,
      userId,
      { $set: { status: 'deactivated', deletedAt: new Date() } },
    )
    if (!user) throw new NotFoundError('User')

    void webhookService.emitWebhookEvent(tenantId, 'user.deactivated', {
      id: String(user._id),
      email: user.email,
      role: user.role,
      status: user.status,
    })
  },

  async reinvite(tenantId: string, invitedBy: string, userId: string): Promise<UserResponse> {
    const rawToken = crypto.randomUUID()
    const inviteToken = crypto.createHash('sha256').update(rawToken).digest('hex')

    const user = await repo.updateById(
      tenantId,
      userId,
      {
        $set: {
          status: 'invited',
          inviteToken,
          inviteExpiresAt: new Date(Date.now() + 72 * 60 * 60 * 1000),
          invitedBy,
          deletedAt: null,
        },
      },
    )

    if (!user) throw new NotFoundError('User')

    void webhookService.emitWebhookEvent(tenantId, 'user.updated', {
      id: String(user._id),
      email: user.email,
      role: user.role,
      status: user.status,
    })

    void webhookService.emitWebhookEvent(tenantId, 'user.invited', {
      id: String(user._id),
      email: user.email,
      role: user.role,
      status: user.status,
    })

    const label = await resolveWarehouseLabel(tenantId, user.warehouseIds ?? [])
    return toUserResponse(user, label)
  },

  async setStatus(tenantId: string, userId: string, status: 'active' | 'suspended'): Promise<UserResponse> {
    const user = await repo.updateById(tenantId, userId, { $set: { status } })
    if (!user) throw new NotFoundError('User')

    void webhookService.emitWebhookEvent(tenantId, 'user.updated', {
      id: String(user._id),
      email: user.email,
      role: user.role,
      status: user.status,
    })

    const label = await resolveWarehouseLabel(tenantId, user.warehouseIds ?? [])
    return toUserResponse(user, label)
  },

  async updateMyProfile(tenantId: string, userId: string, body: UpdateMyProfileInput): Promise<UserResponse> {
    const user = await repo.updateById(tenantId, userId, { $set: body })
    if (!user) throw new NotFoundError('User')

    void webhookService.emitWebhookEvent(tenantId, 'user.updated', {
      id: String(user._id),
      email: user.email,
      role: user.role,
      status: user.status,
    })

    const label = await resolveWarehouseLabel(tenantId, user.warehouseIds ?? [])
    return toUserResponse(user, label)
  },

  async changeMyPassword(tenantId: string, userId: string, body: ChangeMyPasswordInput): Promise<void> {
    const user = await repo.getForPasswordCheck(tenantId, userId)
    if (!user) throw new NotFoundError('User')
    if (!user.passwordHash) {
      throw new AppError(409, 'PASSWORD_LOGIN_DISABLED', 'Password login is not enabled for this account.')
    }

    const isValid = await bcrypt.compare(body.currentPassword, user.passwordHash)
    if (!isValid) {
      throw new AppError(400, 'INVALID_CREDENTIALS', 'Current password is incorrect.')
    }

    const newPasswordHash = await bcrypt.hash(body.newPassword, 12)
    await repo.updatePasswordAndInvalidateSessions(tenantId, userId, newPasswordHash, new Date())
  },

  async revokeSessions(tenantId: string, userId: string): Promise<void> {
    const user = await repo.findById(tenantId, userId)
    if (!user) throw new NotFoundError('User')
    await repo.revokeAllSessions(tenantId, userId)
    await repo.setTokenInvalidBefore(tenantId, userId, new Date())
  },

  async listMySessions(tenantId: string, userId: string): Promise<UserSessionResponse[]> {
    const user = await repo.findById(tenantId, userId)
    if (!user) throw new NotFoundError('User')

    const sessions = await repo.listActiveSessions(tenantId, userId)
    return sessions
      .sort((a, b) => b.lastActiveAt.getTime() - a.lastActiveAt.getTime())
      .map((session) => ({
        sessionId: session.sessionId,
        deviceName: session.deviceName,
        ipAddress: session.ipAddress,
        createdAt: session.createdAt.toISOString(),
        lastActiveAt: session.lastActiveAt.toISOString(),
      }))
  },

  async revokeMySession(tenantId: string, userId: string, sessionId: string): Promise<void> {
    const user = await repo.findById(tenantId, userId)
    if (!user) throw new NotFoundError('User')

    await repo.revokeSessionById(tenantId, userId, sessionId)
  },

  async revokeAllMySessions(tenantId: string, userId: string): Promise<void> {
    const user = await repo.findById(tenantId, userId)
    if (!user) throw new NotFoundError('User')

    await repo.revokeAllSessions(tenantId, userId)
    await repo.setTokenInvalidBefore(tenantId, userId, new Date())
  },

  async transferOwnership(tenantId: string, currentOwnerId: string, newOwnerId: string): Promise<void> {
    if (currentOwnerId === newOwnerId) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Ownership is already assigned to this user.')
    }

    const currentOwner = await repo.findById(tenantId, currentOwnerId)
    if (!currentOwner) throw new NotFoundError('Current owner')
    if (currentOwner.role !== ROLES.OWNER) {
      throw new AppError(403, 'FORBIDDEN', 'Only owner can transfer ownership.')
    }

    const targetUser = await repo.findById(tenantId, newOwnerId)
    if (!targetUser) throw new NotFoundError('User')
    if (targetUser.role !== ROLES.ADMIN) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Ownership can only be transferred to an active admin user.')
    }
    if (targetUser.status !== 'active') {
      throw new AppError(400, 'VALIDATION_ERROR', 'Ownership can only be transferred to an active admin user.')
    }

    await repo.transferOwnership(tenantId, currentOwnerId, newOwnerId)
    await repo.setTokenInvalidBefore(tenantId, currentOwnerId, new Date())
    await repo.setTokenInvalidBefore(tenantId, newOwnerId, new Date())
  },

  async enforceMfaForUser(tenantId: string, userId: string, body: EnforceMfaInput): Promise<void> {
    const targetUser = await repo.findById(tenantId, userId)
    if (!targetUser) throw new NotFoundError('User')

    await repo.setMfaEnforcement(tenantId, userId, body.enforced)
  },
}
