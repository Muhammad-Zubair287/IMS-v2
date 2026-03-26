import { useQuery } from '@tanstack/react-query'
import { billingApi } from '../api/billingApi'

export function useBillingSubscriptions() {
  return useQuery({
    queryKey: ['platform', 'billing', 'subscriptions'],
    queryFn: billingApi.listSubscriptions,
  })
}

export function useBillingInvoices() {
  return useQuery({
    queryKey: ['platform', 'billing', 'invoices'],
    queryFn: billingApi.listInvoices,
  })
}

export function useBillingCredits() {
  return useQuery({
    queryKey: ['platform', 'billing', 'credits'],
    queryFn: billingApi.listCredits,
  })
}

export function useBillingCoupons() {
  return useQuery({
    queryKey: ['platform', 'billing', 'coupons'],
    queryFn: billingApi.listCoupons,
  })
}

export function useBillingMrr() {
  return useQuery({
    queryKey: ['platform', 'billing', 'mrr'],
    queryFn: billingApi.getMrr,
  })
}

export function useBillingArr() {
  return useQuery({
    queryKey: ['platform', 'billing', 'arr'],
    queryFn: billingApi.getArr,
  })
}

export function useBillingChurn() {
  return useQuery({
    queryKey: ['platform', 'billing', 'churn'],
    queryFn: billingApi.getChurn,
  })
}
