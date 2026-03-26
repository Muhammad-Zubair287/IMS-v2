import mongoose, { Document, Schema } from 'mongoose'
import { ROLES } from '@/constants'

export const USER_STATUSES = {
  ACTIVE: 'active',
  INACTIVE: 'inactive',
  INVITED: 'invited',
  SUSPENDED: 'suspended',
  DEACTIVATED: 'deactivated',
  LOCKED: 'locked',
} as const

export interface IUser extends Document {
  tenantId: string

  // Identity
  email: string
  firstName: string
  lastName: string
  avatarUrl?: string

  // Auth
  passwordHash?: string          // null for SSO-only users
  role: string
  status: string

  // Warehouse access — empty array means access to ALL warehouses
  warehouseIds: string[]

  // MFA
  mfaEnabled: boolean
  mfaSecret?: string             // TOTP secret (encrypted at rest)
  mfaBackupCodes?: string[]      // hashed backup codes
  mfaEnforcedByAdmin: boolean
  mfaEnforcedAt?: Date

  // SSO
  ssoProvider?: string           // 'saml' | 'oidc' | 'google' | 'microsoft'
  ssoId?: string                 // external identity provider subject ID

  // Session management
  activeSessions: Array<{
    sessionId: string
    deviceName: string
    ipAddress: string
    refreshTokenHash: string
    createdAt: Date
    lastActiveAt: Date
  }>
  lastLoginAt?: Date
  lastLoginIp?: string
  failedLoginAttempts: number
  lockedUntil?: Date
  tokenInvalidBefore?: Date

  // Invite flow
  inviteToken?: string
  inviteExpiresAt?: Date
  invitedBy?: string             // userId of inviter

  // Password reset
  passwordResetToken?: string
  passwordResetExpiresAt?: Date

  // Email verification
  emailVerified: boolean
  emailVerifiedAt?: Date
  emailVerificationToken?: string
  emailVerificationExpiresAt?: Date

  // Soft delete
  deletedAt?: Date

  createdAt: Date
  updatedAt: Date
}

const UserSchema = new Schema<IUser>(
  {
    tenantId: { type: String, required: true, index: true },

    email: { type: String, required: true, lowercase: true, trim: true },
    firstName: { type: String, required: true, trim: true },
    lastName: { type: String, required: true, trim: true },
    avatarUrl: { type: String },

    passwordHash: { type: String },
    role: {
      type: String,
      enum: Object.values(ROLES),
      required: true,
      default: ROLES.STAFF,
    },
    status: {
      type: String,
      enum: Object.values(USER_STATUSES),
      required: true,
      default: USER_STATUSES.INVITED,
    },

    warehouseIds: { type: [String], default: [] },

    mfaEnabled: { type: Boolean, default: false },
    mfaSecret: { type: String },
    mfaBackupCodes: { type: [String], select: false },  // never returned by default
    mfaEnforcedByAdmin: { type: Boolean, required: true, default: false },
    mfaEnforcedAt: { type: Date },

    ssoProvider: { type: String },
    ssoId: { type: String },

    activeSessions: {
      type: [
        {
          sessionId: { type: String, required: true },
          deviceName: { type: String, required: true },
          ipAddress: { type: String, required: true },
          refreshTokenHash: { type: String, required: true },
          createdAt: { type: Date, required: true },
          lastActiveAt: { type: Date, required: true },
        },
      ],
      default: [],
    },

    lastLoginAt: { type: Date },
    lastLoginIp: { type: String },
    failedLoginAttempts: { type: Number, default: 0 },
    lockedUntil: { type: Date },
    tokenInvalidBefore: { type: Date },

    inviteToken: { type: String },
    inviteExpiresAt: { type: Date },
    invitedBy: { type: String },

    passwordResetToken: { type: String, select: false },
    passwordResetExpiresAt: { type: Date, select: false },

    emailVerified: { type: Boolean, required: true, default: false },
    emailVerifiedAt: { type: Date },
    emailVerificationToken: { type: String, select: false },
    emailVerificationExpiresAt: { type: Date, select: false },

    deletedAt: { type: Date },
  },
  {
    timestamps: true,
    collection: 'users',
  },
)

// Compound indexes — tenantId first for multi-tenant queries
UserSchema.index({ tenantId: 1, email: 1 }, { unique: true })
UserSchema.index({ tenantId: 1, role: 1 })
UserSchema.index({ tenantId: 1, role: 1, deletedAt: 1 })
UserSchema.index({ tenantId: 1, status: 1 })
UserSchema.index({ tenantId: 1, deletedAt: 1 })
UserSchema.index({ tenantId: 1, 'activeSessions.sessionId': 1 })
UserSchema.index({ inviteToken: 1 }, { sparse: true })
UserSchema.index({ passwordResetToken: 1 }, { sparse: true })
UserSchema.index({ emailVerificationToken: 1 }, { sparse: true })
UserSchema.index({ ssoProvider: 1, ssoId: 1 }, { sparse: true })

export const User = mongoose.model<IUser>('User', UserSchema)
