import { Router } from 'express'
import express from 'express'
import { adminAuthenticate } from '@/middleware/adminAuthenticate'
import { requirePlatformAuth } from '@/middleware/requirePlatformAuth'
import { validate } from '@/middleware/validate'
import { asyncHandler } from '@/utils/asyncHandler'
import { authLimiter } from '@/middleware/rateLimiter'
import { PLATFORM_PERMISSIONS } from '@/constants/platform'
import { platformController } from './platform.controller'
import {
  platformLoginSchema,
  manageTenantStatusSchema,
  extendTrialSchema,
  overridePlanSchema,
  tenantSearchQuerySchema,
  atRiskTenantQuerySchema,
  tenantActivityQuerySchema,
  tenantExportQuerySchema,
  tenantActionReasonSchema,
  tenantUsersQuerySchema,
  createTenantNoteSchema,
  sendTenantMessageSchema,
  billingSubscriptionsQuerySchema,
  billingChangePlanSchema,
  billingInvoicesQuerySchema,
  createBillingCreditSchema,
  createBillingCouponSchema,
  createTenantSchema,
  updateTenantSchema,
  startImpersonationSchema,
  listImpersonationQuerySchema,
  featureFlagsQuerySchema,
  updateFeatureFlagSchema,
  featureFlagOverrideSchema,
  betaEnrolSchema,
  systemQueueQuerySchema,
  systemErrorsQuerySchema,
  systemLogsQuerySchema,
  announcementQuerySchema,
  createAnnouncementSchema,
  updateAnnouncementSchema,
  invitePlatformUserSchema,
  updatePlatformUserSchema,
  auditQuerySchema,
} from './platform.schema'

const router = Router()

// ─── Public auth routes (strict rate limit) ────────────────────────────────
router.post(
  '/auth/login',
  authLimiter,
  validate(platformLoginSchema),
  asyncHandler(platformController.login),
)

router.post(
  '/billing/webhook',
  express.raw({ type: 'application/json' }),
  asyncHandler(platformController.billingWebhook),
)

// ─── Protected routes (require admin token) ────────────────────────────────
router.post(
  '/auth/logout',
  adminAuthenticate(),
  requirePlatformAuth(),
  asyncHandler(platformController.logout),
)

router.get(
  '/dashboard',
  adminAuthenticate(),
  requirePlatformAuth(PLATFORM_PERMISSIONS.DASHBOARD_READ),
  asyncHandler(platformController.getDashboard),
)

router.get(
  '/tenants',
  adminAuthenticate(),
  requirePlatformAuth(PLATFORM_PERMISSIONS.TENANTS_READ),
  asyncHandler(platformController.listTenants),
)

router.post(
  '/tenants',
  adminAuthenticate(),
  requirePlatformAuth(PLATFORM_PERMISSIONS.TENANTS_WRITE),
  validate(createTenantSchema),
  asyncHandler(platformController.createTenant),
)

router.get(
  '/tenants/search',
  adminAuthenticate(),
  requirePlatformAuth(PLATFORM_PERMISSIONS.TENANTS_READ),
  validate(tenantSearchQuerySchema, 'query'),
  asyncHandler(platformController.searchTenants),
)

router.get(
  '/tenants/at-risk',
  adminAuthenticate(),
  requirePlatformAuth(PLATFORM_PERMISSIONS.TENANTS_READ),
  validate(atRiskTenantQuerySchema, 'query'),
  asyncHandler(platformController.listAtRiskTenants),
)

router.get(
  '/tenants/export',
  adminAuthenticate(),
  requirePlatformAuth(PLATFORM_PERMISSIONS.TENANTS_READ),
  validate(tenantExportQuerySchema, 'query'),
  asyncHandler(platformController.exportTenants),
)

router.get(
  '/tenants/:tenantId',
  adminAuthenticate(),
  requirePlatformAuth(PLATFORM_PERMISSIONS.TENANTS_READ),
  asyncHandler(platformController.getTenant),
)

router.patch(
  '/tenants/:tenantId',
  adminAuthenticate(),
  requirePlatformAuth(PLATFORM_PERMISSIONS.TENANTS_WRITE),
  validate(updateTenantSchema),
  asyncHandler(platformController.updateTenant),
)

router.get(
  '/tenants/:tenantId/users',
  adminAuthenticate(),
  requirePlatformAuth(PLATFORM_PERMISSIONS.TENANTS_READ),
  validate(tenantUsersQuerySchema, 'query'),
  asyncHandler(platformController.listTenantUsers),
)

router.get(
  '/tenants/:tenantId/usage',
  adminAuthenticate(),
  requirePlatformAuth(PLATFORM_PERMISSIONS.TENANTS_READ),
  asyncHandler(platformController.getTenantUsage),
)

router.get(
  '/tenants/:tenantId/health',
  adminAuthenticate(),
  requirePlatformAuth(PLATFORM_PERMISSIONS.TENANTS_READ),
  asyncHandler(platformController.getTenantHealth),
)

router.get(
  '/tenants/:tenantId/activity',
  adminAuthenticate(),
  requirePlatformAuth(PLATFORM_PERMISSIONS.TENANTS_READ),
  validate(tenantActivityQuerySchema, 'query'),
  asyncHandler(platformController.getTenantActivity),
)

router.patch(
  '/tenants/:tenantId/status',
  adminAuthenticate(),
  requirePlatformAuth(PLATFORM_PERMISSIONS.TENANTS_WRITE),
  validate(manageTenantStatusSchema),
  asyncHandler(platformController.manageTenantStatus),
)

router.post(
  '/tenants/:tenantId/suspend',
  adminAuthenticate(),
  requirePlatformAuth(PLATFORM_PERMISSIONS.TENANTS_WRITE),
  validate(tenantActionReasonSchema),
  asyncHandler(platformController.suspendTenant),
)

router.post(
  '/tenants/:tenantId/unsuspend',
  adminAuthenticate(),
  requirePlatformAuth(PLATFORM_PERMISSIONS.TENANTS_WRITE),
  validate(tenantActionReasonSchema),
  asyncHandler(platformController.unsuspendTenant),
)

router.post(
  '/tenants/:tenantId/reset-demo',
  adminAuthenticate(),
  requirePlatformAuth(PLATFORM_PERMISSIONS.TENANTS_WRITE),
  validate(tenantActionReasonSchema),
  asyncHandler(platformController.resetDemoTenant),
)

router.delete(
  '/tenants/:tenantId',
  adminAuthenticate(),
  requirePlatformAuth(PLATFORM_PERMISSIONS.TENANTS_WRITE),
  validate(tenantActionReasonSchema),
  asyncHandler(platformController.deleteTenant),
)

router.post(
  '/tenants/:tenantId/notes',
  adminAuthenticate(),
  requirePlatformAuth(PLATFORM_PERMISSIONS.TENANTS_WRITE),
  validate(createTenantNoteSchema),
  asyncHandler(platformController.createTenantNote),
)

router.get(
  '/tenants/:tenantId/notes',
  adminAuthenticate(),
  requirePlatformAuth(PLATFORM_PERMISSIONS.TENANTS_READ),
  asyncHandler(platformController.listTenantNotes),
)

router.post(
  '/tenants/:tenantId/message',
  adminAuthenticate(),
  requirePlatformAuth(PLATFORM_PERMISSIONS.TENANTS_WRITE),
  validate(sendTenantMessageSchema),
  asyncHandler(platformController.sendTenantMessage),
)

router.get(
  '/billing/subscriptions',
  adminAuthenticate(),
  requirePlatformAuth(PLATFORM_PERMISSIONS.BILLING_READ),
  validate(billingSubscriptionsQuerySchema, 'query'),
  asyncHandler(platformController.listBillingSubscriptions),
)

router.get(
  '/billing/subscriptions/:id',
  adminAuthenticate(),
  requirePlatformAuth(PLATFORM_PERMISSIONS.BILLING_READ),
  asyncHandler(platformController.getBillingSubscription),
)

router.patch(
  '/billing/subscriptions/:id/plan',
  adminAuthenticate(),
  requirePlatformAuth(PLATFORM_PERMISSIONS.BILLING_WRITE),
  validate(billingChangePlanSchema),
  asyncHandler(platformController.changeBillingPlan),
)

router.post(
  '/billing/subscriptions/:id/cancel',
  adminAuthenticate(),
  requirePlatformAuth(PLATFORM_PERMISSIONS.BILLING_WRITE),
  validate(tenantActionReasonSchema),
  asyncHandler(platformController.cancelBillingSubscription),
)

router.post(
  '/billing/subscriptions/:id/pause',
  adminAuthenticate(),
  requirePlatformAuth(PLATFORM_PERMISSIONS.BILLING_WRITE),
  validate(tenantActionReasonSchema),
  asyncHandler(platformController.pauseBillingSubscription),
)

router.post(
  '/billing/subscriptions/:id/resume',
  adminAuthenticate(),
  requirePlatformAuth(PLATFORM_PERMISSIONS.BILLING_WRITE),
  validate(tenantActionReasonSchema),
  asyncHandler(platformController.resumeBillingSubscription),
)

router.get(
  '/billing/mrr',
  adminAuthenticate(),
  requirePlatformAuth(PLATFORM_PERMISSIONS.BILLING_READ),
  asyncHandler(platformController.getBillingMrr),
)

router.get(
  '/billing/arr',
  adminAuthenticate(),
  requirePlatformAuth(PLATFORM_PERMISSIONS.BILLING_READ),
  asyncHandler(platformController.getBillingArr),
)

router.get(
  '/billing/churn',
  adminAuthenticate(),
  requirePlatformAuth(PLATFORM_PERMISSIONS.BILLING_READ),
  asyncHandler(platformController.getBillingChurn),
)

router.get(
  '/billing/invoices',
  adminAuthenticate(),
  requirePlatformAuth(PLATFORM_PERMISSIONS.BILLING_READ),
  validate(billingInvoicesQuerySchema, 'query'),
  asyncHandler(platformController.listBillingInvoices),
)

router.get(
  '/billing/invoices/:id',
  adminAuthenticate(),
  requirePlatformAuth(PLATFORM_PERMISSIONS.BILLING_READ),
  asyncHandler(platformController.getBillingInvoice),
)

router.post(
  '/billing/invoices/:id/void',
  adminAuthenticate(),
  requirePlatformAuth(PLATFORM_PERMISSIONS.BILLING_WRITE),
  asyncHandler(platformController.voidBillingInvoice),
)

router.post(
  '/billing/invoices/:id/resend',
  adminAuthenticate(),
  requirePlatformAuth(PLATFORM_PERMISSIONS.BILLING_WRITE),
  asyncHandler(platformController.resendBillingInvoice),
)

router.get(
  '/billing/credits',
  adminAuthenticate(),
  requirePlatformAuth(PLATFORM_PERMISSIONS.BILLING_READ),
  asyncHandler(platformController.listBillingCredits),
)

router.post(
  '/billing/credits',
  adminAuthenticate(),
  requirePlatformAuth(PLATFORM_PERMISSIONS.BILLING_WRITE),
  validate(createBillingCreditSchema),
  asyncHandler(platformController.createBillingCredit),
)

router.get(
  '/billing/coupons',
  adminAuthenticate(),
  requirePlatformAuth(PLATFORM_PERMISSIONS.BILLING_READ),
  asyncHandler(platformController.listBillingCoupons),
)

router.post(
  '/billing/coupons',
  adminAuthenticate(),
  requirePlatformAuth(PLATFORM_PERMISSIONS.BILLING_WRITE),
  validate(createBillingCouponSchema),
  asyncHandler(platformController.createBillingCoupon),
)

router.delete(
  '/billing/coupons/:code',
  adminAuthenticate(),
  requirePlatformAuth(PLATFORM_PERMISSIONS.BILLING_WRITE),
  asyncHandler(platformController.deactivateBillingCoupon),
)

router.post(
  '/tenants/:tenantId/extend-trial',
  adminAuthenticate(),
  requirePlatformAuth(PLATFORM_PERMISSIONS.TENANTS_WRITE),
  validate(extendTrialSchema),
  asyncHandler(platformController.extendTrial),
)

router.patch(
  '/tenants/:tenantId/plan',
  adminAuthenticate(),
  requirePlatformAuth(PLATFORM_PERMISSIONS.TENANTS_WRITE),
  validate(overridePlanSchema),
  asyncHandler(platformController.overridePlan),
)

router.post(
  '/tenants/:tenantId/impersonate',
  adminAuthenticate(),
  requirePlatformAuth(PLATFORM_PERMISSIONS.TENANTS_IMPERSONATE),
  asyncHandler(platformController.impersonate),
)

router.post(
  '/impersonation/start',
  adminAuthenticate(),
  requirePlatformAuth(PLATFORM_PERMISSIONS.TENANTS_IMPERSONATE),
  validate(startImpersonationSchema),
  asyncHandler(platformController.startImpersonation),
)

router.delete(
  '/impersonation/:sessionId',
  adminAuthenticate(),
  requirePlatformAuth(PLATFORM_PERMISSIONS.TENANTS_IMPERSONATE),
  asyncHandler(platformController.endImpersonation),
)

router.get(
  '/impersonation/sessions',
  adminAuthenticate(),
  requirePlatformAuth(PLATFORM_PERMISSIONS.AUDIT_READ),
  validate(listImpersonationQuerySchema, 'query'),
  asyncHandler(platformController.listImpersonationSessions),
)

router.get(
  '/impersonation/history',
  adminAuthenticate(),
  requirePlatformAuth(PLATFORM_PERMISSIONS.AUDIT_READ),
  validate(listImpersonationQuerySchema, 'query'),
  asyncHandler(platformController.listImpersonationHistory),
)

router.get(
  '/flags',
  adminAuthenticate(),
  requirePlatformAuth(PLATFORM_PERMISSIONS.FLAGS_READ),
  validate(featureFlagsQuerySchema, 'query'),
  asyncHandler(platformController.listFeatureFlags),
)

router.get(
  '/flags/beta/programme',
  adminAuthenticate(),
  requirePlatformAuth(PLATFORM_PERMISSIONS.FLAGS_READ),
  asyncHandler(platformController.listBetaProgramme),
)

router.post(
  '/flags/beta/enrol',
  adminAuthenticate(),
  requirePlatformAuth(PLATFORM_PERMISSIONS.FLAGS_WRITE),
  validate(betaEnrolSchema),
  asyncHandler(platformController.enrolTenantToBeta),
)

router.delete(
  '/flags/beta/:tenantId/:flagKey',
  adminAuthenticate(),
  requirePlatformAuth(PLATFORM_PERMISSIONS.FLAGS_WRITE),
  asyncHandler(platformController.removeTenantFromBeta),
)

router.get(
  '/flags/:key',
  adminAuthenticate(),
  requirePlatformAuth(PLATFORM_PERMISSIONS.FLAGS_READ),
  asyncHandler(platformController.getFeatureFlag),
)

router.patch(
  '/flags/:key',
  adminAuthenticate(),
  requirePlatformAuth(PLATFORM_PERMISSIONS.FLAGS_WRITE),
  validate(updateFeatureFlagSchema),
  asyncHandler(platformController.updateFeatureFlag),
)

router.get(
  '/flags/:key/overrides',
  adminAuthenticate(),
  requirePlatformAuth(PLATFORM_PERMISSIONS.FLAGS_READ),
  asyncHandler(platformController.listFeatureFlagOverrides),
)

router.post(
  '/flags/:key/overrides',
  adminAuthenticate(),
  requirePlatformAuth(PLATFORM_PERMISSIONS.FLAGS_WRITE),
  validate(featureFlagOverrideSchema),
  asyncHandler(platformController.setFeatureFlagOverride),
)

router.delete(
  '/flags/:key/overrides/:tenantId',
  adminAuthenticate(),
  requirePlatformAuth(PLATFORM_PERMISSIONS.FLAGS_WRITE),
  asyncHandler(platformController.deleteFeatureFlagOverride),
)

router.get(
  '/system/health',
  adminAuthenticate(),
  requirePlatformAuth(PLATFORM_PERMISSIONS.SYSTEM_READ),
  asyncHandler(platformController.getSystemHealth),
)

router.get(
  '/system/health/:service',
  adminAuthenticate(),
  requirePlatformAuth(PLATFORM_PERMISSIONS.SYSTEM_READ),
  asyncHandler(platformController.getSystemHealth),
)

router.get(
  '/system/queues',
  adminAuthenticate(),
  requirePlatformAuth(PLATFORM_PERMISSIONS.SYSTEM_READ),
  asyncHandler(platformController.getQueueSummary),
)

router.get(
  '/system/queues/:queue',
  adminAuthenticate(),
  requirePlatformAuth(PLATFORM_PERMISSIONS.SYSTEM_READ),
  validate(systemQueueQuerySchema, 'query'),
  asyncHandler(platformController.getQueueDetails),
)

router.post(
  '/system/queues/:queue/retry-failed',
  adminAuthenticate(),
  requirePlatformAuth(PLATFORM_PERMISSIONS.SYSTEM_WRITE),
  asyncHandler(platformController.retryFailedQueueJobs),
)

router.delete(
  '/system/queues/:queue/failed',
  adminAuthenticate(),
  requirePlatformAuth(PLATFORM_PERMISSIONS.SYSTEM_WRITE),
  asyncHandler(platformController.clearFailedQueueJobs),
)

router.get(
  '/system/errors',
  adminAuthenticate(),
  requirePlatformAuth(PLATFORM_PERMISSIONS.SYSTEM_READ),
  validate(systemErrorsQuerySchema, 'query'),
  asyncHandler(platformController.listSystemErrors),
)

router.patch(
  '/system/errors/:id',
  adminAuthenticate(),
  requirePlatformAuth(PLATFORM_PERMISSIONS.SYSTEM_WRITE),
  asyncHandler(platformController.updateSystemError),
)

router.get(
  '/system/logs',
  adminAuthenticate(),
  requirePlatformAuth(PLATFORM_PERMISSIONS.SYSTEM_READ),
  validate(systemLogsQuerySchema, 'query'),
  asyncHandler(platformController.listSystemLogs),
)

router.get(
  '/system/metrics',
  adminAuthenticate(),
  requirePlatformAuth(PLATFORM_PERMISSIONS.SYSTEM_READ),
  asyncHandler(platformController.getSystemMetrics),
)

router.get(
  '/announcements',
  adminAuthenticate(),
  requirePlatformAuth(PLATFORM_PERMISSIONS.COMMUNICATIONS_READ),
  validate(announcementQuerySchema, 'query'),
  asyncHandler(platformController.listAnnouncements),
)

router.post(
  '/announcements',
  adminAuthenticate(),
  requirePlatformAuth(PLATFORM_PERMISSIONS.COMMUNICATIONS_WRITE),
  validate(createAnnouncementSchema),
  asyncHandler(platformController.createAnnouncement),
)

router.patch(
  '/announcements/:id',
  adminAuthenticate(),
  requirePlatformAuth(PLATFORM_PERMISSIONS.COMMUNICATIONS_WRITE),
  validate(updateAnnouncementSchema),
  asyncHandler(platformController.updateAnnouncement),
)

router.delete(
  '/announcements/:id',
  adminAuthenticate(),
  requirePlatformAuth(PLATFORM_PERMISSIONS.COMMUNICATIONS_WRITE),
  asyncHandler(platformController.deleteAnnouncement),
)

router.get(
  '/announcements/:id/stats',
  adminAuthenticate(),
  requirePlatformAuth(PLATFORM_PERMISSIONS.COMMUNICATIONS_READ),
  asyncHandler(platformController.getAnnouncementStats),
)

router.get(
  '/users',
  adminAuthenticate(),
  requirePlatformAuth(PLATFORM_PERMISSIONS.USERS_READ),
  asyncHandler(platformController.listPlatformUsers),
)

router.post(
  '/users/invite',
  adminAuthenticate(),
  requirePlatformAuth(PLATFORM_PERMISSIONS.USERS_WRITE),
  validate(invitePlatformUserSchema),
  asyncHandler(platformController.invitePlatformUser),
)

router.patch(
  '/users/:id',
  adminAuthenticate(),
  requirePlatformAuth(PLATFORM_PERMISSIONS.USERS_WRITE),
  validate(updatePlatformUserSchema),
  asyncHandler(platformController.updatePlatformUser),
)

router.delete(
  '/users/:id',
  adminAuthenticate(),
  requirePlatformAuth(PLATFORM_PERMISSIONS.USERS_WRITE),
  asyncHandler(platformController.deletePlatformUser),
)

router.get(
  '/users/me',
  adminAuthenticate(),
  requirePlatformAuth(PLATFORM_PERMISSIONS.USERS_READ),
  asyncHandler(platformController.getPlatformMe),
)

router.get(
  '/audit',
  adminAuthenticate(),
  requirePlatformAuth(PLATFORM_PERMISSIONS.AUDIT_READ),
  validate(auditQuerySchema, 'query'),
  asyncHandler(platformController.listAuditLogs),
)

router.get(
  '/audit/export',
  adminAuthenticate(),
  requirePlatformAuth(PLATFORM_PERMISSIONS.AUDIT_EXPORT),
  validate(auditQuerySchema, 'query'),
  asyncHandler(platformController.exportAuditLogs),
)

export { router as platformRouter }
