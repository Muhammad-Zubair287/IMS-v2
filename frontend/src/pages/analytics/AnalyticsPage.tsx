import { useFeature } from '@/hooks/useFeature'
import { FEATURES } from '@/constants/features'
import LockedFeatureCard from '@/components/common/LockedFeatureCard/LockedFeatureCard'
import { useAiForecast, useDemandAnalytics } from '@/features/analytics/hooks/useAnalytics'

export default function AnalyticsPage() {
  const canUse = useFeature(FEATURES.PREDICTIVE_ANALYTICS)
  const forecastQuery = useAiForecast(canUse)
  const demandQuery = useDemandAnalytics({ groupBy: 'week' }, canUse)

  if (!canUse) {
    return (
      <LockedFeatureCard
        feature="Advanced Analytics"
        requiredTier="enterprise"
        description="AI-powered demand forecasting, trend analysis, and predictive replenishment recommendations."
      />
    )
  }

  if (forecastQuery.isLoading || demandQuery.isLoading) {
    return (
      <div className="px-8 py-6 max-w-7xl mx-auto space-y-6">
        <div className="h-12 rounded-card skeleton" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {Array.from({ length: 3 }).map((_, idx) => (
            <div key={idx} className="h-32 rounded-card skeleton" />
          ))}
        </div>
        <div className="h-80 rounded-card skeleton" />
      </div>
    )
  }

  if (forecastQuery.isError || demandQuery.isError) {
    return (
      <div className="px-8 py-6 max-w-7xl mx-auto">
        <div className="bg-white rounded-card shadow-level-1 p-6 text-center">
          <p className="text-heading-sm font-semibold text-gray-900">Unable to load analytics</p>
          <p className="text-body-md text-gray-500 mt-1">Please refresh and try again.</p>
          <button
            type="button"
            onClick={() => {
              void forecastQuery.refetch()
              void demandQuery.refetch()
            }}
            className="mt-4 h-9 px-4 rounded-btn bg-accent text-white text-label-md font-medium hover:bg-accent-hover"
          >
            Retry
          </button>
        </div>
      </div>
    )
  }

  const forecast = forecastQuery.data
  const demand = demandQuery.data

  return (
    <div className="px-8 py-6 max-w-7xl mx-auto">
      <div className="mb-6">
        <h1 className="text-display-sm font-bold text-gray-900">Analytics</h1>
        <p className="text-body-md text-gray-500 mt-0.5">AI-powered demand forecasting and inventory insights</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
        <div className="bg-white rounded-card shadow-level-1 p-5">
          <p className="text-label-md text-gray-500">Forecast Product Coverage</p>
          <p className="text-display-sm font-bold text-gray-900 tabular-nums mt-2">{forecast?.productCount ?? 0}</p>
        </div>
        <div className="bg-white rounded-card shadow-level-1 p-5">
          <p className="text-label-md text-gray-500">High Risk SKUs</p>
          <p className="text-display-sm font-bold text-danger tabular-nums mt-2">{forecast?.highRiskCount ?? 0}</p>
        </div>
        <div className="bg-white rounded-card shadow-level-1 p-5">
          <p className="text-label-md text-gray-500">Last Generated</p>
          <p className="text-body-md font-medium text-gray-900 mt-2">
            {forecast?.generatedAt ? new Date(forecast.generatedAt).toLocaleString() : 'Not available'}
          </p>
        </div>
      </div>

      <div className="bg-white rounded-card shadow-level-1 p-6 min-h-80">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-heading-sm font-semibold text-gray-900">Demand Trend ({demand?.groupBy ?? 'week'})</h2>
          <span className="text-label-sm text-gray-500">Top 12 buckets</span>
        </div>

        {demand && demand.points.length > 0 ? (
          <div className="space-y-2">
            {demand.points.slice(0, 12).map((point) => (
              <div key={point.label} className="flex items-center justify-between border-b border-gray-100 pb-2">
                <span className="text-body-md text-gray-700">{point.label}</span>
                <span className="text-body-md font-semibold text-gray-900 tabular-nums">{point.quantity.toLocaleString()}</span>
              </div>
            ))}
          </div>
        ) : (
          <div className="h-48 flex items-center justify-center">
            <p className="text-body-md text-gray-400">No demand data available for the selected range.</p>
          </div>
        )}
      </div>
    </div>
  )
}
