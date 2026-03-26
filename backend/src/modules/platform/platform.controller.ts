import type { Request, Response } from 'express'
import { platformService } from './platform.service'
import { sendSuccess, sendError } from '@/utils/apiResponse'

export const platformController = {
  login: async (req: Request, res: Response): Promise<void> => {
    const result = await platformService.login(req.body as { email: string; password: string })
    sendSuccess(res, result)
  },

  logout: async (req: Request, res: Response): Promise<void> => {
    const token = req.headers.authorization?.slice(7)
    if (token) await platformService.logout(token)
    sendSuccess(res, { message: 'Logged out successfully' })
  },

  getDashboard: async (_req: Request, res: Response): Promise<void> => {
    const data = await platformService.getDashboardData()
    sendSuccess(res, data)
  },

  listTenants: async (req: Request, res: Response): Promise<void> => {
    const { status, tier, search, cursor, limit } = req.query as Record<string, string>
    const result = await platformService.listTenants({
      status,
      tier,
      search,
      cursor,
      limit: limit ? parseInt(limit, 10) : 20,
    })
    sendSuccess(res, { tenants: result.tenants }, 200, { cursor: result.nextCursor ?? undefined, total: result.total })
  },

  createTenant: async (req: Request, res: Response): Promise<void> => {
    const tenant = await platformService.createTenant(req.body as {
      name: string
      slug: string
      ownerEmail: string
      adminFirstName: string
      adminLastName: string
      tier: 'starter' | 'growth' | 'enterprise'
      industry: 'retail' | 'manufacturing' | 'wholesale' | 'ecommerce' | 'healthcare' | 'distribution' | 'other'
      trialDays?: number
      settings?: { timezone?: string; currency?: string; dateFormat?: string; locale?: string }
      limits?: { maxUsers?: number; maxWarehouses?: number; maxSkus?: number; maxTransactionsPerMonth?: number }
    })
    sendSuccess(res, { tenant })
  },

  updateTenant: async (req: Request, res: Response): Promise<void> => {
    const { tenantId } = req.params
    const tenant = await platformService.updateTenant(tenantId, req.body as {
      name?: string
      settings?: { timezone?: string; currency?: string; dateFormat?: string; locale?: string }
      limits?: { maxUsers?: number; maxWarehouses?: number; maxSkus?: number; maxTransactionsPerMonth?: number }
    })
    sendSuccess(res, { tenant })
  },

  getTenant: async (req: Request, res: Response): Promise<void> => {
    const { tenantId } = req.params
    const result = await platformService.getTenantDetail(tenantId)
    sendSuccess(res, result)
  },

  listTenantUsers: async (req: Request, res: Response): Promise<void> => {
    const { tenantId } = req.params
    const { limit, status, role } = req.query as unknown as {
      limit?: number
      status?: string
      role?: string
    }
    const users = await platformService.listTenantUsers(tenantId, { limit, status, role })
    sendSuccess(res, { users })
  },

  getTenantUsage: async (req: Request, res: Response): Promise<void> => {
    const { tenantId } = req.params
    const usage = await platformService.getTenantUsage(tenantId)
    sendSuccess(res, { usage })
  },

  getTenantHealth: async (req: Request, res: Response): Promise<void> => {
    const { tenantId } = req.params
    const health = await platformService.getTenantHealth(tenantId)
    sendSuccess(res, { health })
  },

  getTenantActivity: async (req: Request, res: Response): Promise<void> => {
    const { tenantId } = req.params
    const { limit } = req.query as unknown as { limit?: number }
    const activity = await platformService.getTenantActivity(tenantId, { limit })
    sendSuccess(res, { activity })
  },

  exportTenants: async (req: Request, res: Response): Promise<void> => {
    const { format, status, tier, search } = req.query as unknown as {
      format?: 'json' | 'csv'
      status?: string
      tier?: string
      search?: string
    }
    const rows = await platformService.exportTenants({ format, status, tier, search })

    if (format === 'csv') {
      const header = 'name,slug,ownerEmail,tier,status,healthScore,churnRisk,createdAt'
      const lines = rows.map((row) => {
        const name = String((row as { name?: unknown }).name ?? '').replace(/,/g, ' ')
        const slug = String((row as { slug?: unknown }).slug ?? '')
        const ownerEmail = String((row as { ownerEmail?: unknown }).ownerEmail ?? '')
        const tierValue = String((row as { tier?: unknown }).tier ?? '')
        const statusValue = String((row as { status?: unknown }).status ?? '')
        const healthScore = String((row as { healthScore?: unknown }).healthScore ?? 0)
        const churnRisk = String((row as { churnRisk?: unknown }).churnRisk ?? 0)
        const createdAt = String((row as { createdAt?: unknown }).createdAt ?? '')
        return `${name},${slug},${ownerEmail},${tierValue},${statusValue},${healthScore},${churnRisk},${createdAt}`
      })

      sendSuccess(res, {
        format: 'csv',
        fileName: `tenants_export_${Date.now()}.csv`,
        content: [header, ...lines].join('\n'),
      })
      return
    }

    sendSuccess(res, { format: 'json', rows })
  },

  searchTenants: async (req: Request, res: Response): Promise<void> => {
    const { q, limit } = req.query as unknown as { q: string; limit?: number }
    const tenants = await platformService.searchTenants({ q, limit })
    sendSuccess(res, { tenants })
  },

  listAtRiskTenants: async (req: Request, res: Response): Promise<void> => {
    const { minRisk, limit } = req.query as { minRisk?: number; limit?: number }
    const tenants = await platformService.listAtRiskTenants({ minRisk, limit })
    sendSuccess(res, { tenants })
  },

  manageTenantStatus: async (req: Request, res: Response): Promise<void> => {
    const { tenantId } = req.params
    const { status, reason } = req.body as { status: string; reason: string }
    const tenant = await platformService.manageTenantStatus(tenantId, status, reason)
    sendSuccess(res, { tenant })
  },

  suspendTenant: async (req: Request, res: Response): Promise<void> => {
    const { tenantId } = req.params
    const { reason } = req.body as { reason: string }
    const tenant = await platformService.suspendTenant(tenantId, reason)
    sendSuccess(res, { tenant })
  },

  unsuspendTenant: async (req: Request, res: Response): Promise<void> => {
    const { tenantId } = req.params
    const { reason } = req.body as { reason: string }
    const tenant = await platformService.unsuspendTenant(tenantId, reason)
    sendSuccess(res, { tenant })
  },

  resetDemoTenant: async (req: Request, res: Response): Promise<void> => {
    const { tenantId } = req.params
    const { reason } = req.body as { reason: string }
    const summary = await platformService.resetDemoTenant(tenantId, reason)
    sendSuccess(res, { summary })
  },

  deleteTenant: async (req: Request, res: Response): Promise<void> => {
    const { tenantId } = req.params
    const { reason } = req.body as { reason: string }
    const tenant = await platformService.deleteTenant(tenantId, reason)
    sendSuccess(res, { tenant })
  },

  createTenantNote: async (req: Request, res: Response): Promise<void> => {
    const { tenantId } = req.params
    const { note } = req.body as { note: string }

    const createdByPlatformUserId = req.user?.sub
    const createdByPlatformUserEmail = req.user?.email

    if (!createdByPlatformUserId || !createdByPlatformUserEmail) {
      sendError(res, 401, 'UNAUTHORIZED', 'Platform admin user not identified')
      return
    }

    const created = await platformService.createTenantNote(tenantId, {
      note,
      createdByPlatformUserId,
      createdByPlatformUserEmail,
    })
    sendSuccess(res, { note: created })
  },

  listTenantNotes: async (req: Request, res: Response): Promise<void> => {
    const { tenantId } = req.params
    const notes = await platformService.listTenantNotes(tenantId)
    sendSuccess(res, { notes })
  },

  sendTenantMessage: async (req: Request, res: Response): Promise<void> => {
    const { tenantId } = req.params
    const { subject, message } = req.body as { subject: string; message: string }
    const result = await platformService.sendTenantMessage(tenantId, { subject, message })
    sendSuccess(res, { result })
  },

  listBillingSubscriptions: async (req: Request, res: Response): Promise<void> => {
    const { tier, status, limit } = req.query as unknown as {
      tier?: 'starter' | 'growth' | 'enterprise'
      status?: string
      limit?: number
    }
    const subscriptions = await platformService.listBillingSubscriptions({ tier, status, limit })
    sendSuccess(res, { subscriptions })
  },

  getBillingSubscription: async (req: Request, res: Response): Promise<void> => {
    const { id } = req.params
    const subscription = await platformService.getBillingSubscription(id)
    sendSuccess(res, { subscription })
  },

  changeBillingPlan: async (req: Request, res: Response): Promise<void> => {
    const { id } = req.params
    const { tier, reason } = req.body as { tier: 'starter' | 'growth' | 'enterprise'; reason: string }
    const subscription = await platformService.changeBillingPlan(id, { tier, reason })
    sendSuccess(res, { subscription })
  },

  cancelBillingSubscription: async (req: Request, res: Response): Promise<void> => {
    const { id } = req.params
    const { reason } = req.body as { reason: string }
    const subscription = await platformService.cancelBillingSubscription(id, reason)
    sendSuccess(res, { subscription })
  },

  pauseBillingSubscription: async (req: Request, res: Response): Promise<void> => {
    const { id } = req.params
    const { reason } = req.body as { reason: string }
    const subscription = await platformService.pauseBillingSubscription(id, reason)
    sendSuccess(res, { subscription })
  },

  resumeBillingSubscription: async (req: Request, res: Response): Promise<void> => {
    const { id } = req.params
    const { reason } = req.body as { reason: string }
    const subscription = await platformService.resumeBillingSubscription(id, reason)
    sendSuccess(res, { subscription })
  },

  getBillingMrr: async (_req: Request, res: Response): Promise<void> => {
    const data = await platformService.getBillingMrr()
    sendSuccess(res, data)
  },

  getBillingArr: async (_req: Request, res: Response): Promise<void> => {
    const data = await platformService.getBillingArr()
    sendSuccess(res, data)
  },

  getBillingChurn: async (_req: Request, res: Response): Promise<void> => {
    const data = await platformService.getBillingChurn()
    sendSuccess(res, data)
  },

  listBillingInvoices: async (req: Request, res: Response): Promise<void> => {
    const { status, limit } = req.query as unknown as { status?: string; limit?: number }
    const invoices = await platformService.listBillingInvoices({ status, limit })
    sendSuccess(res, { invoices })
  },

  getBillingInvoice: async (req: Request, res: Response): Promise<void> => {
    const { id } = req.params
    const invoice = await platformService.getBillingInvoice(id)
    sendSuccess(res, { invoice })
  },

  voidBillingInvoice: async (req: Request, res: Response): Promise<void> => {
    const { id } = req.params
    const invoice = await platformService.voidBillingInvoice(id)
    sendSuccess(res, { invoice })
  },

  resendBillingInvoice: async (req: Request, res: Response): Promise<void> => {
    const { id } = req.params
    const invoice = await platformService.resendBillingInvoice(id)
    sendSuccess(res, { invoice })
  },

  listBillingCredits: async (_req: Request, res: Response): Promise<void> => {
    const credits = await platformService.listBillingCredits()
    sendSuccess(res, { credits })
  },

  createBillingCredit: async (req: Request, res: Response): Promise<void> => {
    const { tenantId, amount, currency, reason } = req.body as {
      tenantId: string
      amount: number
      currency?: string
      reason: string
    }

    const createdByPlatformUserId = req.user?.sub
    const createdByPlatformUserEmail = req.user?.email
    if (!createdByPlatformUserId || !createdByPlatformUserEmail) {
      sendError(res, 401, 'UNAUTHORIZED', 'Platform admin user not identified')
      return
    }

    const credit = await platformService.createBillingCredit({
      tenantId,
      amount,
      currency,
      reason,
      createdByPlatformUserId,
      createdByPlatformUserEmail,
    })
    sendSuccess(res, { credit })
  },

  listBillingCoupons: async (_req: Request, res: Response): Promise<void> => {
    const coupons = await platformService.listBillingCoupons()
    sendSuccess(res, { coupons })
  },

  createBillingCoupon: async (req: Request, res: Response): Promise<void> => {
    const coupon = await platformService.createBillingCoupon(req.body as {
      code: string
      discountType: 'percent' | 'amount'
      amountOff?: number
      percentOff?: number
      duration: 'once' | 'repeating' | 'forever'
      durationInMonths?: number
      maxRedemptions?: number
      redeemBy?: string
    })
    sendSuccess(res, { coupon })
  },

  deactivateBillingCoupon: async (req: Request, res: Response): Promise<void> => {
    const { code } = req.params
    const coupon = await platformService.deactivateBillingCoupon(code)
    sendSuccess(res, { coupon })
  },

  billingWebhook: async (req: Request, res: Response): Promise<void> => {
    const signature = req.headers['stripe-signature']
    if (!signature || Array.isArray(signature)) {
      sendError(res, 400, 'VALIDATION_ERROR', 'Missing Stripe signature')
      return
    }

    if (!Buffer.isBuffer(req.body)) {
      sendError(res, 400, 'VALIDATION_ERROR', 'Webhook payload must be raw body')
      return
    }

    const result = await platformService.processStripeWebhook(req.body, signature)
    sendSuccess(res, result)
  },

  listFeatureFlags: async (req: Request, res: Response): Promise<void> => {
    const { key, isBeta } = req.query as unknown as { key?: string; isBeta?: boolean }
    const flags = await platformService.listFeatureFlags({ key, isBeta })
    sendSuccess(res, { flags })
  },

  getFeatureFlag: async (req: Request, res: Response): Promise<void> => {
    const { key } = req.params
    const flag = await platformService.getFeatureFlag(key)
    sendSuccess(res, { flag })
  },

  updateFeatureFlag: async (req: Request, res: Response): Promise<void> => {
    const { key } = req.params
    const flag = await platformService.updateFeatureFlag(key, req.body as Record<string, unknown>)
    sendSuccess(res, { flag })
  },

  listFeatureFlagOverrides: async (req: Request, res: Response): Promise<void> => {
    const { key } = req.params
    const flag = await platformService.getFeatureFlag(key)
    const overrides = (flag as { overrides?: unknown[] }).overrides ?? []
    sendSuccess(res, { overrides })
  },

  setFeatureFlagOverride: async (req: Request, res: Response): Promise<void> => {
    const { key } = req.params
    const { tenantId, enabled } = req.body as { tenantId: string; enabled: boolean }
    const setBy = req.user?.sub
    if (!setBy) {
      sendError(res, 401, 'UNAUTHORIZED', 'Platform admin user not identified')
      return
    }
    const flag = await platformService.setFeatureFlagOverride(key, { tenantId, enabled, setBy })
    sendSuccess(res, { flag })
  },

  deleteFeatureFlagOverride: async (req: Request, res: Response): Promise<void> => {
    const { key, tenantId } = req.params
    const flag = await platformService.removeFeatureFlagOverride(key, tenantId)
    sendSuccess(res, { flag })
  },

  listBetaProgramme: async (_req: Request, res: Response): Promise<void> => {
    const flags = await platformService.listBetaProgramme()
    sendSuccess(res, { flags })
  },

  enrolTenantToBeta: async (req: Request, res: Response): Promise<void> => {
    const { tenantId, flagKey } = req.body as { tenantId: string; flagKey: string }
    const flag = await platformService.enrolTenantToBeta(tenantId, flagKey)
    sendSuccess(res, { flag })
  },

  removeTenantFromBeta: async (req: Request, res: Response): Promise<void> => {
    const { tenantId, flagKey } = req.params
    const flag = await platformService.removeTenantFromBeta(tenantId, flagKey)
    sendSuccess(res, { flag })
  },

  getSystemHealth: async (_req: Request, res: Response): Promise<void> => {
    const health = await platformService.getSystemHealth()
    sendSuccess(res, { health })
  },

  getQueueSummary: async (_req: Request, res: Response): Promise<void> => {
    const queues = await platformService.getQueueSummary()
    sendSuccess(res, { queues })
  },

  getQueueDetails: async (req: Request, res: Response): Promise<void> => {
    const { queue } = req.params
    const { limit } = req.query as unknown as { limit?: number }
    const details = await platformService.getQueueDetails(queue, limit)
    sendSuccess(res, details)
  },

  retryFailedQueueJobs: async (req: Request, res: Response): Promise<void> => {
    const { queue } = req.params
    const result = await platformService.retryFailedQueueJobs(queue)
    sendSuccess(res, result)
  },

  clearFailedQueueJobs: async (req: Request, res: Response): Promise<void> => {
    const { queue } = req.params
    const result = await platformService.clearFailedQueueJobs(queue)
    sendSuccess(res, result)
  },

  listSystemErrors: async (req: Request, res: Response): Promise<void> => {
    const { limit } = req.query as unknown as { limit?: number }
    const errors = await platformService.listSystemErrors(limit)
    sendSuccess(res, { errors })
  },

  updateSystemError: async (req: Request, res: Response): Promise<void> => {
    const { id } = req.params
    const { status } = req.body as { status?: 'acknowledged' | 'resolved' | 'ignored' }
    const result = await platformService.updateSystemError(id, status)
    sendSuccess(res, result)
  },

  listSystemLogs: async (req: Request, res: Response): Promise<void> => {
    const { tenantId, action, limit } = req.query as unknown as { tenantId?: string; action?: string; limit?: number }
    const logs = await platformService.listSystemLogs({ tenantId, action, limit })
    sendSuccess(res, { logs })
  },

  getSystemMetrics: async (_req: Request, res: Response): Promise<void> => {
    const metrics = await platformService.getSystemMetrics()
    sendSuccess(res, { metrics })
  },

  listAnnouncements: async (req: Request, res: Response): Promise<void> => {
    const { status, limit } = req.query as unknown as { status?: string; limit?: number }
    const announcements = await platformService.listAnnouncements(status, limit)
    sendSuccess(res, { announcements })
  },

  createAnnouncement: async (req: Request, res: Response): Promise<void> => {
    const createdBy = req.user?.sub
    if (!createdBy) {
      sendError(res, 401, 'UNAUTHORIZED', 'Platform admin user not identified')
      return
    }
    const announcement = await platformService.createAnnouncement({ ...(req.body as Record<string, unknown>), createdBy } as never)
    sendSuccess(res, { announcement })
  },

  updateAnnouncement: async (req: Request, res: Response): Promise<void> => {
    const { id } = req.params
    const announcement = await platformService.updateAnnouncement(id, req.body as Record<string, unknown>)
    sendSuccess(res, { announcement })
  },

  deleteAnnouncement: async (req: Request, res: Response): Promise<void> => {
    const { id } = req.params
    const announcement = await platformService.deleteAnnouncement(id)
    sendSuccess(res, { announcement })
  },

  getAnnouncementStats: async (req: Request, res: Response): Promise<void> => {
    const { id } = req.params
    const stats = await platformService.getAnnouncementStats(id)
    sendSuccess(res, { stats })
  },

  listPlatformUsers: async (_req: Request, res: Response): Promise<void> => {
    const users = await platformService.listPlatformUsers()
    sendSuccess(res, { users })
  },

  invitePlatformUser: async (req: Request, res: Response): Promise<void> => {
    const { email, name, role } = req.body as { email: string; name: string; role: 'super_admin' | 'platform_admin' | 'support_agent' | 'billing_admin' | 'developer' | 'read_only' }
    const tempPassword = Math.random().toString(36).slice(2, 14)
    const user = await platformService.invitePlatformUser({ email, name, role, password: tempPassword })
    sendSuccess(res, { user, tempPassword })
  },

  updatePlatformUser: async (req: Request, res: Response): Promise<void> => {
    const { id } = req.params
    const user = await platformService.updatePlatformUser(id, req.body as Record<string, unknown>)
    sendSuccess(res, { user })
  },

  deletePlatformUser: async (req: Request, res: Response): Promise<void> => {
    const { id } = req.params
    const user = await platformService.deletePlatformUser(id)
    sendSuccess(res, { user })
  },

  getPlatformMe: async (req: Request, res: Response): Promise<void> => {
    const userId = req.user?.sub
    if (!userId) {
      sendError(res, 401, 'UNAUTHORIZED', 'Platform admin user not identified')
      return
    }
    const user = await platformService.getPlatformMe(userId)
    sendSuccess(res, { user })
  },

  listAuditLogs: async (req: Request, res: Response): Promise<void> => {
    const { action, targetType, limit } = req.query as unknown as { action?: string; targetType?: string; limit?: number }
    const logs = await platformService.listAuditLogs({ action, targetType, limit })
    sendSuccess(res, { logs })
  },

  exportAuditLogs: async (req: Request, res: Response): Promise<void> => {
    const { action, targetType, limit } = req.query as unknown as { action?: string; targetType?: string; limit?: number }
    const exportFile = await platformService.exportAuditLogs({ action, targetType, limit })
    sendSuccess(res, exportFile)
  },

  extendTrial: async (req: Request, res: Response): Promise<void> => {
    const { tenantId } = req.params
    const { days, reason } = req.body as { days: number; reason: string }
    const tenant = await platformService.extendTrial(tenantId, days, reason)
    sendSuccess(res, { tenant })
  },

  overridePlan: async (req: Request, res: Response): Promise<void> => {
    const { tenantId } = req.params
    const { tier, reason } = req.body as { tier: string; reason: string }
    const tenant = await platformService.overridePlan(tenantId, tier, reason)
    sendSuccess(res, { tenant })
  },

  impersonate: async (req: Request, res: Response): Promise<void> => {
    const { tenantId } = req.params
    const adminId = req.user?.sub

    if (!adminId) {
      sendError(res, 401, 'UNAUTHORIZED', 'Admin user not identified')
      return
    }

    const result = await platformService.impersonate(tenantId, adminId)
    sendSuccess(res, result)
  },

  startImpersonation: async (req: Request, res: Response): Promise<void> => {
    const adminId = req.user?.sub
    if (!adminId) {
      sendError(res, 401, 'UNAUTHORIZED', 'Admin user not identified')
      return
    }

    const { tenantId, role, reason, reasonNotes } = req.body as {
      tenantId: string
      role: 'admin' | 'manager' | 'viewer' | 'read_only'
      reason: string
      reasonNotes?: string
    }

    const result = await platformService.startImpersonation(adminId, { tenantId, role, reason, reasonNotes })
    sendSuccess(res, result)
  },

  endImpersonation: async (req: Request, res: Response): Promise<void> => {
    const adminId = req.user?.sub
    if (!adminId) {
      sendError(res, 401, 'UNAUTHORIZED', 'Admin user not identified')
      return
    }
    const { sessionId } = req.params
    const session = await platformService.endImpersonation(sessionId, adminId)
    sendSuccess(res, { session })
  },

  listImpersonationSessions: async (req: Request, res: Response): Promise<void> => {
    const { limit } = req.query as unknown as { limit?: number }
    const sessions = await platformService.listActiveImpersonationSessions(limit)
    sendSuccess(res, { sessions })
  },

  listImpersonationHistory: async (req: Request, res: Response): Promise<void> => {
    const { limit } = req.query as unknown as { limit?: number }
    const sessions = await platformService.listImpersonationHistory(limit)
    sendSuccess(res, { sessions })
  },
}
