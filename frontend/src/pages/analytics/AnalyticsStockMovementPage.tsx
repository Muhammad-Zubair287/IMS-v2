import {
  useStockMovementAnalytics,
  useTopProductsAnalytics,
  useTransactionBreakdownAnalytics,
} from '@/features/analytics/hooks/useAnalytics'
import {
  AnalyticsListRows,
  AnalyticsMetricCard,
  AnalyticsSectionCard,
} from '@/features/analytics/components'

export default function AnalyticsStockMovementPage() {
  const movementQuery = useStockMovementAnalytics({ granularity: 'week' })
  const topProductsQuery = useTopProductsAnalytics({ limit: 8 })
  const txBreakdownQuery = useTransactionBreakdownAnalytics({ granularity: 'week' })

  const isLoading = movementQuery.isLoading || topProductsQuery.isLoading || txBreakdownQuery.isLoading
  const isError = movementQuery.isError || topProductsQuery.isError || txBreakdownQuery.isError

  const movementPoints = movementQuery.data?.points ?? []
  const latestMovement = movementPoints[movementPoints.length - 1]
  const stockInTotal = movementPoints.reduce((acc, p) => acc + p.stockIn, 0)
  const stockOutTotal = movementPoints.reduce((acc, p) => acc + p.stockOut, 0)

  if (isLoading) {
    return <div className="px-8 py-6 max-w-7xl mx-auto h-72 rounded-card skeleton" />
  }

  if (isError) {
    return (
      <div className="px-8 py-6 max-w-7xl mx-auto">
        <div className="bg-white rounded-card shadow-level-1 p-6 text-center">
          <p className="text-heading-sm font-semibold text-gray-900">Unable to load stock movement analytics</p>
          <button
            type="button"
            onClick={() => {
              void movementQuery.refetch()
              void topProductsQuery.refetch()
              void txBreakdownQuery.refetch()
            }}
            className="mt-4 h-9 px-4 rounded-btn bg-accent text-white text-label-md font-medium hover:bg-accent-hover"
          >
            Retry
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="px-8 py-6 max-w-7xl mx-auto space-y-6">
      <div>
        <h1 className="text-display-sm font-bold text-gray-900">Stock Movement Analytics</h1>
        <p className="text-body-md text-gray-500 mt-1">Movement trends by period and transaction type.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <AnalyticsMetricCard label="Stock In (period)" value={stockInTotal.toLocaleString()} tone="success" />
        <AnalyticsMetricCard label="Stock Out (period)" value={stockOutTotal.toLocaleString()} tone="danger" />
        <AnalyticsMetricCard
          label="Latest Bucket"
          value={latestMovement?.label ?? 'N/A'}
          sublabel={latestMovement ? `In ${latestMovement.stockIn.toLocaleString()} • Out ${latestMovement.stockOut.toLocaleString()}` : 'No recent points'}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <AnalyticsSectionCard title="Top Products by Movement" description="Most moved products in the selected range.">
          <AnalyticsListRows
            rows={(topProductsQuery.data?.items ?? []).map((item) => ({
              id: item.productId,
              label: `${item.name} (${item.sku})`,
              value: item.quantity.toLocaleString(),
            }))}
            emptyMessage="No product movement data available."
          />
        </AnalyticsSectionCard>

        <AnalyticsSectionCard title="Transaction Breakdown" description="Distribution of transaction types.">
          <AnalyticsListRows
            rows={(txBreakdownQuery.data?.byType ?? []).map((item) => ({
              id: item.type,
              label: item.type,
              value: item.count.toLocaleString(),
            }))}
            emptyMessage="No transaction breakdown data available."
          />
        </AnalyticsSectionCard>
      </div>
    </div>
  )
}
