import mongoose, { type FilterQuery, type QueryOptions } from 'mongoose'
import { BaseRepository } from '@/repositories/BaseRepository'
import { User } from '@/models'
import type { IUser } from '@/models/User'
import type { ListUsersInput } from './user.schema'
import { ROLES } from '@/constants'

export class UserRepository extends BaseRepository<IUser> {
  constructor() {
    super(User as any)
  }

  async listWithCursor(
    tenantId: string,
    filters: ListUsersInput,
  ): Promise<{ users: IUser[]; nextCursor: string | undefined; total: number }> {
    const { cursor, limit = 50, role, status, search } = filters

    const baseFilter: FilterQuery<IUser> = {}
    if (role) baseFilter.role = role
    if (status) baseFilter.status = status
    if (search) {
      const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
      ;(baseFilter as Record<string, unknown>).$or = [
        { firstName: new RegExp(escaped, 'i') },
        { lastName: new RegExp(escaped, 'i') },
        { email: new RegExp(escaped, 'i') },
      ]
    }

    const paginatedFilter: FilterQuery<IUser> = { ...baseFilter }
    if (cursor) {
      paginatedFilter._id = { $gt: cursor } as FilterQuery<IUser>['_id']
    }

    const options: QueryOptions = { sort: { _id: 1 }, limit: limit + 1 }

    const [users, total] = await Promise.all([
      this.find(tenantId, paginatedFilter, options, {
        _id: 1, tenantId: 1, email: 1, firstName: 1, lastName: 1,
        role: 1, status: 1, warehouseIds: 1, lastLoginAt: 1, createdAt: 1, updatedAt: 1,
      }),
      this.count(tenantId, baseFilter),
    ])

    const hasMore = users.length > limit
    const items = hasMore ? users.slice(0, limit) : users

    return {
      users: items,
      nextCursor: hasMore ? String(items[items.length - 1]._id) : undefined,
      total,
    }
  }

  async findByEmail(tenantId: string, email: string): Promise<IUser | null> {
    return this.findOne(tenantId, { email: email.toLowerCase() } as FilterQuery<IUser>)
  }

  async getForPasswordCheck(tenantId: string, userId: string): Promise<IUser | null> {
    return this.findById(tenantId, userId, {
      _id: 1,
      tenantId: 1,
      passwordHash: 1,
      status: 1,
      tokenInvalidBefore: 1,
    })
  }

  async setTokenInvalidBefore(tenantId: string, userId: string, at: Date): Promise<void> {
    await this.updateById(tenantId, userId, { $set: { tokenInvalidBefore: at } })
  }

  async updatePasswordAndInvalidateSessions(
    tenantId: string,
    userId: string,
    passwordHash: string,
    at: Date,
  ): Promise<void> {
    await this.updateById(tenantId, userId, {
      $set: {
        passwordHash,
        tokenInvalidBefore: at,
        failedLoginAttempts: 0,
      },
      $unset: {
        lockedUntil: '',
      },
    })
  }

  async listActiveSessions(
    tenantId: string,
    userId: string,
  ): Promise<
    Array<{
      sessionId: string
      deviceName: string
      ipAddress: string
      createdAt: Date
      lastActiveAt: Date
    }>
  > {
    const user = await this.findById(tenantId, userId, {
      _id: 1,
      activeSessions: 1,
    })

    if (!user) return []

    return (user.activeSessions ?? []).map((session) => ({
      sessionId: String(session.sessionId),
      deviceName: String(session.deviceName),
      ipAddress: String(session.ipAddress),
      createdAt: new Date(session.createdAt),
      lastActiveAt: new Date(session.lastActiveAt),
    }))
  }

  async revokeSessionById(tenantId: string, userId: string, sessionId: string): Promise<void> {
    await this.updateById(tenantId, userId, {
      $pull: {
        activeSessions: { sessionId },
      },
    } as any)
  }

  async revokeAllSessions(tenantId: string, userId: string): Promise<void> {
    await this.updateById(tenantId, userId, {
      $set: { activeSessions: [] },
    })
  }

  async countOwners(tenantId: string): Promise<number> {
    return this.count(tenantId, {
      role: ROLES.OWNER,
      deletedAt: { $exists: false },
    } as FilterQuery<IUser>)
  }

  async transferOwnership(tenantId: string, currentOwnerId: string, newOwnerId: string): Promise<void> {
    const session = await mongoose.startSession()
    try {
      await session.withTransaction(async () => {
        const demoteResult = await this.model.updateOne(
          {
            _id: currentOwnerId,
            tenantId,
            deletedAt: { $exists: false },
            role: ROLES.OWNER,
          } as FilterQuery<IUser>,
          {
            $set: {
              role: ROLES.ADMIN,
            },
          },
          { session },
        )

        if (demoteResult.matchedCount !== 1) {
          throw new Error('Current owner record not found for transfer')
        }

        const promoteResult = await this.model.updateOne(
          {
            _id: newOwnerId,
            tenantId,
            deletedAt: { $exists: false },
            role: ROLES.ADMIN,
            status: 'active',
          } as FilterQuery<IUser>,
          {
            $set: {
              role: ROLES.OWNER,
            },
          },
          { session },
        )

        if (promoteResult.matchedCount !== 1) {
          throw new Error('Target admin record not found for ownership transfer')
        }
      })
    } finally {
      await session.endSession()
    }
  }

  async setMfaEnforcement(tenantId: string, userId: string, enforced: boolean): Promise<void> {
    await this.updateById(tenantId, userId, {
      $set: {
        mfaEnforcedByAdmin: enforced,
        mfaEnforcedAt: enforced ? new Date() : null,
      },
    })
  }
}
