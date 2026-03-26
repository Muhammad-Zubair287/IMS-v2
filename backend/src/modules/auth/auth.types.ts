import type { IUser } from '@/models/User'
import type { ITenant } from '@/models/Tenant'

// ── Request payloads ──────────────────────────────────────────────────────────

export interface LoginRequest {
  email: string
  password: string
  mfaToken?: string
}

export interface RefreshRequest {
  // token comes from HttpOnly cookie — no body fields needed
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

// ── Response shapes ───────────────────────────────────────────────────────────

export interface AuthUser {
  id: string
  tenantId: string
  email: string
  firstName: string
  lastName: string
  role: string
  tier: string
  currency: string
  avatarUrl?: string
  mfaEnabled: boolean
  warehouseIds: string[]
  features: Record<string, boolean>
  limits: {
    maxUsers: number
    maxWarehouses: number
    maxSkus: number
    maxTransactionsPerMonth: number
  }
}

export interface LoginResponse {
  accessToken: string
  user: AuthUser
}

export interface RegisterResponse {
  message: string
  email: string
  verificationRequired: true
  devVerificationUrl?: string
}

export interface RefreshResponse {
  accessToken: string
  refreshToken?: string
}

export interface VerifyInviteResponse {
  email: string
  tenantName: string
}

export interface SsoCallbackResponse {
  accessToken: string
  user: AuthUser
}

export interface VerifyEmailResponse {
  message: string
}

// ── JWT payload (what we sign into the token) ─────────────────────────────────

export interface JwtPayload {
  sub: string          // userId
  tenantId: string
  role: string
  tier: string
  warehouseIds: string[]
  features: Record<string, boolean>
  limits: {
    maxUsers: number
    maxWarehouses: number
    maxSkus: number
    maxTransactionsPerMonth: number
  }
}

// ── Internal service types ────────────────────────────────────────────────────

export interface TokenPair {
  accessToken: string
  refreshToken: string
}

export type SafeUser = Omit<IUser, 'passwordHash' | 'mfaSecret' | 'mfaBackupCodes'> & { tenantTier: string }

// Helper to convert IUser + ITenant to AuthUser response shape
export function toAuthUser(user: IUser, tenant: ITenant, features: Record<string, boolean>): AuthUser {
  return {
    id: String(user._id),
    tenantId: String(user.tenantId),
    email: user.email,
    firstName: user.firstName,
    lastName: user.lastName,
    role: user.role,
    tier: tenant.tier,
    currency: tenant.settings?.currency ?? 'USD',
    avatarUrl: user.avatarUrl,
    mfaEnabled: user.mfaEnabled,
    warehouseIds: user.warehouseIds,
    features,
    limits: tenant.limits,
  }
}
