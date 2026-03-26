import type { Feature, Tier } from '@/constants/features'

export interface AuthUser {
  id: string
  tenantId: string
  email: string
  firstName: string
  lastName: string
  role: UserRole
  tier: Tier
  currency: string
  avatarUrl?: string
  mfaEnabled: boolean
  warehouseIds: string[]
  features: Record<Feature, boolean>
  limits: TierLimits
  addOns?: {
    whiteLabel?: boolean
    dedicatedDb?: boolean
  }
}

export type UserRole = 'owner' | 'admin' | 'manager' | 'staff' | 'viewer'

export interface TierLimits {
  maxUsers: number
  maxWarehouses: number
  maxSkus: number
  maxTransactionsPerMonth: number
  // Optional extended limits (Enterprise-only)
  apiRateLimitPerMinute?: number
  storageGb?: number
  auditRetentionDays?: number
}

export interface LoginRequest {
  email: string
  password: string
  mfaCode?: string
}

export interface LoginResponse {
  accessToken: string
  user: AuthUser
}

export interface RegisterRequest {
  firstName: string
  lastName: string
  email: string
  password: string
  orgName: string
  industry?: string
  timezone: string
  currency: string
  tier: 'starter' | 'growth' | 'enterprise'
}

export interface RegisterResponse {
  message: string
  email: string
  verificationRequired: true
  devVerificationUrl?: string
}
