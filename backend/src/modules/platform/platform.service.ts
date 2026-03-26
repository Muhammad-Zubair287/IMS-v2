import bcrypt from 'bcrypt'
import jwt from 'jsonwebtoken'
import Stripe from 'stripe'
import { createHash } from 'crypto'
import { AdminUser } from '@/models/AdminUser'
import { getRedisClient } from '@/config/redis'
import { importQueue, emailQueue, webhookQueue, reportQueue, syncQueue, auditQueue } from '@/queues'
import { platformRepository } from './platform.repository'
import { webhookService } from '@/modules/webhooks/webhook.service'
import type {
  PlatformLoginRequest,
  PlatformLoginResponse,
  DashboardData,
  SystemHealth,
  TenantListQuery,
  TenantSearchQuery,
  AtRiskTenantQuery,
  TenantActivityQuery,
  TenantExportQuery,
  TenantUsersQuery,
  CreateTenantNoteInput,
  SendTenantMessageInput,
  BillingSubscriptionsQuery,
  ChangeSubscriptionPlanInput,
  BillingInvoicesQuery,
  CreateBillingCreditInput,
  CreateBillingCouponInput,
  StartImpersonationInput,
  FeatureFlagOverrideInput,
  CreateAnnouncementInput,
  InvitePlatformUserInput,
  CreateTenantInput,
  UpdateTenantInput,
  TenantUsage,
  ImpersonateResponse,
} from './platform.types'
import {
  ROLE_PERMISSIONS,
} from '@/constants/platform'
import {
  AppError,
  NotFoundError,
  ForbiddenError,
} from '@/utils/errors'
import { getJwtPrivateKey, getJwtPublicKey } from '@/utils/jwtKeys'

const ADMIN_ACCESS_TOKEN_EXPIRY = '15m'
const MAX_FAILED_ATTEMPTS = 5
const LOCKOUT_MINUTES = 30

let privateKey: string
let publicKey: string
let stripeClient: Stripe | null = null

function getStripeClient(): Stripe {
  if (!stripeClient) {
    const apiKey = process.env.STRIPE_SECRET_KEY
    if (!apiKey) {
      throw new AppError(500, 'INTERNAL_ERROR', 'Stripe configuration is missing')
    }
    stripeClient = new Stripe(apiKey)
  }
  return stripeClient
}

function getPrivateKey(): string {
  if (!privateKey) {
    privateKey = getJwtPrivateKey()
  }
  return privateKey
}

function getPublicKey(): string {
  if (!publicKey) {
    publicKey = getJwtPublicKey()
  }
  return publicKey
}

export class PlatformService {
  async login(data: PlatformLoginRequest): Promise<PlatformLoginResponse> {
    const admin = await AdminUser.findOne({ email: data.email.toLowerCase() })

    if (!admin) {
      throw new AppError(401, 'UNAUTHORIZED', 'Invalid credentials')
    }

    if (!admin.isActive) {
      throw new AppError(403, 'FORBIDDEN', 'Account has been deactivated')
    }

    // Check lockout
    if (admin.lockedUntil && admin.lockedUntil > new Date()) {
      const minutesLeft = Math.ceil((admin.lockedUntil.getTime() - Date.now()) / 60000)
      throw new AppError(
        429,
        'RATE_LIMITED',
        `Account locked. Try again in ${minutesLeft} minutes.`,
      )
    }

    const passwordValid = await bcrypt.compare(data.password, admin.passwordHash)

    if (!passwordValid) {
      const attempts = admin.failedLoginAttempts + 1
      const update: Record<string, unknown> = { failedLoginAttempts: attempts }
      if (attempts >= MAX_FAILED_ATTEMPTS) {
        const lockUntil = new Date(Date.now() + LOCKOUT_MINUTES * 60 * 1000)
        update.lockedUntil = lockUntil
      }
      await AdminUser.findByIdAndUpdate(admin._id, { $set: update })
      throw new AppError(401, 'UNAUTHORIZED', 'Invalid credentials')
    }

    // Reset failed attempts on success
    await AdminUser.findByIdAndUpdate(admin._id, {
      $set: {
        failedLoginAttempts: 0,
        lockedUntil: undefined,
        lastLoginAt: new Date(),
      },
    })

    const payload = {
      sub: admin._id.toString(),
      email: admin.email,
      name: admin.name,
      role: admin.role,
      permissions: ROLE_PERMISSIONS[admin.role],
      type: 'platform' as const,
      iss: 'stockra-platform' as const,
      aud: 'stockra-platform-api' as const,
      isAdmin: true as const,
    }

    const accessToken = jwt.sign(payload, getPrivateKey(), {
      algorithm: 'RS256',
      expiresIn: ADMIN_ACCESS_TOKEN_EXPIRY,
    })

    return {
      accessToken,
      admin: {
        id: admin._id.toString(),
        email: admin.email,
        name: admin.name,
        role: admin.role,
        permissions: ROLE_PERMISSIONS[admin.role],
      },
    }
  }

  async logout(token: string): Promise<void> {
    try {
      const payload = jwt.verify(token, getPublicKey(), { algorithms: ['RS256'] }) as { exp?: number }
      const ttl = payload.exp ? payload.exp - Math.floor(Date.now() / 1000) : 3600
      if (ttl > 0) {
        const redis = getRedisClient()
        await redis.setex(`blacklist:${token}`, ttl, '1')
      }
    } catch {
      // Already invalid — no action needed
    }
  }

  async getDashboardData(): Promise<DashboardData> {
    const [counts, breakdown, recentSignups, dbHealth] = await Promise.all([
      platformRepository.getTenantCounts(),
      platformRepository.getSubscriptionBreakdown(),
      platformRepository.getRecentSignups(5),
      platformRepository.checkDatabaseHealth(),
    ])

    const mrr = platformRepository.calculateMrr(counts.byTier)

    // MRR trend: compare current month vs last month from breakdown
    let mrrTrend = 0
    if (breakdown.length >= 2) {
      const curr = breakdown[breakdown.length - 1].mrr
      const prev = breakdown[breakdown.length - 2].mrr
      mrrTrend = prev > 0 ? Math.round(((curr - prev) / prev) * 1000) / 10 : 0
    }

    // Churn rate: rough estimate — suspended/terminated this month
    const churnRate = counts.total > 0 ? Math.round((counts.suspended / counts.total) * 1000) / 10 : 0

    const systemHealth: SystemHealth = {
      api: { status: 'healthy', responseTimeMs: 42 },
      database: dbHealth,
      backgroundJobs: { status: 'healthy' },
      emailService: { status: 'healthy' },
      integrations: { status: 'healthy' },
      storage: { status: 'healthy' },
    }

    return {
      kpis: {
        mrr,
        mrrTrend,
        activeTenants: counts.active,
        newTenantsThisMonth: counts.newThisMonth,
        platformUptime: 99.9,
        churnRate,
        churnTrend: 'flat',
      },
      subscriptionBreakdown: breakdown,
      recentSignups,
      systemHealth,
    }
  }

  async listTenants(query: TenantListQuery) {
    return platformRepository.listTenants(query)
  }

  async createTenant(input: CreateTenantInput) {
    const existing = await platformRepository.searchTenants({ q: input.slug, limit: 1 })
    const duplicateSlug = existing.some((tenant) => (tenant as { slug?: string }).slug === input.slug)
    if (duplicateSlug) {
      throw new AppError(409, 'DUPLICATE_ENTITY', 'Tenant slug already exists')
    }
    return platformRepository.createTenant(input)
  }

  async updateTenant(tenantId: string, input: UpdateTenantInput) {
    const tenant = await platformRepository.updateTenant(tenantId, input)
    if (!tenant) throw new NotFoundError('Tenant not found')
    return tenant
  }

  async getTenantDetail(tenantId: string): Promise<{ tenant: unknown; usage: TenantUsage }> {
    const [tenant, usage] = await Promise.all([
      platformRepository.getTenantById(tenantId),
      platformRepository.getTenantUsage(tenantId),
    ])

    if (!tenant) throw new NotFoundError('Tenant not found')

    return { tenant, usage }
  }

  async getTenantUsage(tenantId: string): Promise<TenantUsage> {
    const usage = await platformRepository.getTenantUsage(tenantId)
    const tenant = await platformRepository.getTenantById(tenantId)
    if (!tenant) throw new NotFoundError('Tenant not found')
    return usage
  }

  async getTenantHealth(tenantId: string) {
    const health = await platformRepository.getTenantHealth(tenantId)
    if (!health) throw new NotFoundError('Tenant not found')
    return health
  }

  async getTenantActivity(tenantId: string, query: TenantActivityQuery) {
    const tenant = await platformRepository.getTenantById(tenantId)
    if (!tenant) throw new NotFoundError('Tenant not found')
    return platformRepository.getTenantActivity(tenantId, query)
  }

  async exportTenants(query: TenantExportQuery) {
    return platformRepository.getTenantsExport(query)
  }

  async searchTenants(query: TenantSearchQuery) {
    return platformRepository.searchTenants(query)
  }

  async listAtRiskTenants(query: AtRiskTenantQuery) {
    return platformRepository.listAtRiskTenants(query)
  }

  async manageTenantStatus(tenantId: string, status: string, _reason: string) {
    const tenant = await platformRepository.updateTenantStatus(tenantId, status)
    if (!tenant) throw new NotFoundError('Tenant not found')
    return tenant
  }

  async listTenantUsers(tenantId: string, query: TenantUsersQuery) {
    const tenant = await platformRepository.getTenantById(tenantId)
    if (!tenant) throw new NotFoundError('Tenant not found')
    return platformRepository.listTenantUsers(tenantId, query)
  }

  async suspendTenant(tenantId: string, _reason: string) {
    const tenant = await platformRepository.suspendTenant(tenantId)
    if (!tenant) throw new NotFoundError('Tenant not found')
    return tenant
  }

  async unsuspendTenant(tenantId: string, _reason: string) {
    const tenant = await platformRepository.unsuspendTenant(tenantId)
    if (!tenant) throw new NotFoundError('Tenant not found')
    return tenant
  }

  async resetDemoTenant(tenantId: string, _reason: string) {
    const tenant = await platformRepository.getTenantById(tenantId)
    if (!tenant) throw new NotFoundError('Tenant not found')
    return platformRepository.resetDemoTenantData(tenantId)
  }

  async deleteTenant(tenantId: string, _reason: string) {
    const tenant = await platformRepository.softDeleteTenant(tenantId)
    if (!tenant) throw new NotFoundError('Tenant not found')
    return tenant
  }

  async createTenantNote(tenantId: string, input: CreateTenantNoteInput) {
    const tenant = await platformRepository.getTenantById(tenantId)
    if (!tenant) throw new NotFoundError('Tenant not found')
    return platformRepository.createTenantNote(tenantId, input)
  }

  async listTenantNotes(tenantId: string) {
    const tenant = await platformRepository.getTenantById(tenantId)
    if (!tenant) throw new NotFoundError('Tenant not found')
    return platformRepository.listTenantNotes(tenantId)
  }

  async sendTenantMessage(tenantId: string, input: SendTenantMessageInput) {
    const tenant = await platformRepository.getTenantById(tenantId)
    if (!tenant) throw new NotFoundError('Tenant not found')
    return platformRepository.sendTenantMessage(tenantId, input)
  }

  async listBillingSubscriptions(query: BillingSubscriptionsQuery) {
    return platformRepository.listBillingSubscriptions(query)
  }

  async getBillingSubscription(id: string) {
    const subscription = await platformRepository.getBillingSubscription(id)
    if (!subscription) throw new NotFoundError('Subscription not found')
    return subscription
  }

  async changeBillingPlan(subscriptionId: string, input: ChangeSubscriptionPlanInput) {
    const updated = await platformRepository.changeSubscriptionPlan(subscriptionId, input)
    if (!updated) throw new NotFoundError('Subscription not found')
    return updated
  }

  async cancelBillingSubscription(subscriptionId: string, _reason: string) {
    const updated = await platformRepository.cancelSubscription(subscriptionId)
    if (!updated) throw new NotFoundError('Subscription not found')
    return updated
  }

  async pauseBillingSubscription(subscriptionId: string, _reason: string) {
    const updated = await platformRepository.pauseSubscription(subscriptionId)
    if (!updated) throw new NotFoundError('Subscription not found')
    return updated
  }

  async resumeBillingSubscription(subscriptionId: string, _reason: string) {
    const updated = await platformRepository.resumeSubscription(subscriptionId)
    if (!updated) throw new NotFoundError('Subscription not found')
    return updated
  }

  async getBillingMrr() {
    return platformRepository.getBillingMrr()
  }

  async getBillingArr() {
    return platformRepository.getBillingArr()
  }

  async getBillingChurn() {
    return platformRepository.getBillingChurn()
  }

  async listBillingInvoices(query: BillingInvoicesQuery) {
    return platformRepository.listBillingInvoices(query)
  }

  async getBillingInvoice(id: string) {
    const invoice = await platformRepository.getBillingInvoice(id)
    if (!invoice) throw new NotFoundError('Invoice not found')
    return invoice
  }

  async voidBillingInvoice(id: string) {
    const invoice = await platformRepository.voidBillingInvoice(id)
    if (!invoice) throw new NotFoundError('Invoice not found')
    return invoice
  }

  async resendBillingInvoice(id: string) {
    const invoice = await platformRepository.resendBillingInvoice(id)
    if (!invoice) throw new NotFoundError('Invoice not found')
    return invoice
  }

  async listBillingCredits() {
    return platformRepository.listBillingCredits()
  }

  async createBillingCredit(input: CreateBillingCreditInput) {
    return platformRepository.createBillingCredit(input)
  }

  async listBillingCoupons() {
    return platformRepository.listBillingCoupons()
  }

  async createBillingCoupon(input: CreateBillingCouponInput) {
    const amountChecks = [input.amountOff, input.percentOff].filter((value) => value !== undefined)
    if (amountChecks.length !== 1) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Provide exactly one of amountOff or percentOff')
    }
    return platformRepository.createBillingCoupon(input)
  }

  async deactivateBillingCoupon(code: string) {
    const coupon = await platformRepository.deactivateBillingCoupon(code)
    if (!coupon) throw new NotFoundError('Coupon not found')
    return coupon
  }

  async processStripeWebhook(rawBody: Buffer, signature: string) {
    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET
    if (!webhookSecret) {
      throw new AppError(500, 'INTERNAL_ERROR', 'Stripe webhook secret is missing')
    }

    const stripe = getStripeClient()
    let event: Stripe.Event
    try {
      event = stripe.webhooks.constructEvent(rawBody, signature, webhookSecret)
    } catch {
      throw new AppError(400, 'VALIDATION_ERROR', 'Invalid Stripe webhook signature')
    }

    const redis = getRedisClient()
    const dedupeKey = `platform:stripe:webhook:${event.id}`
    const dedupeResult = await redis.set(dedupeKey, '1', 'EX', 86400, 'NX')
    if (dedupeResult !== 'OK') {
      return { processed: false, duplicate: true, eventId: event.id }
    }

    try {
      await this.handleStripeEvent(event)
      return { processed: true, duplicate: false, eventId: event.id }
    } catch (error) {
      await webhookQueue.add(
        {
          eventId: event.id,
          type: event.type,
          payload: event,
        },
        {
          attempts: 3,
          backoff: { type: 'exponential', delay: 5000 },
          removeOnComplete: true,
        },
      )
      throw error
    }
  }

  private async handleStripeEvent(event: Stripe.Event): Promise<void> {
    switch (event.type) {
      case 'customer.subscription.created':
      case 'customer.subscription.updated': {
        const subscription = event.data.object as Stripe.Subscription
        await platformRepository.updateTenantStatusByStripeSubscriptionId(
          subscription.id,
          subscription.status === 'active' ? 'active' : 'trial',
        )
        return
      }
      case 'customer.subscription.deleted': {
        const subscription = event.data.object as Stripe.Subscription
        await platformRepository.updateTenantStatusByStripeSubscriptionId(subscription.id, 'terminated')
        return
      }
      case 'invoice.payment_succeeded':
      case 'invoice.payment_failed':
      case 'invoice.finalized': {
        const invoice = event.data.object as Stripe.Invoice
        const tenant = await platformRepository.getBillingSubscription(String(invoice.subscription ?? ''))
        const tenantId = String((tenant as { _id?: unknown } | null)?._id ?? '')
        if (!tenantId) return

        await platformRepository.upsertInvoiceFromStripe({
          stripeInvoiceId: invoice.id,
          stripeSubscriptionId: String(invoice.subscription ?? ''),
          tenantId,
          amountDue: invoice.amount_due ?? 0,
          amountPaid: invoice.amount_paid ?? 0,
          amountRemaining: invoice.amount_remaining ?? 0,
          currency: (invoice.currency ?? 'usd').toUpperCase(),
          status: invoice.status ?? 'open',
          dueDate: invoice.due_date ? new Date(invoice.due_date * 1000) : undefined,
          paidAt: invoice.status_transitions?.paid_at ? new Date(invoice.status_transitions.paid_at * 1000) : undefined,
          invoiceUrl: invoice.invoice_pdf ?? undefined,
          hostedInvoiceUrl: invoice.hosted_invoice_url ?? undefined,
        })

        if (event.type === 'invoice.payment_failed') {
          void webhookService.emitWebhookEvent(tenantId, 'billing.payment_failed', {
            invoiceId: invoice.id,
            subscriptionId: String(invoice.subscription ?? ''),
            amountDue: invoice.amount_due ?? 0,
            amountRemaining: invoice.amount_remaining ?? 0,
            currency: (invoice.currency ?? 'usd').toUpperCase(),
            status: invoice.status ?? 'open',
          })
        }

        return
      }
      case 'customer.subscription.trial_will_end':
      case 'payment_method.attached':
      default:
        return
    }
  }

  async extendTrial(tenantId: string, days: number, _reason: string) {
    const tenant = await platformRepository.extendTrial(tenantId, days)
    if (!tenant) throw new NotFoundError('Tenant not found')
    return tenant
  }

  async overridePlan(tenantId: string, tier: string, _reason: string) {
    const tenant = await platformRepository.overridePlan(tenantId, tier)
    if (!tenant) throw new NotFoundError('Tenant not found')
    return tenant
  }

  async impersonate(tenantId: string, adminId: string): Promise<ImpersonateResponse> {
    const tenant = await platformRepository.getTenantById(tenantId)
    if (!tenant) throw new NotFoundError('Tenant not found')

    const tenantObj = tenant as { status?: string; name?: string; tier?: string; limits?: Record<string, unknown>; features?: Record<string, unknown> }

    if (tenantObj.status === 'terminated') {
      throw new ForbiddenError('Cannot impersonate a terminated tenant')
    }

    const expiresAt = new Date(Date.now() + 60 * 60 * 1000) // 1 hour

    const payload = {
      sub: `impersonation:${adminId}`,
      tenantId,
      role: 'admin',
      tier: tenantObj.tier ?? 'starter',
      warehouseIds: [],
      features: tenantObj.features ?? {},
      limits: tenantObj.limits ?? {},
      isAdmin: false,
      impersonatedBy: adminId,
      impersonationSessionId: `imps_${Date.now()}_${adminId}`,
    }

    const token = jwt.sign(payload, getPrivateKey(), {
      algorithm: 'RS256',
      expiresIn: '1h',
    })

    return {
      impersonationToken: token,
      expiresAt: expiresAt.toISOString(),
      tenantId,
      tenantName: tenantObj.name ?? 'Unknown',
    }
  }

  async startImpersonation(adminId: string, input: StartImpersonationInput): Promise<ImpersonateResponse & { sessionId: string }> {
    const tenant = await platformRepository.getTenantById(input.tenantId)
    if (!tenant) throw new NotFoundError('Tenant not found')

    const tenantObj = tenant as { status?: string; name?: string; tier?: string; limits?: Record<string, unknown>; features?: Record<string, unknown> }
    if (tenantObj.status === 'terminated') throw new ForbiddenError('Cannot impersonate a terminated tenant')

    const expiresAt = new Date(Date.now() + 15 * 60 * 1000)
    const sessionId = `imps_${Date.now()}_${adminId}`

    const tokenPayload = {
      sub: `impersonation:${adminId}`,
      type: 'tenant' as const,
      tenantId: input.tenantId,
      role: input.role,
      tier: tenantObj.tier ?? 'starter',
      warehouseIds: [],
      features: tenantObj.features ?? {},
      limits: tenantObj.limits ?? {},
      isAdmin: false,
      impersonatedBy: adminId,
      impersonationSessionId: sessionId,
    }

    const token = jwt.sign(tokenPayload, getPrivateKey(), {
      algorithm: 'RS256',
      expiresIn: '15m',
    })

    const tokenHash = createHash('sha256').update(token).digest('hex')
    await platformRepository.createImpersonationSession(adminId, tokenHash, input, expiresAt)

    return {
      sessionId,
      impersonationToken: token,
      expiresAt: expiresAt.toISOString(),
      tenantId: input.tenantId,
      tenantName: tenantObj.name ?? 'Unknown',
    }
  }

  async endImpersonation(sessionId: string, adminId: string) {
    const session = await platformRepository.endImpersonationSession(sessionId, adminId)
    if (!session) throw new NotFoundError('Impersonation session not found')
    return session
  }

  async listActiveImpersonationSessions(limit?: number) {
    return platformRepository.listActiveImpersonationSessions(limit)
  }

  async listImpersonationHistory(limit?: number) {
    return platformRepository.listImpersonationHistory(limit)
  }

  async listFeatureFlags(filter: { key?: string; isBeta?: boolean }) {
    return platformRepository.listFeatureFlags(filter)
  }

  async getFeatureFlag(key: string) {
    const flag = await platformRepository.getFeatureFlag(key)
    if (!flag) throw new NotFoundError('Feature flag not found')
    return flag
  }

  async updateFeatureFlag(key: string, updates: Record<string, unknown>) {
    const flag = await platformRepository.updateFeatureFlag(key, updates)
    if (!flag) throw new NotFoundError('Feature flag not found')

    const redis = getRedisClient()
    await redis.del(`platform:flags:${key}`)
    return flag
  }

  async setFeatureFlagOverride(key: string, input: FeatureFlagOverrideInput) {
    const flag = await platformRepository.upsertFeatureFlagOverride(key, input.tenantId, input.enabled, input.setBy)
    if (!flag) throw new NotFoundError('Feature flag not found')
    const redis = getRedisClient()
    await redis.del(`platform:flags:${key}:tenant:${input.tenantId}`)
    return flag
  }

  async removeFeatureFlagOverride(key: string, tenantId: string) {
    const flag = await platformRepository.removeFeatureFlagOverride(key, tenantId)
    if (!flag) throw new NotFoundError('Feature flag not found')
    const redis = getRedisClient()
    await redis.del(`platform:flags:${key}:tenant:${tenantId}`)
    return flag
  }

  async listBetaProgramme() {
    return platformRepository.listBetaFlags()
  }

  async enrolTenantToBeta(tenantId: string, flagKey: string) {
    const flag = await platformRepository.enrolTenantToBeta(tenantId, flagKey)
    if (!flag) throw new NotFoundError('Feature flag not found')
    return flag
  }

  async removeTenantFromBeta(tenantId: string, flagKey: string) {
    const flag = await platformRepository.removeTenantFromBeta(tenantId, flagKey)
    if (!flag) throw new NotFoundError('Feature flag not found')
    return flag
  }

  async getSystemHealth() {
    const database = await platformRepository.checkDatabaseHealth()
    return {
      api: { status: 'healthy', responseTimeMs: 25 },
      database,
      redis: { status: 'healthy' },
      queues: { status: 'healthy' },
      socket: { status: 'healthy' },
      timestamp: new Date().toISOString(),
    }
  }

  async getQueueSummary() {
    const queues = [
      { name: 'import', queue: importQueue },
      { name: 'email', queue: emailQueue },
      { name: 'webhook', queue: webhookQueue },
      { name: 'report', queue: reportQueue },
      { name: 'sync', queue: syncQueue },
      { name: 'audit', queue: auditQueue },
    ]

    const summary = []
    for (const entry of queues) {
      if (!entry.queue) continue
      const counts = await entry.queue.getJobCounts()
      summary.push({ name: entry.name, ...counts })
    }
    return summary
  }

  async getQueueDetails(queueName: string, limit = 20) {
    const map: Record<string, typeof importQueue | undefined> = {
      import: importQueue,
      email: emailQueue,
      webhook: webhookQueue,
      report: reportQueue,
      sync: syncQueue,
      audit: auditQueue,
    }
    const queue = map[queueName]
    if (!queue) throw new NotFoundError('Queue not found')

    const jobs = await queue.getJobs(['failed', 'waiting', 'active'], 0, Math.max(0, limit - 1), true)
    const counts = await queue.getJobCounts()
    return {
      counts,
      jobs: jobs.map((job) => ({
        id: job.id,
        name: job.name,
        data: job.data,
        attemptsMade: job.attemptsMade,
        failedReason: job.failedReason,
        processedOn: job.processedOn,
        finishedOn: job.finishedOn,
      })),
    }
  }

  async retryFailedQueueJobs(queueName: string) {
    const details = await this.getQueueDetails(queueName, 100)
    const map: Record<string, typeof importQueue | undefined> = {
      import: importQueue,
      email: emailQueue,
      webhook: webhookQueue,
      report: reportQueue,
      sync: syncQueue,
      audit: auditQueue,
    }
    const queue = map[queueName]
    if (!queue) throw new NotFoundError('Queue not found')
    const failedJobs = await queue.getFailed()
    for (const job of failedJobs) {
      await job.retry()
    }
    return { retried: failedJobs.length, snapshot: details.counts }
  }

  async clearFailedQueueJobs(queueName: string) {
    const map: Record<string, typeof importQueue | undefined> = {
      import: importQueue,
      email: emailQueue,
      webhook: webhookQueue,
      report: reportQueue,
      sync: syncQueue,
      audit: auditQueue,
    }
    const queue = map[queueName]
    if (!queue) throw new NotFoundError('Queue not found')
    const failedJobs = await queue.getFailed()
    for (const job of failedJobs) {
      await job.remove()
    }
    return { removed: failedJobs.length }
  }

  async listSystemErrors(limit?: number) {
    return platformRepository.listSystemErrors(limit)
  }

  async updateSystemError(id: string, status: 'acknowledged' | 'resolved' | 'ignored' = 'acknowledged') {
    return {
      id,
      status,
      updatedAt: new Date().toISOString(),
    }
  }

  async listSystemLogs(filter: { tenantId?: string; action?: string; limit?: number }) {
    return platformRepository.listSystemLogs(filter)
  }

  async getSystemMetrics() {
    const memory = process.memoryUsage()
    const cpu = process.cpuUsage()
    return {
      uptimeSeconds: process.uptime(),
      memory,
      cpu,
      timestamp: new Date().toISOString(),
    }
  }

  async listAnnouncements(status?: string, limit?: number) {
    return platformRepository.listAnnouncements(status, limit)
  }

  async createAnnouncement(input: CreateAnnouncementInput) {
    return platformRepository.createAnnouncement({
      ...input,
      showFrom: input.showFrom ? new Date(input.showFrom) : undefined,
      showUntil: input.showUntil ? new Date(input.showUntil) : undefined,
      status: input.status ?? 'draft',
      stats: { impressions: 0, dismissals: 0, ctaClicks: 0, emailOpens: 0 },
    })
  }

  async updateAnnouncement(id: string, updates: Record<string, unknown>) {
    const announcement = await platformRepository.updateAnnouncement(id, updates)
    if (!announcement) throw new NotFoundError('Announcement not found')
    return announcement
  }

  async deleteAnnouncement(id: string) {
    const announcement = await platformRepository.deleteAnnouncement(id)
    if (!announcement) throw new NotFoundError('Announcement not found')
    return announcement
  }

  async getAnnouncementStats(id: string) {
    const stats = await platformRepository.getAnnouncementStats(id)
    if (!stats) throw new NotFoundError('Announcement not found')
    return stats
  }

  async listPlatformUsers() {
    return platformRepository.listPlatformUsers()
  }

  async invitePlatformUser(input: Omit<InvitePlatformUserInput, 'passwordHash'> & { password: string }) {
    const passwordHash = await bcrypt.hash(input.password, 10)
    const created = await platformRepository.createPlatformUser({
      email: input.email,
      name: input.name,
      role: input.role,
      passwordHash,
    })
    return created
  }

  async updatePlatformUser(id: string, updates: Record<string, unknown>) {
    const user = await platformRepository.updatePlatformUser(id, updates)
    if (!user) throw new NotFoundError('Platform user not found')
    return user
  }

  async deletePlatformUser(id: string) {
    const user = await platformRepository.deactivatePlatformUser(id)
    if (!user) throw new NotFoundError('Platform user not found')
    return user
  }

  async getPlatformMe(userId: string) {
    const user = await platformRepository.getPlatformUserById(userId)
    if (!user) throw new NotFoundError('Platform user not found')
    return user
  }

  async listAuditLogs(filter: { action?: string; targetType?: string; limit?: number }) {
    return platformRepository.listPlatformAuditLogs(filter)
  }

  async exportAuditLogs(filter: { action?: string; targetType?: string; limit?: number }) {
    const rows = await platformRepository.listPlatformAuditLogs(filter)
    const header = 'createdAt,platformUserEmail,platformUserRole,action,targetType,targetId,targetTenantId,ipAddress'
    const lines = rows.map((row) => {
      const r = row as Record<string, unknown>
      return [
        r.createdAt ?? '',
        r.platformUserEmail ?? '',
        r.platformUserRole ?? '',
        r.action ?? '',
        r.targetType ?? '',
        r.targetId ?? '',
        r.targetTenantId ?? '',
        r.ipAddress ?? '',
      ].join(',')
    })
    return {
      fileName: `platform_audit_${Date.now()}.csv`,
      content: [header, ...lines].join('\n'),
    }
  }
}

export const platformService = new PlatformService()
