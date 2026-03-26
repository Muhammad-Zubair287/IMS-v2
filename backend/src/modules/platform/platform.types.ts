import type { AdminRole } from '@/models/AdminUser'
import type { PlatformPermission } from '@/constants/platform'

export interface PlatformAdminJwtPayload {
  sub: string
  email: string
  name: string
  role: AdminRole
  permissions: PlatformPermission[]
  type: 'platform'
  iss: 'stockra-platform'
  aud: 'stockra-platform-api'
  isAdmin: true
  iat: number
  exp: number
}

export interface PlatformLoginRequest {
  email: string
  password: string
}

export interface PlatformLoginResponse {
  accessToken: string
  admin: {
    id: string
    email: string
    name: string
    role: AdminRole
    permissions: PlatformPermission[]
  }
}

export interface TenantListQuery {
  status?: string
  tier?: string
  search?: string
  cursor?: string
  limit?: number
}

export interface TenantSearchQuery {
  q: string
  limit?: number
}

export interface AtRiskTenantQuery {
  minRisk?: number
  limit?: number
}

export interface TenantActivityQuery {
  limit?: number
}

export interface TenantExportQuery {
  format?: 'json' | 'csv'
  status?: string
  tier?: string
  search?: string
}

export interface TenantUsersQuery {
  limit?: number
  status?: string
  role?: string
}

export interface CreateTenantNoteInput {
  note: string
  createdByPlatformUserId: string
  createdByPlatformUserEmail: string
}

export interface SendTenantMessageInput {
  subject: string
  message: string
}

export interface BillingSubscriptionsQuery {
  tier?: 'starter' | 'growth' | 'enterprise'
  status?: string
  limit?: number
}

export interface ChangeSubscriptionPlanInput {
  tier: 'starter' | 'growth' | 'enterprise'
  reason: string
}

export interface BillingInvoicesQuery {
  status?: string
  limit?: number
}

export interface CreateBillingCreditInput {
  tenantId: string
  amount: number
  currency?: string
  reason: string
  createdByPlatformUserId: string
  createdByPlatformUserEmail: string
}

export interface CreateBillingCouponInput {
  code: string
  discountType: 'percent' | 'amount'
  amountOff?: number
  percentOff?: number
  duration: 'once' | 'repeating' | 'forever'
  durationInMonths?: number
  maxRedemptions?: number
  redeemBy?: string
}

export interface StartImpersonationInput {
  tenantId: string
  role: 'admin' | 'manager' | 'viewer' | 'read_only'
  reason: string
  reasonNotes?: string
}

export interface FeatureFlagOverrideInput {
  tenantId: string
  enabled: boolean
  setBy: string
}

export interface CreateAnnouncementInput {
  title: string
  body: string
  type: 'banner' | 'modal' | 'email' | 'both'
  severity: 'info' | 'warning' | 'critical'
  target: {
    type: 'all' | 'plan' | 'country' | 'custom_list' | 'trial' | 'past_due'
    plans?: string[]
    countries?: string[]
    tenantIds?: string[]
  }
  cta?: { label?: string; url?: string }
  showFrom?: string
  showUntil?: string
  status?: 'draft' | 'scheduled' | 'active' | 'expired' | 'cancelled'
  createdBy: string
}

export interface InvitePlatformUserInput {
  email: string
  name: string
  role: 'super_admin' | 'platform_admin' | 'support_agent' | 'billing_admin' | 'developer' | 'read_only'
  passwordHash: string
}

export interface CreateTenantInput {
  name: string
  slug: string
  ownerEmail: string
  adminFirstName: string
  adminLastName: string
  tier: 'starter' | 'growth' | 'enterprise'
  industry: 'retail' | 'manufacturing' | 'wholesale' | 'ecommerce' | 'healthcare' | 'distribution' | 'other'
  trialDays?: number
  settings?: {
    timezone?: string
    currency?: string
    dateFormat?: string
    locale?: string
  }
  limits?: {
    maxUsers?: number
    maxWarehouses?: number
    maxSkus?: number
    maxTransactionsPerMonth?: number
  }
}

export interface UpdateTenantInput {
  name?: string
  settings?: {
    timezone?: string
    currency?: string
    dateFormat?: string
    locale?: string
  }
  limits?: {
    maxUsers?: number
    maxWarehouses?: number
    maxSkus?: number
    maxTransactionsPerMonth?: number
  }
}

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
  mrr: number              // cents
  mrrTrend: number         // % change vs last month
  activeTenants: number
  newTenantsThisMonth: number
  platformUptime: number   // % (30-day rolling)
  churnRate: number        // %
  churnTrend: 'up' | 'down' | 'flat'
}

export interface SubscriptionBreakdownEntry {
  month: string
  starter: number
  growth: number
  enterprise: number
  mrr: number              // cents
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

export interface TenantUsage {
  users: { current: number; max: number }
  warehouses: { current: number; max: number }
  products: { current: number; max: number }
}

export interface ManageTenantStatusRequest {
  status: 'active' | 'suspended' | 'terminated'
  reason: string
}

export interface ExtendTrialRequest {
  days: number
  reason: string
}

export interface OverridePlanRequest {
  tier: 'starter' | 'growth' | 'enterprise'
  reason: string
}

export interface ImpersonateResponse {
  impersonationToken: string
  expiresAt: string
  tenantId: string
  tenantName: string
}
