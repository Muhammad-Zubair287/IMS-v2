import mongoose, { Document, Schema } from 'mongoose'
import type { PlatformRole } from '@/constants/platform'

export type AdminRole = PlatformRole

export interface IAdminUser extends Document {
  email: string
  passwordHash: string
  name: string
  role: AdminRole
  isActive: boolean
  mfaEnabled: boolean
  mfaSecret?: string
  failedLoginAttempts: number
  lockedUntil?: Date
  lastLoginAt?: Date
  lastLoginIp?: string
  createdAt: Date
  updatedAt: Date
}

const AdminUserSchema = new Schema<IAdminUser>(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    passwordHash: { type: String, required: true },
    name: { type: String, required: true, trim: true },
    role: {
      type: String,
      enum: [
        'super_admin',
        'platform_admin',
        'support_agent',
        'billing_admin',
        'developer',
        'read_only',
      ],
      required: true,
      default: 'support_agent',
    },
    isActive: { type: Boolean, default: true },
    mfaEnabled: { type: Boolean, default: false },
    mfaSecret: { type: String },
    failedLoginAttempts: { type: Number, default: 0 },
    lockedUntil: { type: Date },
    lastLoginAt: { type: Date },
    lastLoginIp: { type: String },
  },
  {
    timestamps: true,
    collection: 'admin_users',
  },
)

export const AdminUser = mongoose.model<IAdminUser>('AdminUser', AdminUserSchema)
