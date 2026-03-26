import { z } from 'zod'

const tenantLimitsSchema = z.object({
  maxUsers: z.number().int().min(1).optional(),
  maxWarehouses: z.number().int().min(1).optional(),
  maxSkus: z.number().int().min(1).optional(),
  maxTransactionsPerMonth: z.number().int().min(1).optional(),
})

const tenantSettingsSchema = z.object({
  timezone: z.string().optional(),
  currency: z.string().length(3).optional(),
  dateFormat: z.string().optional(),
  locale: z.string().optional(),
})

export const platformLoginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(1, 'Password is required'),
})

export const createTenantSchema = z.object({
  name: z.string().min(2).max(100),
  slug: z.string().regex(/^[a-z0-9-]+$/),
  ownerEmail: z.string().email(),
  adminFirstName: z.string().min(1).max(100),
  adminLastName: z.string().min(1).max(100),
  tier: z.enum(['starter', 'growth', 'enterprise']),
  industry: z.enum(['retail', 'manufacturing', 'wholesale', 'ecommerce', 'healthcare', 'distribution', 'other']),
  trialDays: z.number().int().min(0).max(365).optional(),
  settings: tenantSettingsSchema.optional(),
  limits: tenantLimitsSchema.optional(),
})

export const updateTenantSchema = z.object({
  name: z.string().min(2).max(100).optional(),
  settings: tenantSettingsSchema.optional(),
  limits: tenantLimitsSchema.optional(),
})

export const manageTenantStatusSchema = z.object({
  status: z.enum(['active', 'suspended', 'terminated']),
  reason: z.string().min(1, 'Reason is required').max(500),
})

export const extendTrialSchema = z.object({
  days: z.number().int().min(1).max(90),
  reason: z.string().min(1, 'Reason is required').max(500),
})

export const overridePlanSchema = z.object({
  tier: z.enum(['starter', 'growth', 'enterprise']),
  reason: z.string().min(1, 'Reason is required').max(500),
})

export const tenantSearchQuerySchema = z.object({
  q: z.string().min(1).max(100),
  limit: z.coerce.number().int().min(1).max(100).optional(),
})

export const atRiskTenantQuerySchema = z.object({
  minRisk: z.coerce.number().int().min(0).max(100).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
})

export const tenantActivityQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).optional(),
})

export const tenantExportQuerySchema = z.object({
  format: z.enum(['json', 'csv']).optional(),
  status: z.string().optional(),
  tier: z.string().optional(),
  search: z.string().optional(),
})

export const tenantActionReasonSchema = z.object({
  reason: z.string().min(1).max(500),
})

export const tenantUsersQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).optional(),
  status: z.string().optional(),
  role: z.string().optional(),
})

export const createTenantNoteSchema = z.object({
  note: z.string().min(1).max(2000),
})

export const sendTenantMessageSchema = z.object({
  subject: z.string().min(1).max(200),
  message: z.string().min(1).max(5000),
})

export const billingSubscriptionsQuerySchema = z.object({
  tier: z.enum(['starter', 'growth', 'enterprise']).optional(),
  status: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
})

export const billingChangePlanSchema = z.object({
  tier: z.enum(['starter', 'growth', 'enterprise']),
  reason: z.string().min(1).max(500),
})

export const billingInvoicesQuerySchema = z.object({
  status: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
})

export const createBillingCreditSchema = z.object({
  tenantId: z.string().min(1),
  amount: z.number().int().min(1),
  currency: z.string().length(3).optional(),
  reason: z.string().min(1).max(1000),
})

export const createBillingCouponSchema = z.object({
  code: z.string().min(3).max(50),
  discountType: z.enum(['percent', 'amount']),
  amountOff: z.number().int().min(1).optional(),
  percentOff: z.number().min(1).max(100).optional(),
  duration: z.enum(['once', 'repeating', 'forever']),
  durationInMonths: z.number().int().min(1).max(24).optional(),
  maxRedemptions: z.number().int().min(1).optional(),
  redeemBy: z.string().datetime().optional(),
})

export const startImpersonationSchema = z.object({
  tenantId: z.string().min(1),
  role: z.enum(['admin', 'manager', 'viewer', 'read_only']).default('read_only'),
  reason: z.string().min(1).max(500),
  reasonNotes: z.string().max(1000).optional(),
})

export const listImpersonationQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).optional(),
})

export const featureFlagsQuerySchema = z.object({
  key: z.string().optional(),
  isBeta: z.coerce.boolean().optional(),
})

export const updateFeatureFlagSchema = z.object({
  defaultEnabled: z.boolean().optional(),
  percentageRollout: z.number().min(0).max(100).optional(),
  isBeta: z.boolean().optional(),
})

export const featureFlagOverrideSchema = z.object({
  tenantId: z.string().min(1),
  enabled: z.boolean(),
})

export const betaEnrolSchema = z.object({
  tenantId: z.string().min(1),
  flagKey: z.string().min(1),
})

export const systemQueueQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).optional(),
})

export const systemErrorsQuerySchema = z.object({
  status: z.string().optional(),
  severity: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
})

export const systemLogsQuerySchema = z.object({
  tenantId: z.string().optional(),
  action: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(200).optional(),
})

export const announcementQuerySchema = z.object({
  status: z.enum(['draft', 'scheduled', 'active', 'expired', 'cancelled']).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
})

export const createAnnouncementSchema = z.object({
  title: z.string().min(1).max(200),
  body: z.string().min(1).max(5000),
  type: z.enum(['banner', 'modal', 'email', 'both']),
  severity: z.enum(['info', 'warning', 'critical']),
  target: z.object({
    type: z.enum(['all', 'plan', 'country', 'custom_list', 'trial', 'past_due']),
    plans: z.array(z.string()).optional(),
    countries: z.array(z.string()).optional(),
    tenantIds: z.array(z.string()).optional(),
  }),
  cta: z.object({
    label: z.string().optional(),
    url: z.string().url().optional(),
  }).optional(),
  showFrom: z.string().datetime().optional(),
  showUntil: z.string().datetime().optional(),
  status: z.enum(['draft', 'scheduled', 'active', 'expired', 'cancelled']).optional(),
})

export const updateAnnouncementSchema = createAnnouncementSchema.partial()

export const invitePlatformUserSchema = z.object({
  email: z.string().email(),
  name: z.string().min(1).max(200),
  role: z.enum(['super_admin', 'platform_admin', 'support_agent', 'billing_admin', 'developer', 'read_only']),
})

export const updatePlatformUserSchema = z.object({
  name: z.string().min(1).max(200).optional(),
  role: z.enum(['super_admin', 'platform_admin', 'support_agent', 'billing_admin', 'developer', 'read_only']).optional(),
  isActive: z.boolean().optional(),
})

export const auditQuerySchema = z.object({
  action: z.string().optional(),
  targetType: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(200).optional(),
})
