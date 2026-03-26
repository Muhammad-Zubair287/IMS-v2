import mongoose from 'mongoose'
import { Tenant } from '@/models/Tenant'
import { User } from '@/models/User'
import { Product } from '@/models/Product'
import { Warehouse } from '@/models/Warehouse'
import { AuditLog } from '@/models/AuditLog'
import { Transaction } from '@/models/Transaction'
import { Supplier } from '@/models/Supplier'
import { Notification } from '@/models/Notification'
import { PlatformTenantNote } from '@/models/PlatformTenantNote'
import { BillingInvoice } from '@/models/BillingInvoice'
import { BillingCredit } from '@/models/BillingCredit'
import { BillingCoupon } from '@/models/BillingCoupon'
import { ImpersonationSession } from '@/models/ImpersonationSession'
import { FeatureFlag } from '@/models/FeatureFlag'
import { Announcement } from '@/models/Announcement'
import { PlatformAuditLog } from '@/models/PlatformAuditLog'
import { AdminUser } from '@/models/AdminUser'
import { TIER_LIMITS, ROLES } from '@/constants'
import { randomUUID } from 'crypto'
import type {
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
  CreateTenantInput,
  UpdateTenantInput,
  SubscriptionBreakdownEntry,
  RecentSignup,
  TenantUsage,
} from './platform.types'

// Monthly MRR contributions per tier (in cents)
const TIER_MRR: Record<string, number> = {
  starter: 2900,
  growth: 14900,
  enterprise: 49900,
}

export class PlatformRepository {
  async getTenantCounts(): Promise<{
    total: number
    active: number
    trial: number
    suspended: number
    newThisMonth: number
    byTier: Record<string, number>
  }> {
    const now = new Date()
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1)

    const [counts, tierCounts] = await Promise.all([
      Tenant.aggregate([
        {
          $group: {
            _id: '$status',
            count: { $sum: 1 },
          },
        },
      ]),
      Tenant.aggregate([
        {
          $group: {
            _id: '$tier',
            count: { $sum: 1 },
          },
        },
      ]),
    ])

    const statusMap: Record<string, number> = {}
    for (const c of counts) statusMap[c._id as string] = c.count as number

    const tierMap: Record<string, number> = {}
    for (const c of tierCounts) tierMap[c._id as string] = c.count as number

    const active = (statusMap['active'] ?? 0) + (statusMap['grace_period'] ?? 0)
    const newThisMonth = await Tenant.countDocuments({
      createdAt: { $gte: startOfMonth },
    })

    return {
      total: Object.values(statusMap).reduce((a, b) => a + b, 0),
      active,
      trial: statusMap['trial'] ?? 0,
      suspended: statusMap['suspended'] ?? 0,
      newThisMonth,
      byTier: tierMap,
    }
  }

  calculateMrr(byTier: Record<string, number>): number {
    return Object.entries(byTier).reduce((total, [tier, count]) => {
      return total + (TIER_MRR[tier] ?? 0) * count
    }, 0)
  }

  async getSubscriptionBreakdown(): Promise<SubscriptionBreakdownEntry[]> {
    const twelveMonthsAgo = new Date()
    twelveMonthsAgo.setMonth(twelveMonthsAgo.getMonth() - 11)
    twelveMonthsAgo.setDate(1)
    twelveMonthsAgo.setHours(0, 0, 0, 0)

    const raw = await Tenant.aggregate([
      { $match: { createdAt: { $lte: new Date() } } },
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' },
            tier: '$tier',
          },
          count: { $sum: 1 },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
    ])

    // Build 12-month rolling window
    const result: SubscriptionBreakdownEntry[] = []
    const now = new Date()

    for (let i = 11; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
      const year = d.getFullYear()
      const month = d.getMonth() + 1
      const label = d.toLocaleString('default', { month: 'short', year: '2-digit' })

      const starter = (raw.find(r => r._id.year === year && r._id.month === month && r._id.tier === 'starter')?.count as number) ?? 0
      const growth = (raw.find(r => r._id.year === year && r._id.month === month && r._id.tier === 'growth')?.count as number) ?? 0
      const enterprise = (raw.find(r => r._id.year === year && r._id.month === month && r._id.tier === 'enterprise')?.count as number) ?? 0
      const mrr = starter * TIER_MRR.starter + growth * TIER_MRR.growth + enterprise * TIER_MRR.enterprise

      result.push({ month: label, starter, growth, enterprise, mrr })
    }

    return result
  }

  async getRecentSignups(limit = 5): Promise<RecentSignup[]> {
    const tenants = await Tenant.find()
      .sort({ createdAt: -1 })
      .limit(limit)
      .select('_id name tier status createdAt')
      .lean()

    return tenants.map(t => ({
      id: (t._id as mongoose.Types.ObjectId).toString(),
      name: t.name as string,
      tier: t.tier as string,
      status: t.status as string,
      createdAt: (t.createdAt as Date).toISOString(),
    }))
  }

  async listTenants(query: TenantListQuery) {
    const filter: Record<string, unknown> = {}
    if (query.status) filter.status = query.status
    if (query.tier) filter.tier = query.tier
    if (query.search) {
      filter.$or = [
        { name: { $regex: query.search, $options: 'i' } },
        { ownerEmail: { $regex: query.search, $options: 'i' } },
        { slug: { $regex: query.search, $options: 'i' } },
      ]
    }

    const limit = Math.min(query.limit ?? 20, 100)
    let mongoQuery = Tenant.find(filter).sort({ createdAt: -1 }).limit(limit + 1)

    if (query.cursor) {
      try {
        const cursorDate = new Date(Buffer.from(query.cursor, 'base64').toString('utf8'))
        mongoQuery = Tenant.find({ ...filter, createdAt: { $lt: cursorDate } })
          .sort({ createdAt: -1 })
          .limit(limit + 1)
      } catch {
        // Invalid cursor — ignore
      }
    }

    const tenants = await mongoQuery.lean()
    const hasMore = tenants.length > limit
    const items = hasMore ? tenants.slice(0, limit) : tenants
    const nextCursor = hasMore
      ? Buffer.from((items[items.length - 1].createdAt as Date).toISOString()).toString('base64')
      : null

    const total = await Tenant.countDocuments(filter)
    return { tenants: items, nextCursor, total }
  }

  async getTenantById(tenantId: string) {
    return Tenant.findById(tenantId).lean()
  }

  async createTenant(input: CreateTenantInput) {
    const limits = {
      ...TIER_LIMITS[input.tier],
      ...(input.limits ?? {}),
    }

    const trialEndsAt = input.trialDays && input.trialDays > 0
      ? new Date(Date.now() + input.trialDays * 24 * 60 * 60 * 1000)
      : undefined

    const tenant = await Tenant.create({
      name: input.name,
      slug: input.slug,
      ownerEmail: input.ownerEmail,
      tier: input.tier,
      industry: input.industry,
      status: trialEndsAt ? 'trial' : 'active',
      trialEndsAt,
      limits,
      settings: {
        timezone: 'UTC',
        currency: 'USD',
        dateFormat: 'MM/DD/YYYY',
        locale: 'en-US',
        ...(input.settings ?? {}),
      },
    })

    await User.create({
      tenantId: String(tenant._id),
      email: input.ownerEmail,
      firstName: input.adminFirstName,
      lastName: input.adminLastName,
      role: ROLES.ADMIN,
      status: 'invited',
      inviteToken: randomUUID(),
      inviteExpiresAt: new Date(Date.now() + 72 * 60 * 60 * 1000),
      invitedBy: 'platform',
      mfaEnabled: false,
      warehouseIds: [],
    })

    return tenant.toObject()
  }

  async updateTenant(tenantId: string, input: UpdateTenantInput) {
    const update: Record<string, unknown> = {}
    if (input.name) update.name = input.name
    if (input.settings) update.settings = input.settings
    if (input.limits) update.limits = input.limits

    return Tenant.findByIdAndUpdate(
      tenantId,
      { $set: update },
      { new: true },
    ).lean()
  }

  async searchTenants(query: TenantSearchQuery) {
    const limit = Math.min(query.limit ?? 20, 100)
    return Tenant.find({
      $or: [
        { name: { $regex: query.q, $options: 'i' } },
        { ownerEmail: { $regex: query.q, $options: 'i' } },
        { slug: { $regex: query.q, $options: 'i' } },
      ],
    })
      .sort({ createdAt: -1 })
      .limit(limit)
      .select('_id name slug ownerEmail tier status healthScore churnRisk createdAt')
      .lean()
  }

  async listAtRiskTenants(query: AtRiskTenantQuery) {
    const minRisk = query.minRisk ?? 60
    const limit = Math.min(query.limit ?? 50, 100)
    return Tenant.find({ churnRisk: { $gte: minRisk } })
      .sort({ churnRisk: -1, healthScore: 1, createdAt: -1 })
      .limit(limit)
      .select('_id name slug ownerEmail tier status healthScore churnRisk churnRiskFactors createdAt')
      .lean()
  }

  async getTenantUsage(tenantId: string): Promise<TenantUsage> {
    const [users, warehouses, products, tenant] = await Promise.all([
      User.countDocuments({ tenantId }),
      Warehouse.countDocuments({ tenantId }),
      Product.countDocuments({ tenantId }),
      Tenant.findById(tenantId).select('limits').lean(),
    ])

    const limits = (tenant as { limits?: { maxUsers?: number; maxWarehouses?: number; maxSkus?: number } } | null)?.limits ?? {}

    return {
      users: { current: users, max: limits.maxUsers ?? 5 },
      warehouses: { current: warehouses, max: limits.maxWarehouses ?? 1 },
      products: { current: products, max: limits.maxSkus ?? 500 },
    }
  }

  async getTenantHealth(tenantId: string) {
    const tenant = await Tenant.findById(tenantId)
      .select('healthScore churnRisk churnRiskFactors status tier updatedAt')
      .lean()

    if (!tenant) return null

    const healthScore = (tenant.healthScore as number | undefined) ?? 100
    const churnRisk = (tenant.churnRisk as number | undefined) ?? 0
    const healthBand = healthScore >= 75 ? 'healthy' : healthScore >= 50 ? 'at_risk' : 'critical'

    return {
      healthScore,
      churnRisk,
      churnRiskFactors: (tenant.churnRiskFactors as string[] | undefined) ?? [],
      healthBand,
      status: tenant.status,
      tier: tenant.tier,
      updatedAt: tenant.updatedAt,
    }
  }

  async getTenantActivity(tenantId: string, query: TenantActivityQuery) {
    const limit = Math.min(query.limit ?? 20, 100)
    const entries = await AuditLog.find({ tenantId })
      .sort({ createdAt: -1 })
      .limit(limit)
      .select('createdAt action method statusCode userEmail entity entityId')
      .lean()

    return entries.map((entry) => ({
      timestamp: entry.createdAt,
      action: entry.action,
      method: entry.method,
      statusCode: entry.statusCode,
      actor: entry.userEmail ?? 'system',
      entity: entry.entity,
      entityId: entry.entityId,
    }))
  }

  async getTenantsExport(query: TenantExportQuery) {
    const filter: Record<string, unknown> = {}
    if (query.status) filter.status = query.status
    if (query.tier) filter.tier = query.tier
    if (query.search) {
      filter.$or = [
        { name: { $regex: query.search, $options: 'i' } },
        { ownerEmail: { $regex: query.search, $options: 'i' } },
        { slug: { $regex: query.search, $options: 'i' } },
      ]
    }

    return Tenant.find(filter)
      .sort({ createdAt: -1 })
      .select('name slug ownerEmail tier status healthScore churnRisk createdAt')
      .lean()
  }

  async updateTenantStatus(tenantId: string, status: string) {
    const update: Record<string, unknown> = { status }
    if (status === 'suspended') update.suspendedAt = new Date()
    if (status === 'terminated') update.terminatedAt = new Date()
    return Tenant.findByIdAndUpdate(tenantId, { $set: update }, { new: true }).lean()
  }

  async listTenantUsers(tenantId: string, query: TenantUsersQuery) {
    const limit = Math.min(query.limit ?? 50, 100)
    const filter: Record<string, unknown> = { tenantId, deletedAt: { $exists: false } }
    if (query.status) filter.status = query.status
    if (query.role) filter.role = query.role

    return User.find(filter)
      .sort({ createdAt: -1 })
      .limit(limit)
      .select('_id email firstName lastName role status lastLoginAt createdAt')
      .lean()
  }

  async suspendTenant(tenantId: string) {
    return Tenant.findByIdAndUpdate(
      tenantId,
      { $set: { status: 'suspended', suspendedAt: new Date() } },
      { new: true },
    ).lean()
  }

  async unsuspendTenant(tenantId: string) {
    return Tenant.findByIdAndUpdate(
      tenantId,
      { $set: { status: 'active' }, $unset: { suspendedAt: '' } },
      { new: true },
    ).lean()
  }

  async softDeleteTenant(tenantId: string) {
    return Tenant.findByIdAndUpdate(
      tenantId,
      {
        $set: {
          status: 'terminated',
          terminatedAt: new Date(),
          deletedAt: new Date(),
        },
      },
      { new: true },
    ).lean()
  }

  async resetDemoTenantData(tenantId: string) {
    const [products, transactions, suppliers, notifications, auditLogs, users] = await Promise.all([
      Product.deleteMany({ tenantId }),
      Transaction.deleteMany({ tenantId }),
      Supplier.deleteMany({ tenantId }),
      Notification.deleteMany({ tenantId }),
      AuditLog.deleteMany({ tenantId }),
      User.deleteMany({ tenantId, role: { $ne: 'admin' } }),
    ])

    return {
      productsDeleted: products.deletedCount ?? 0,
      transactionsDeleted: transactions.deletedCount ?? 0,
      suppliersDeleted: suppliers.deletedCount ?? 0,
      notificationsDeleted: notifications.deletedCount ?? 0,
      auditLogsDeleted: auditLogs.deletedCount ?? 0,
      usersDeleted: users.deletedCount ?? 0,
    }
  }

  async createTenantNote(tenantId: string, input: CreateTenantNoteInput) {
    return PlatformTenantNote.create({
      tenantId,
      note: input.note,
      createdByPlatformUserId: input.createdByPlatformUserId,
      createdByPlatformUserEmail: input.createdByPlatformUserEmail,
    })
  }

  async listTenantNotes(tenantId: string, limit = 50) {
    return PlatformTenantNote.find({ tenantId })
      .sort({ createdAt: -1 })
      .limit(Math.min(limit, 100))
      .lean()
  }

  async sendTenantMessage(tenantId: string, input: SendTenantMessageInput) {
    const recipients = await User.find({
      tenantId,
      role: { $in: ['admin', 'manager'] },
      deletedAt: { $exists: false },
    })
      .select('_id')
      .lean()

    if (recipients.length === 0) {
      return { recipients: 0 }
    }

    const docs = recipients.map((recipient) => ({
      tenantId,
      userId: String(recipient._id),
      type: 'ANNOUNCEMENT',
      severity: 'info',
      title: input.subject,
      message: input.message,
      metadata: {
        source: 'platform_message',
      },
    }))

    await Notification.insertMany(docs)
    return { recipients: recipients.length }
  }

  async extendTrial(tenantId: string, days: number) {
    const tenant = await Tenant.findById(tenantId).lean()
    if (!tenant) return null
    const base = (tenant as { trialEndsAt?: Date }).trialEndsAt ?? new Date()
    const newTrialEnd = new Date(base)
    newTrialEnd.setDate(newTrialEnd.getDate() + days)
    return Tenant.findByIdAndUpdate(
      tenantId,
      { $set: { trialEndsAt: newTrialEnd, status: 'trial' } },
      { new: true },
    ).lean()
  }

  async overridePlan(tenantId: string, tier: string) {
    const TIER_LIMITS: Record<string, { maxUsers: number; maxWarehouses: number; maxSkus: number; maxTransactionsPerMonth: number }> = {
      starter:    { maxUsers: 5,       maxWarehouses: 1,       maxSkus: 500,     maxTransactionsPerMonth: 10_000 },
      growth:     { maxUsers: 20,      maxWarehouses: 10,      maxSkus: 5_000,   maxTransactionsPerMonth: 100_000 },
      enterprise: { maxUsers: 999_999, maxWarehouses: 999_999, maxSkus: 999_999, maxTransactionsPerMonth: 999_999 },
    }
    return Tenant.findByIdAndUpdate(
      tenantId,
      { $set: { tier, limits: TIER_LIMITS[tier] } },
      { new: true },
    ).lean()
  }

  async checkDatabaseHealth(): Promise<{ status: 'healthy' | 'degraded' | 'down'; responseTimeMs: number }> {
    const start = Date.now()
    try {
      await mongoose.connection.db?.admin().ping()
      return { status: 'healthy', responseTimeMs: Date.now() - start }
    } catch {
      return { status: 'down', responseTimeMs: Date.now() - start }
    }
  }

  async listBillingSubscriptions(query: BillingSubscriptionsQuery) {
    const filter: Record<string, unknown> = {
      stripeSubscriptionId: { $exists: true, $ne: null },
      deletedAt: { $exists: false },
    }
    if (query.tier) filter.tier = query.tier
    if (query.status) filter.status = query.status

    const limit = Math.min(query.limit ?? 50, 100)
    return Tenant.find(filter)
      .sort({ createdAt: -1 })
      .limit(limit)
      .select('_id name slug ownerEmail tier status stripeCustomerId stripeSubscriptionId currentPeriodStart currentPeriodEnd cancelAtPeriodEnd')
      .lean()
  }

  async getBillingSubscription(id: string) {
    return Tenant.findOne({
      $or: [{ stripeSubscriptionId: id }, { _id: id }],
      deletedAt: { $exists: false },
    })
      .select('_id name slug ownerEmail tier status stripeCustomerId stripeSubscriptionId currentPeriodStart currentPeriodEnd cancelAtPeriodEnd trialEndsAt')
      .lean()
  }

  async changeSubscriptionPlan(subscriptionId: string, input: ChangeSubscriptionPlanInput) {
    const TIER_LIMITS: Record<string, { maxUsers: number; maxWarehouses: number; maxSkus: number; maxTransactionsPerMonth: number }> = {
      starter: { maxUsers: 5, maxWarehouses: 1, maxSkus: 500, maxTransactionsPerMonth: 10_000 },
      growth: { maxUsers: 20, maxWarehouses: 10, maxSkus: 5_000, maxTransactionsPerMonth: 100_000 },
      enterprise: { maxUsers: 999_999, maxWarehouses: 999_999, maxSkus: 999_999, maxTransactionsPerMonth: 999_999 },
    }

    return Tenant.findOneAndUpdate(
      {
        $or: [{ stripeSubscriptionId: subscriptionId }, { _id: subscriptionId }],
        deletedAt: { $exists: false },
      },
      {
        $set: {
          tier: input.tier,
          limits: TIER_LIMITS[input.tier],
        },
      },
      { new: true },
    )
      .select('_id name slug ownerEmail tier status stripeCustomerId stripeSubscriptionId currentPeriodStart currentPeriodEnd cancelAtPeriodEnd')
      .lean()
  }

  async cancelSubscription(subscriptionId: string) {
    return Tenant.findOneAndUpdate(
      {
        $or: [{ stripeSubscriptionId: subscriptionId }, { _id: subscriptionId }],
        deletedAt: { $exists: false },
      },
      {
        $set: {
          cancelAtPeriodEnd: true,
          status: 'pending_termination',
        },
      },
      { new: true },
    )
      .select('_id name slug ownerEmail tier status stripeSubscriptionId cancelAtPeriodEnd')
      .lean()
  }

  async pauseSubscription(subscriptionId: string) {
    return Tenant.findOneAndUpdate(
      {
        $or: [{ stripeSubscriptionId: subscriptionId }, { _id: subscriptionId }],
        deletedAt: { $exists: false },
      },
      {
        $set: {
          status: 'suspended',
          suspendedAt: new Date(),
        },
      },
      { new: true },
    )
      .select('_id name slug ownerEmail tier status stripeSubscriptionId suspendedAt')
      .lean()
  }

  async resumeSubscription(subscriptionId: string) {
    return Tenant.findOneAndUpdate(
      {
        $or: [{ stripeSubscriptionId: subscriptionId }, { _id: subscriptionId }],
        deletedAt: { $exists: false },
      },
      {
        $set: {
          status: 'active',
          cancelAtPeriodEnd: false,
        },
        $unset: { suspendedAt: '' },
      },
      { new: true },
    )
      .select('_id name slug ownerEmail tier status stripeSubscriptionId cancelAtPeriodEnd')
      .lean()
  }

  async getBillingMrr() {
    const counts = await this.getTenantCounts()
    return {
      total: this.calculateMrr(counts.byTier),
      byTier: counts.byTier,
    }
  }

  async getBillingArr() {
    const mrr = await this.getBillingMrr()
    return {
      total: mrr.total * 12,
      byTier: mrr.byTier,
    }
  }

  async getBillingChurn() {
    const counts = await this.getTenantCounts()
    const churnRate = counts.total > 0 ? Number(((counts.suspended / counts.total) * 100).toFixed(1)) : 0
    return {
      churnRate,
      suspended: counts.suspended,
      total: counts.total,
    }
  }

  async listBillingInvoices(query: BillingInvoicesQuery) {
    const filter: Record<string, unknown> = {}
    if (query.status) filter.status = query.status
    const limit = Math.min(query.limit ?? 50, 100)
    return BillingInvoice.find(filter)
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean()
  }

  async getBillingInvoice(id: string) {
    return BillingInvoice.findOne({
      $or: [{ stripeInvoiceId: id }, { _id: id }],
    }).lean()
  }

  async voidBillingInvoice(id: string) {
    return BillingInvoice.findOneAndUpdate(
      { $or: [{ stripeInvoiceId: id }, { _id: id }] },
      { $set: { status: 'void', voidedAt: new Date() } },
      { new: true },
    ).lean()
  }

  async resendBillingInvoice(id: string) {
    return BillingInvoice.findOne({
      $or: [{ stripeInvoiceId: id }, { _id: id }],
    }).lean()
  }

  async listBillingCredits() {
    return BillingCredit.find().sort({ createdAt: -1 }).lean()
  }

  async createBillingCredit(input: CreateBillingCreditInput) {
    return BillingCredit.create({
      tenantId: input.tenantId,
      amount: input.amount,
      currency: (input.currency ?? 'USD').toUpperCase(),
      reason: input.reason,
      createdByPlatformUserId: input.createdByPlatformUserId,
      createdByPlatformUserEmail: input.createdByPlatformUserEmail,
    })
  }

  async listBillingCoupons() {
    return BillingCoupon.find().sort({ createdAt: -1 }).lean()
  }

  async createBillingCoupon(input: CreateBillingCouponInput) {
    return BillingCoupon.create({
      code: input.code.toUpperCase(),
      discountType: input.discountType,
      amountOff: input.amountOff,
      percentOff: input.percentOff,
      duration: input.duration,
      durationInMonths: input.durationInMonths,
      maxRedemptions: input.maxRedemptions,
      redeemBy: input.redeemBy ? new Date(input.redeemBy) : undefined,
      isActive: true,
    })
  }

  async deactivateBillingCoupon(code: string) {
    return BillingCoupon.findOneAndUpdate(
      { code: code.toUpperCase() },
      { $set: { isActive: false } },
      { new: true },
    ).lean()
  }

  async upsertInvoiceFromStripe(payload: {
    stripeInvoiceId: string
    stripeSubscriptionId?: string
    tenantId: string
    amountDue: number
    amountPaid: number
    amountRemaining: number
    currency: string
    status: string
    dueDate?: Date
    paidAt?: Date
    invoiceUrl?: string
    hostedInvoiceUrl?: string
  }) {
    return BillingInvoice.findOneAndUpdate(
      { stripeInvoiceId: payload.stripeInvoiceId },
      { $set: payload },
      { upsert: true, new: true },
    ).lean()
  }

  async updateTenantStatusByStripeSubscriptionId(subscriptionId: string, status: string) {
    return Tenant.findOneAndUpdate(
      { stripeSubscriptionId: subscriptionId },
      { $set: { status } },
      { new: true },
    ).lean()
  }

  async createImpersonationSession(platformUserId: string, tokenHash: string, input: StartImpersonationInput, expiresAt: Date) {
    return ImpersonationSession.create({
      platformUserId,
      tenantId: input.tenantId,
      impersonationRole: input.role,
      reason: input.reason,
      reasonNotes: input.reasonNotes,
      tokenHash,
      expiresAt,
    })
  }

  async endImpersonationSession(sessionId: string, endedBy: string) {
    return ImpersonationSession.findByIdAndUpdate(
      sessionId,
      { $set: { endedAt: new Date(), endedBy } },
      { new: true },
    ).lean()
  }

  async listActiveImpersonationSessions(limit = 50) {
    return ImpersonationSession.find({ endedAt: { $exists: false }, expiresAt: { $gt: new Date() } })
      .sort({ createdAt: -1 })
      .limit(Math.min(limit, 100))
      .lean()
  }

  async listImpersonationHistory(limit = 100) {
    return ImpersonationSession.find()
      .sort({ createdAt: -1 })
      .limit(Math.min(limit, 200))
      .lean()
  }

  async listFeatureFlags(filter: { key?: string; isBeta?: boolean }) {
    const query: Record<string, unknown> = {}
    if (filter.key) query.key = filter.key
    if (filter.isBeta !== undefined) query.isBeta = filter.isBeta
    return FeatureFlag.find(query).sort({ key: 1 }).lean()
  }

  async getFeatureFlag(key: string) {
    return FeatureFlag.findOne({ key }).lean()
  }

  async updateFeatureFlag(key: string, updates: Record<string, unknown>) {
    return FeatureFlag.findOneAndUpdate({ key }, { $set: updates }, { new: true, upsert: false }).lean()
  }

  async upsertFeatureFlagOverride(key: string, tenantId: string, enabled: boolean, setBy: string) {
    const flag = await FeatureFlag.findOne({ key })
    if (!flag) return null

    const existingIndex = flag.overrides.findIndex((entry) => entry.tenantId === tenantId)
    const override = { tenantId, enabled, setAt: new Date(), setBy }
    if (existingIndex >= 0) {
      flag.overrides[existingIndex] = override
    } else {
      flag.overrides.push(override)
    }

    await flag.save()
    return flag.toObject()
  }

  async removeFeatureFlagOverride(key: string, tenantId: string) {
    return FeatureFlag.findOneAndUpdate(
      { key },
      { $pull: { overrides: { tenantId } } },
      { new: true },
    ).lean()
  }

  async listBetaFlags() {
    return FeatureFlag.find({ isBeta: true }).sort({ key: 1 }).lean()
  }

  async enrolTenantToBeta(tenantId: string, flagKey: string) {
    return FeatureFlag.findOneAndUpdate(
      { key: flagKey },
      { $addToSet: { betaEnrolments: tenantId } },
      { new: true },
    ).lean()
  }

  async removeTenantFromBeta(tenantId: string, flagKey: string) {
    return FeatureFlag.findOneAndUpdate(
      { key: flagKey },
      { $pull: { betaEnrolments: tenantId } },
      { new: true },
    ).lean()
  }

  async listAnnouncements(status?: string, limit = 50) {
    const filter: Record<string, unknown> = {}
    if (status) filter.status = status
    return Announcement.find(filter)
      .sort({ createdAt: -1 })
      .limit(Math.min(limit, 100))
      .lean()
  }

  async createAnnouncement(payload: Record<string, unknown>) {
    return Announcement.create(payload)
  }

  async updateAnnouncement(id: string, payload: Record<string, unknown>) {
    return Announcement.findByIdAndUpdate(id, { $set: payload }, { new: true }).lean()
  }

  async deleteAnnouncement(id: string) {
    return Announcement.findByIdAndUpdate(id, { $set: { status: 'cancelled' } }, { new: true }).lean()
  }

  async getAnnouncementStats(id: string) {
    return Announcement.findById(id).select('stats').lean()
  }

  async listPlatformUsers() {
    return AdminUser.find().sort({ createdAt: -1 }).select('_id email name role isActive mfaEnabled lastLoginAt createdAt').lean()
  }

  async createPlatformUser(payload: {
    email: string
    name: string
    role: string
    passwordHash: string
  }) {
    return AdminUser.create(payload)
  }

  async updatePlatformUser(id: string, updates: Record<string, unknown>) {
    return AdminUser.findByIdAndUpdate(id, { $set: updates }, { new: true }).select('_id email name role isActive mfaEnabled lastLoginAt createdAt').lean()
  }

  async deactivatePlatformUser(id: string) {
    return AdminUser.findByIdAndUpdate(id, { $set: { isActive: false } }, { new: true }).select('_id email name role isActive').lean()
  }

  async getPlatformUserById(id: string) {
    return AdminUser.findById(id).select('_id email name role isActive mfaEnabled lastLoginAt createdAt').lean()
  }

  async listPlatformAuditLogs(filter: { action?: string; targetType?: string; limit?: number }) {
    const query: Record<string, unknown> = {}
    if (filter.action) query.action = filter.action
    if (filter.targetType) query.targetType = filter.targetType

    return PlatformAuditLog.find(query)
      .sort({ createdAt: -1 })
      .limit(Math.min(filter.limit ?? 100, 200))
      .lean()
  }

  async listSystemErrors(limit = 50) {
    return AuditLog.find({ statusCode: { $gte: 500 } })
      .sort({ createdAt: -1 })
      .limit(Math.min(limit, 100))
      .lean()
  }

  async listSystemLogs(filter: { tenantId?: string; action?: string; limit?: number }) {
    const query: Record<string, unknown> = {}
    if (filter.tenantId) query.tenantId = filter.tenantId
    if (filter.action) query.action = { $regex: filter.action, $options: 'i' }
    return AuditLog.find(query)
      .sort({ createdAt: -1 })
      .limit(Math.min(filter.limit ?? 100, 200))
      .lean()
  }
}

export const platformRepository = new PlatformRepository()
