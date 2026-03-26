import { User, type IUser } from '@/models/User'
import { Tenant, type ITenant } from '@/models/Tenant'
import { BaseRepository } from '@/repositories/BaseRepository'

class UserRepository extends BaseRepository<IUser> {
  constructor() {
    super(User)
  }

  async findByEmail(tenantId: string, email: string): Promise<IUser | null> {
    // Select passwordHash explicitly (excluded by default via select: false is NOT set — but we need it for auth)
    return User.findOne({ tenantId, email: email.toLowerCase(), deletedAt: { $exists: false } })
      .select('+passwordHash')
      .lean() as Promise<IUser | null>
  }

  async incrementFailedLogins(tenantId: string, userId: string): Promise<void> {
    await User.updateOne(
      { tenantId, _id: userId },
      { $inc: { failedLoginAttempts: 1 } },
    )
  }

  async recordSuccessfulLogin(tenantId: string, userId: string, ip: string): Promise<void> {
    await User.updateOne(
      { tenantId, _id: userId },
      {
        $set: {
          failedLoginAttempts: 0,
          lastLoginAt: new Date(),
          lastLoginIp: ip,
          lockedUntil: undefined,
        },
      },
    )
  }

  async lockAccount(tenantId: string, userId: string, until: Date): Promise<void> {
    await User.updateOne(
      { tenantId, _id: userId },
      { $set: { lockedUntil: until, status: 'locked' } },
    )
  }

  // ── Password reset ────────────────────────────────────────────────────────────

  /** Find a user by email across ALL tenants (used for forgot-password where tenantId is not known) */
  async findByEmailAnyTenant(email: string): Promise<IUser | null> {
    return User.findOne({ email: email.toLowerCase(), deletedAt: { $exists: false } })
      .select('+passwordResetToken +passwordResetExpiresAt')
      .lean() as Promise<IUser | null>
  }

  /** Store hashed reset token + expiry on the user document */
  async setPasswordResetToken(userId: string, tokenHash: string, expiresAt: Date): Promise<void> {
    await User.updateOne(
      { _id: userId },
      { $set: { passwordResetToken: tokenHash, passwordResetExpiresAt: expiresAt } },
    )
  }

  /** Find a user by their hashed reset token (token not expired) */
  async findByPasswordResetToken(tokenHash: string): Promise<IUser | null> {
    return User.findOne({
      passwordResetToken: tokenHash,
      passwordResetExpiresAt: { $gt: new Date() },
      deletedAt: { $exists: false },
    })
      .select('+passwordResetToken +passwordResetExpiresAt')
      .lean() as Promise<IUser | null>
  }

  async findInvitedUserByToken(tokenHash: string, email?: string): Promise<IUser | null> {
    const filter: Record<string, unknown> = {
      inviteToken: tokenHash,
      inviteExpiresAt: { $gt: new Date() },
      status: 'invited',
      deletedAt: { $exists: false },
    }

    if (email) {
      filter.email = email.toLowerCase()
    }

    return User.findOne(filter)
      .select('+inviteToken +inviteExpiresAt')
      .lean() as Promise<IUser | null>
  }

  async acceptInvite(userId: string, passwordHash: string): Promise<void> {
    await User.updateOne(
      {
        _id: userId,
        status: 'invited',
        deletedAt: { $exists: false },
      },
      {
        $set: {
          status: 'active',
          passwordHash,
          emailVerified: true,
          emailVerifiedAt: new Date(),
          failedLoginAttempts: 0,
          lastLoginAt: new Date(),
        },
        $unset: {
          inviteToken: '',
          inviteExpiresAt: '',
        },
      },
    )
  }

  /** Update password hash and clear the reset token atomically */
  async resetPassword(userId: string, passwordHash: string): Promise<void> {
    await User.updateOne(
      { _id: userId },
      {
        $set: { passwordHash },
        $unset: { passwordResetToken: '', passwordResetExpiresAt: '' },
      },
    )
  }

  async setEmailVerificationToken(userId: string, tokenHash: string, expiresAt: Date): Promise<void> {
    await User.updateOne(
      { _id: userId },
      {
        $set: {
          emailVerificationToken: tokenHash,
          emailVerificationExpiresAt: expiresAt,
        },
      },
    )
  }

  async findByEmailVerificationToken(tokenHash: string): Promise<IUser | null> {
    return User.findOne({
      emailVerificationToken: tokenHash,
      emailVerificationExpiresAt: { $gt: new Date() },
      deletedAt: { $exists: false },
    })
      .select('+emailVerificationToken +emailVerificationExpiresAt')
      .lean() as Promise<IUser | null>
  }

  async markEmailVerified(userId: string): Promise<void> {
    await User.updateOne(
      { _id: userId },
      {
        $set: {
          emailVerified: true,
          emailVerifiedAt: new Date(),
        },
        $unset: {
          emailVerificationToken: '',
          emailVerificationExpiresAt: '',
        },
      },
    )
  }

  async findUnverifiedUserByEmail(email: string): Promise<IUser | null> {
    return User.findOne({
      email: email.toLowerCase(),
      emailVerified: false,
      deletedAt: { $exists: false },
    })
      .select('+emailVerificationToken +emailVerificationExpiresAt')
      .lean() as Promise<IUser | null>
  }

  async getUserForMfa(tenantId: string, userId: string): Promise<IUser | null> {
    return User.findOne({ _id: userId, tenantId, deletedAt: { $exists: false } })
      .select('+passwordHash')
      .lean() as Promise<IUser | null>
  }

  async setMfaSecret(tenantId: string, userId: string, secret: string): Promise<void> {
    await User.updateOne(
      { _id: userId, tenantId, deletedAt: { $exists: false } },
      { $set: { mfaSecret: secret, mfaEnabled: false } },
    )
  }

  async enableMfa(tenantId: string, userId: string): Promise<void> {
    await User.updateOne(
      { _id: userId, tenantId, deletedAt: { $exists: false } },
      { $set: { mfaEnabled: true } },
    )
  }

  async disableMfa(tenantId: string, userId: string): Promise<void> {
    await User.updateOne(
      { _id: userId, tenantId, deletedAt: { $exists: false } },
      {
        $set: { mfaEnabled: false },
        $unset: { mfaSecret: '', mfaBackupCodes: '' },
      },
    )
  }

  async addActiveSession(
    tenantId: string,
    userId: string,
    session: {
      sessionId: string
      deviceName: string
      ipAddress: string
      refreshTokenHash: string
      createdAt: Date
      lastActiveAt: Date
    },
    maxSessions = 10,
  ): Promise<void> {
    const user = await User.findOne(
      { _id: userId, tenantId, deletedAt: { $exists: false } },
      { activeSessions: 1 },
    ).lean()

    if (!user) return

    const existingSessions = [...(user.activeSessions ?? [])]
    const nextSessions = [...existingSessions, session]

    const sorted = nextSessions.sort(
      (a, b) => new Date(a.lastActiveAt).getTime() - new Date(b.lastActiveAt).getTime(),
    )
    const trimmed = sorted.slice(Math.max(0, sorted.length - maxSessions))

    await User.updateOne(
      { _id: userId, tenantId, deletedAt: { $exists: false } },
      { $set: { activeSessions: trimmed } },
    )
  }

  async findSessionByRefreshTokenHash(
    tenantId: string,
    userId: string,
    refreshTokenHash: string,
  ): Promise<{ sessionId: string } | null> {
    const user = await User.findOne(
      {
        _id: userId,
        tenantId,
        deletedAt: { $exists: false },
        'activeSessions.refreshTokenHash': refreshTokenHash,
      },
      { 'activeSessions.$': 1 },
    ).lean()

    const session = user?.activeSessions?.[0]
    if (!session) return null

    return { sessionId: String(session.sessionId) }
  }

  async rotateSessionRefreshToken(
    tenantId: string,
    userId: string,
    sessionId: string,
    refreshTokenHash: string,
  ): Promise<void> {
    await User.updateOne(
      {
        _id: userId,
        tenantId,
        deletedAt: { $exists: false },
        'activeSessions.sessionId': sessionId,
      },
      {
        $set: {
          'activeSessions.$.refreshTokenHash': refreshTokenHash,
          'activeSessions.$.lastActiveAt': new Date(),
        },
      },
    )
  }

  async clearAllSessions(tenantId: string, userId: string): Promise<void> {
    await User.updateOne(
      { _id: userId, tenantId, deletedAt: { $exists: false } },
      { $set: { activeSessions: [] } },
    )
  }

  async revokeSessionById(tenantId: string, userId: string, sessionId: string): Promise<void> {
    await User.updateOne(
      { _id: userId, tenantId, deletedAt: { $exists: false } },
      { $pull: { activeSessions: { sessionId } } },
    )
  }
}

class TenantRepository extends BaseRepository<ITenant> {
  constructor() {
    super(Tenant)
  }

  // Tenants have no tenantId scope — but BaseRepository requires it.
  // We override findById to use the tenant's own _id without tenantId scoping.
  async findTenantById(id: string): Promise<ITenant | null> {
    return Tenant.findById(id).lean() as Promise<ITenant | null>
  }

  async findTenantBySlug(slug: string): Promise<ITenant | null> {
    return Tenant.findOne({ slug: slug.toLowerCase(), deletedAt: { $exists: false } }).lean() as Promise<ITenant | null>
  }
}

export const userRepository = new UserRepository()
export const tenantRepository = new TenantRepository()

// ── Standalone helpers used only at registration time ─────────────────────────
// (These bypass BaseRepository intentionally — no tenantId exists yet at creation)

export async function createTenant(
  data: Pick<ITenant, 'name' | 'slug' | 'ownerEmail' | 'tier' | 'status' | 'limits' | 'settings'> & { industry?: string },
): Promise<ITenant> {
  const tenant = await Tenant.create(data)
  return tenant.toObject() as ITenant
}

export async function createAdminUser(data: {
  tenantId: string
  email: string
  firstName: string
  lastName: string
  passwordHash: string
  emailVerified?: boolean
}): Promise<IUser> {
  const user = await User.create({
    ...data,
    role: 'owner',
    status: 'active',
    emailVerified: data.emailVerified ?? false,
    warehouseIds: [],
    mfaEnabled: false,
    failedLoginAttempts: 0,
  })
  return user.toObject() as IUser
}

export async function emailExists(email: string): Promise<boolean> {
  const count = await User.countDocuments({ email: email.toLowerCase(), deletedAt: { $exists: false } })
  return count > 0
}

export async function slugExists(slug: string): Promise<boolean> {
  const count = await Tenant.countDocuments({ slug })
  return count > 0
}
