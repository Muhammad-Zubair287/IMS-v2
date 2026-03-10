import type { Feature, Tier } from '@/constants/features'

export interface AuthUser {
  id: string
  name: string
  email: string
  role: UserRole
  tier: Tier
  tenantId: string
  warehouseIds: string[]
  features: Record<Feature, boolean>
  limits: TierLimits
}

export type UserRole = 'admin' | 'manager' | 'staff' | 'viewer'

export interface TierLimits {
  maxUsers: number
  maxWarehouses: number
  maxSkus: number
  maxTransactionsPerMonth: number
  apiRateLimitPerMinute: number
  storageGb: number
  auditRetentionDays: number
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
