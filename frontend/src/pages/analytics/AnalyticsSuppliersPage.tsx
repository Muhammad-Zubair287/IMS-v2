import { FEATURES } from '@/constants/features'
import LockedFeatureCard from '@/components/common/LockedFeatureCard/LockedFeatureCard'
import { useFeature } from '@/hooks/useFeature'
import {
  usePoSpendTrendAnalytics,
  useStockTakeAccuracyAnalytics,
  useSupplierDeliveryAnalytics,
} from '@/features/analytics/hooks/useAnalytics'
import {
  AnalyticsListRows,
  AnalyticsMetricCard,
  AnalyticsSectionCard,
} from '@/features/analytics/components'

export default function AnalyticsSuppliersPage() {
  const canUse = useFeature(FEATURES.SUPPLIER_MANAGEMENT)
  const deliveryQuery = useSupplierDeliveryAnalytics({ granularity: 'week' }, canUse)
  const spendQuery = usePoSpendTrendAnalytics({ granularity: 'week' }, canUse)
  const accuracyQuery = useStockTakeAccuracyAnalytics(canUse)

  if (!canUse) {
    return (
      <LockedFeatureCard
        feature="Supplier Analytics"
        requiredTier="growth"
        description="Track supplier delivery performance and spend trends."
      />
    )
  }

  const isLoading = deliveryQuery.isLoading || spendQuery.isLoading || accuracyQuery.isLoading
  const isError = deliveryQuery.isError || spendQuery.isError || accuracyQuery.isError

  if (isLoading) {
    return <div className="px-8 py-6 max-w-7xl mx-auto h-72 rounded-card skeleton" />
  }

  if (isError) {
    return (
      <div className="px-8 py-6 max-w-7xl mx-auto">
        <div className="bg-white rounded-card shadow-level-1 p-6 text-center">
          <p className="text-heading-sm font-semibold text-gray-900">Unable to load supplier analytics</p>
          <button
            type="button"
            onClick={() => {
              void deliveryQuery.refetch()
              void spendQuery.refetch()
              void accuracyQuery.refetch()
            }}
            className="mt-4 h-9 px-4 rounded-btn bg-accent text-white text-label-md font-medium hover:bg-accent-hover"
          >
            Retry
          </button>
        </div>
      </div>
    )
  }

  const spendPoints = spendQuery.data?.points ?? []
  const totalSpendCents = spendPoints.reduce((acc, point) => acc + point.totalCents, 0)
  const totalSpend = (totalSpendCents / 100).toLocaleString(undefined, { maximumFractionDigits: 0 })

  return (
    <div className="px-8 py-6 max-w-7xl mx-auto space-y-6">
      <div>
        <h1 className="text-display-sm font-bold text-gray-900">Supplier Analytics</h1>
        <p className="text-body-md text-gray-500 mt-1">Delivery reliability and purchase spend analytics.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <AnalyticsMetricCard label="PO Spend (period)" value={`$${totalSpend}`} />
        <AnalyticsMetricCard
          label="Stock Take Accuracy"
          value={`${(accuracyQuery.data?.accuracyPct ?? 0).toFixed(1)}%`}
          tone={(accuracyQuery.data?.accuracyPct ?? 0) >= 95 ? 'success' : 'warning'}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <AnalyticsSectionCard title="Supplier Delivery" description="Received quantity by supplier.">
          <AnalyticsListRows
            rows={(deliveryQuery.data?.suppliers ?? []).map((item) => ({
              id: item.supplierId,
              label: item.supplierId,
              value: item.receivedQty.toLocaleString(),
            }))}
            emptyMessage="No supplier delivery data available."
          />
        </AnalyticsSectionCard>

        <AnalyticsSectionCard title="PO Spend Trend" description="Spend totals by reporting bucket.">
          <AnalyticsListRows
            rows={spendPoints.map((item) => ({
              id: item.label,
              label: item.label,
              value: `$${(item.totalCents / 100).toLocaleString(undefined, { maximumFractionDigits: 0 })}`,
            }))}
            emptyMessage="No spend trend data available."
          />
        </AnalyticsSectionCard>
      </div>
    </div>
  )
}
