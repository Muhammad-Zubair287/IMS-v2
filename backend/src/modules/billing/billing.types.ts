export interface AccountDetail {
  tenantId: string
  plan: 'starter' | 'growth' | 'enterprise'
  status: 'trial' | 'active' | 'suspended' | 'past_due'
}

export interface BillingInvoiceSummary {
  id: string
  amountCents: number
  currency: string
  status: 'paid' | 'open' | 'void' | 'uncollectible'
  issuedAt: string
}

export interface AccountUsage {
  users: number
  warehouses: number
  skus: number
  transactionsThisMonth: number
}
