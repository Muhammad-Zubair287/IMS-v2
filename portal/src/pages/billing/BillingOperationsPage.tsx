import { EmptyState, ErrorState, LoadingState } from '@/components/common'
import {
  useBillingArr,
  useBillingChurn,
  useBillingCoupons,
  useBillingCredits,
  useBillingInvoices,
  useBillingMrr,
  useBillingSubscriptions,
} from '@/features/billing/hooks/useBilling'

export default function BillingOperationsPage() {
  const subscriptions = useBillingSubscriptions()
  const invoices = useBillingInvoices()
  const credits = useBillingCredits()
  const coupons = useBillingCoupons()
  const mrr = useBillingMrr()
  const arr = useBillingArr()
  const churn = useBillingChurn()

  const isLoading =
    subscriptions.isLoading ||
    invoices.isLoading ||
    credits.isLoading ||
    coupons.isLoading ||
    mrr.isLoading ||
    arr.isLoading ||
    churn.isLoading

  if (isLoading) return <LoadingState message="Loading billing overview..." />

  if (subscriptions.isError || invoices.isError || credits.isError || coupons.isError || mrr.isError || arr.isError || churn.isError) {
    return <ErrorState message="Failed to load billing data. Please try again." />
  }

  const subItems = subscriptions.data ?? []
  const invoiceItems = invoices.data ?? []
  const creditItems = credits.data ?? []
  const couponItems = coupons.data ?? []

  return (
    <div className="mx-auto max-w-screen-xl space-y-6">
      <div>
        <h1 className="text-xl font-bold text-gray-900">Billing Operations</h1>
        <p className="mt-1 text-sm text-gray-500">Subscriptions, invoices, credits, coupons, and revenue metrics.</p>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-card">
          <p className="text-sm text-gray-500">MRR</p>
          <p className="mt-1 text-2xl font-semibold text-gray-900 tabular-nums">{(mrr.data?.value ?? 0).toLocaleString()}</p>
        </div>
        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-card">
          <p className="text-sm text-gray-500">ARR</p>
          <p className="mt-1 text-2xl font-semibold text-gray-900 tabular-nums">{(arr.data?.value ?? 0).toLocaleString()}</p>
        </div>
        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-card">
          <p className="text-sm text-gray-500">Churn</p>
          <p className="mt-1 text-2xl font-semibold text-gray-900 tabular-nums">{(churn.data?.value ?? 0).toLocaleString()}</p>
        </div>
      </div>

      <section className="rounded-xl border border-gray-200 bg-white p-4 shadow-card">
        <h2 className="text-sm font-semibold text-gray-900">Subscriptions</h2>
        {subItems.length === 0 ? (
          <div className="mt-4">
            <EmptyState title="No subscriptions found" description="Subscriptions will appear here once available." />
          </div>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200 text-left text-gray-500">
                  <th className="py-2">Tenant</th>
                  <th className="py-2">Tier</th>
                  <th className="py-2">Status</th>
                  <th className="py-2 text-right">MRR</th>
                </tr>
              </thead>
              <tbody>
                {subItems.slice(0, 10).map((item) => (
                  <tr key={item.id} className="border-b border-gray-100">
                    <td className="py-2">{item.tenantName}</td>
                    <td className="py-2 capitalize">{item.tier}</td>
                    <td className="py-2">{item.status}</td>
                    <td className="py-2 text-right tabular-nums">{item.mrr.toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <section className="rounded-xl border border-gray-200 bg-white p-4 shadow-card">
          <h2 className="text-sm font-semibold text-gray-900">Invoices</h2>
          <p className="mt-1 text-sm text-gray-500 tabular-nums">{invoiceItems.length} items</p>
        </section>
        <section className="rounded-xl border border-gray-200 bg-white p-4 shadow-card">
          <h2 className="text-sm font-semibold text-gray-900">Credits</h2>
          <p className="mt-1 text-sm text-gray-500 tabular-nums">{creditItems.length} items</p>
        </section>
        <section className="rounded-xl border border-gray-200 bg-white p-4 shadow-card">
          <h2 className="text-sm font-semibold text-gray-900">Coupons</h2>
          <p className="mt-1 text-sm text-gray-500 tabular-nums">{couponItems.length} items</p>
        </section>
      </div>
    </div>
  )
}
