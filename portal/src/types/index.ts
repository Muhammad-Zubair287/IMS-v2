// ─── Admin user ────────────────────────────────────────────────────────────
export type PlatformRole =
  | 'super_admin'
  | 'platform_admin'
  | 'support_agent'
  | 'billing_admin'
  | 'developer'
  | 'read_only'

export type PlatformPermission =
  | 'dashboard:read'
  | 'tenants:read'
  | 'tenants:write'
  | 'tenants:impersonate'
  | 'billing:read'
  | 'billing:write'
  | 'flags:read'
  | 'flags:write'
  | 'system:read'
  | 'system:write'
  | 'users:read'
  | 'users:write'
  | 'audit:read'
  | 'audit:export'
  | 'communications:read'
  | 'communications:write'

export interface AdminUser {
  id: string
  email: string
  name: string
  role: PlatformRole
  permissions: PlatformPermission[]
}

// ─── Tenant ────────────────────────────────────────────────────────────────
export interface TenantLimits {
  maxUsers: number
  maxWarehouses: number
  maxSkus: number
  maxTransactionsPerMonth: number
}

export interface TenantSettings {
  timezone: string
  currency: string
  dateFormat: string
  locale: string
}

export interface Tenant {
  _id: string
  name: string
  slug: string
  ownerEmail: string
  industry: string
  tier: 'starter' | 'growth' | 'enterprise'
  status: 'trial' | 'active' | 'grace_period' | 'suspended' | 'pending_downgrade' | 'pending_termination' | 'terminated'
  stripeCustomerId?: string
  stripeSubscriptionId?: string
  stripePriceId?: string
  trialEndsAt?: string
  currentPeriodEnd?: string
  cancelAtPeriodEnd: boolean
  limits: TenantLimits
  settings: TenantSettings
  logoUrl?: string
  customDomain?: string
  suspendedAt?: string
  terminatedAt?: string
  createdAt: string
  updatedAt: string
}

export interface TenantUsage {
  users: { current: number; max: number }
  warehouses: { current: number; max: number }
  products: { current: number; max: number }
}

// ─── Dashboard ─────────────────────────────────────────────────────────────
export type ServiceHealthStatus = 'healthy' | 'degraded' | 'down'

export interface ServiceHealth {
  status: ServiceHealthStatus
  responseTimeMs?: number
}

export interface SystemHealth {
  api: ServiceHealth
  database: ServiceHealth
  backgroundJobs: ServiceHealth
  emailService: ServiceHealth
  integrations: ServiceHealth
  storage: ServiceHealth
}

export interface KpiData {
  mrr: number
  mrrTrend: number
  activeTenants: number
  newTenantsThisMonth: number
  platformUptime: number
  churnRate: number
  churnTrend: 'up' | 'down' | 'flat'
}

export interface SubscriptionBreakdownEntry {
  month: string
  starter: number
  growth: number
  enterprise: number
  mrr: number
}

export interface RecentSignup {
  id: string
  name: string
  tier: string
  status: string
  createdAt: string
}

export interface DashboardData {
  kpis: KpiData
  subscriptionBreakdown: SubscriptionBreakdownEntry[]
  recentSignups: RecentSignup[]
  systemHealth: SystemHealth
}

// ─── API wrappers ──────────────────────────────────────────────────────────
export interface ApiSuccess<T> {
  success: true
  data: T
  meta?: {
    cursor?: string | null
    total?: number
  }
}

export interface ApiError {
  success: false
  error: {
    code: string
    message: string
  }
}
