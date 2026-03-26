import api from '@/lib/axios'
import { PLATFORM_ENDPOINTS } from '@/constants/endpoints'
import type { ApiSuccess } from '@/types'
import type { BillingCredit, BillingCoupon, BillingInvoice, BillingMetric, BillingSubscription } from '../types'

function toMetric(payload: unknown, fallbackKey: 'total' | 'churnRate'): BillingMetric {
  if (payload && typeof payload === 'object') {
    const value = (payload as Record<string, unknown>)[fallbackKey]
    if (typeof value === 'number') {
      return { value }
    }
  }
  return { value: 0 }
}

export const billingApi = {
  listSubscriptions: async () => {
    const { data } = await api.get<ApiSuccess<{ subscriptions: BillingSubscription[] }>>(PLATFORM_ENDPOINTS.BILLING_SUBSCRIPTIONS)
    return data.data.subscriptions
  },

  listInvoices: async () => {
    const { data } = await api.get<ApiSuccess<{ invoices: BillingInvoice[] }>>(PLATFORM_ENDPOINTS.BILLING_INVOICES)
    return data.data.invoices
  },

  listCredits: async () => {
    const { data } = await api.get<ApiSuccess<{ credits: BillingCredit[] }>>(PLATFORM_ENDPOINTS.BILLING_CREDITS)
    return data.data.credits
  },

  listCoupons: async () => {
    const { data } = await api.get<ApiSuccess<{ coupons: BillingCoupon[] }>>(PLATFORM_ENDPOINTS.BILLING_COUPONS)
    return data.data.coupons
  },

  getMrr: async () => {
    const { data } = await api.get<ApiSuccess<{ mrr?: BillingMetric; total?: number }>>(PLATFORM_ENDPOINTS.BILLING_MRR)
    return data.data.mrr ?? toMetric(data.data, 'total')
  },

  getArr: async () => {
    const { data } = await api.get<ApiSuccess<{ arr?: BillingMetric; total?: number }>>(PLATFORM_ENDPOINTS.BILLING_ARR)
    return data.data.arr ?? toMetric(data.data, 'total')
  },

  getChurn: async () => {
    const { data } = await api.get<ApiSuccess<{ churn?: BillingMetric; churnRate?: number }>>(PLATFORM_ENDPOINTS.BILLING_CHURN)
    return data.data.churn ?? toMetric(data.data, 'churnRate')
  },
}
