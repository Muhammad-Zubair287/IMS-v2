export interface BillingSubscription {
  id: string
  tenantId: string
  tenantName: string
  tier: 'starter' | 'growth' | 'enterprise'
  status: string
  mrr: number
  currentPeriodEnd?: string
}

export interface BillingInvoice {
  id: string
  tenantId: string
  amountDue: number
  amountPaid: number
  status: string
  dueDate?: string
  createdAt?: string
}

export interface BillingCredit {
  id: string
  tenantId: string
  amount: number
  currency: string
  reason: string
  createdAt?: string
}

export interface BillingCoupon {
  code: string
  discountType: 'percent' | 'amount'
  percentOff?: number
  amountOff?: number
  duration: 'once' | 'repeating' | 'forever'
  active: boolean
}

export interface BillingMetric {
  value: number
  currency?: string
  period?: string
}
