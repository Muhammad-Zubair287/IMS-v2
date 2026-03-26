import type { AccountDetail, BillingInvoiceSummary, AccountUsage } from './billing.types'
import type { UpgradePlanInput } from './billing.schema'

export const billingService = {
  async getAccountDetail(tenantId: string, plan: string): Promise<AccountDetail> {
    return {
      tenantId,
      plan: (plan as AccountDetail['plan']) || 'starter',
      status: 'active',
    }
  },

  async upgradePlan(_tenantId: string, targetPlan: UpgradePlanInput['targetPlan']): Promise<{ requestedPlan: string }> {
    return { requestedPlan: targetPlan }
  },

  async listInvoices(_tenantId: string): Promise<BillingInvoiceSummary[]> {
    return []
  },

  async getUsage(_tenantId: string): Promise<AccountUsage> {
    return {
      users: 0,
      warehouses: 0,
      skus: 0,
      transactionsThisMonth: 0,
    }
  },
}
