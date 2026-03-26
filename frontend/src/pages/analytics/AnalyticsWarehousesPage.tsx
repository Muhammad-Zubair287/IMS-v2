import { FEATURES } from '@/constants/features'
import LockedFeatureCard from '@/components/common/LockedFeatureCard/LockedFeatureCard'
import { useFeature } from '@/hooks/useFeature'
import {
  useTransferVolumeAnalytics,
  useWarehouseActivityAnalytics,
  useWarehouseUtilisationAnalytics,
} from '@/features/analytics/hooks/useAnalytics'
import {
  AnalyticsListRows,
  AnalyticsMetricCard,
  AnalyticsSectionCard,
} from '@/features/analytics/components'

export default function AnalyticsWarehousesPage() {
  const canUse = useFeature(FEATURES.MULTI_WAREHOUSE)
  const utilisationQuery = useWarehouseUtilisationAnalytics({ granularity: 'week' }, canUse)
  const activityQuery = useWarehouseActivityAnalytics({ granularity: 'week' }, canUse)
  const transferQuery = useTransferVolumeAnalytics({ granularity: 'week' }, canUse)

  if (!canUse) {
    return (
      <LockedFeatureCard
        feature="Warehouse Analytics"
        requiredTier="growth"
        description="Analyze utilization and movement across multiple warehouses."
      />
    )
  }

  const isLoading = utilisationQuery.isLoading || activityQuery.isLoading || transferQuery.isLoading
  const isError = utilisationQuery.isError || activityQuery.isError || transferQuery.isError

  if (isLoading) {
    return <div className="px-8 py-6 max-w-7xl mx-auto h-72 rounded-card skeleton" />
  }

  if (isError) {
    return (
      <div className="px-8 py-6 max-w-7xl mx-auto">
        <div className="bg-white rounded-card shadow-level-1 p-6 text-center">
          <p className="text-heading-sm font-semibold text-gray-900">Unable to load warehouse analytics</p>
          <button
            type="button"
            onClick={() => {
              void utilisationQuery.refetch()
              void activityQuery.refetch()
              void transferQuery.refetch()
            }}
            className="mt-4 h-9 px-4 rounded-btn bg-accent text-white text-label-md font-medium hover:bg-accent-hover"
          >
            Retry
          </button>
        </div>
      </div>
    )
  }

  const transfer = transferQuery.data

  return (
    <div className="px-8 py-6 max-w-7xl mx-auto space-y-6">
      <div>
        <h1 className="text-display-sm font-bold text-gray-900">Warehouse Analytics</h1>
        <p className="text-body-md text-gray-500 mt-1">Utilization and transfer analytics by warehouse.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <AnalyticsMetricCard
          label="Transfer Count"
          value={(transfer?.totalTransfers ?? 0).toLocaleString()}
          sublabel="Across selected period"
        />
        <AnalyticsMetricCard
          label="Transfer Quantity"
          value={(transfer?.totalQuantity ?? 0).toLocaleString()}
          sublabel="Total moved units"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <AnalyticsSectionCard title="Warehouse Utilisation" description="Current quantity and utilization percentage.">
          <AnalyticsListRows
            rows={(utilisationQuery.data?.warehouses ?? []).map((item) => ({
              id: item.warehouseId,
              label: item.warehouseId,
              value: `${item.utilizationPct}% (${item.currentQty.toLocaleString()})`,
            }))}
            emptyMessage="No utilization data available."
          />
        </AnalyticsSectionCard>

        <AnalyticsSectionCard title="Warehouse Activity" description="Transaction volume by warehouse.">
          <AnalyticsListRows
            rows={(activityQuery.data?.byWarehouse ?? []).map((item) => ({
              id: item.warehouseId,
              label: item.warehouseId,
              value: item.transactionCount.toLocaleString(),
            }))}
            emptyMessage="No activity data available."
          />
        </AnalyticsSectionCard>
      </div>
    </div>
  )
}
