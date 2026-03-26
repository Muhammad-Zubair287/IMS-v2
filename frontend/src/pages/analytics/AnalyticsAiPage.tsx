import { useMemo, useState } from 'react'
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend } from 'recharts'
import { FEATURES } from '@/constants/features'
import LockedFeatureCard from '@/components/common/LockedFeatureCard/LockedFeatureCard'
import { useFeature } from '@/hooks/useFeature'
import { useForecastJobs, useForecasts, useRecomputeForecast } from '@/features/forecasting/hooks/useForecasting'
import type { ProductForecast } from '@/features/forecasting/types/types'
import { useForecastRealtime } from '@/features/forecasting/hooks/useForecastRealtime'

type HorizonFilter = 'all' | 30 | 60 | 90

function formatDayLabel(isoDate: string): string {
  const date = new Date(isoDate)
  if (Number.isNaN(date.getTime())) return isoDate
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

function getLatestJobSummary(jobs: { status: string; completedAt?: string; startedAt?: string }[]) {
  if (!jobs.length) return null
  return jobs
    .slice()
    .sort((a, b) => {
      const aTime = new Date(a.completedAt ?? a.startedAt ?? 0).getTime()
      const bTime = new Date(b.completedAt ?? b.startedAt ?? 0).getTime()
      return bTime - aTime
    })[0]
}

function toChartData(forecast?: ProductForecast) {
  if (!forecast) return []
  return forecast.points.map((point) => ({
    day: formatDayLabel(point.date),
    predictedDemand: point.predictedDemand,
    lowerBound: point.lowerBound,
    upperBound: point.upperBound,
  }))
}

export default function AnalyticsAiPage() {
  const canUse = useFeature(FEATURES.PREDICTIVE_ANALYTICS)
  const [horizonFilter, setHorizonFilter] = useState<HorizonFilter>('all')
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedProductId, setSelectedProductId] = useState('')
  const [recomputeHorizon, setRecomputeHorizon] = useState<30 | 60 | 90>(30)

  const { data = [], isLoading, isError, refetch } = useForecasts({}, canUse)
  const { data: jobs = [] } = useForecastJobs(canUse)
  const recomputeMutation = useRecomputeForecast()
  useForecastRealtime({
    enabled: canUse,
    onJobStatusUpdate: () => {
      void refetch()
    },
  })

  if (!canUse) {
    return (
      <LockedFeatureCard
        feature="AI Analytics"
        requiredTier="enterprise"
        description="Get AI-driven forecasting and stockout risk insights."
      />
    )
  }

  if (isLoading) {
    return <div className="px-8 py-6 max-w-7xl mx-auto h-64 rounded-card skeleton" />
  }

  if (isError) {
    return (
      <div className="px-8 py-6 max-w-7xl mx-auto">
        <div className="bg-white rounded-card shadow-level-1 p-6 text-center">
          <p className="text-heading-sm font-semibold text-gray-900">Unable to load AI analytics</p>
          <button type="button" onClick={() => void refetch()} className="mt-4 h-9 px-4 rounded-btn bg-accent text-white text-label-md font-medium hover:bg-accent-hover">
            Retry
          </button>
        </div>
      </div>
    )
  }

  const filteredData = useMemo(() => {
    const normalizedSearch = searchTerm.trim().toLowerCase()
    return data.filter((forecast) => {
      const matchesHorizon = horizonFilter === 'all' || forecast.horizonDays === horizonFilter
      const matchesSearch =
        normalizedSearch.length === 0 ||
        forecast.productName.toLowerCase().includes(normalizedSearch)
      return matchesHorizon && matchesSearch
    })
  }, [data, horizonFilter, searchTerm])

  const selectedForecast =
    filteredData.find((forecast) => forecast.productId === selectedProductId) ??
    filteredData[0]

  const chartData = useMemo(() => toChartData(selectedForecast), [selectedForecast])
  const lowConfidenceCount = data.filter((f) => f.lowConfidence).length
  const highConfidenceCount = data.length - lowConfidenceCount
  const latestJob = getLatestJobSummary(jobs)
  const latestJobStatus = latestJob?.status ?? 'unknown'

  async function onRegenerate(productId: string) {
    await recomputeMutation.mutateAsync({ productId, horizonDays: recomputeHorizon })
    await refetch()
  }

  return (
    <div className="px-8 py-6 max-w-7xl mx-auto space-y-6">
      <h1 className="text-display-sm font-bold text-gray-900">AI Analytics</h1>
      <p className="text-body-md text-gray-500 mt-1">Forecast and risk indicators for inventory planning.</p>

      <div className="bg-white rounded-card shadow-level-1 p-4 grid grid-cols-1 md:grid-cols-4 gap-3">
        <label className="block">
          <span className="text-label-sm font-medium text-gray-700">Horizon</span>
          <select
            value={horizonFilter}
            onChange={(e) => setHorizonFilter(e.target.value === 'all' ? 'all' : Number(e.target.value) as 30 | 60 | 90)}
            className="mt-1 h-10 w-full rounded-btn border border-gray-300 bg-white px-3 text-body-sm text-gray-900"
          >
            <option value="all">All horizons</option>
            <option value={30}>30 days</option>
            <option value={60}>60 days</option>
            <option value={90}>90 days</option>
          </select>
        </label>

        <label className="block md:col-span-2">
          <span className="text-label-sm font-medium text-gray-700">Search product</span>
          <input
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search by product name"
            className="mt-1 h-10 w-full rounded-btn border border-gray-300 bg-white px-3 text-body-sm text-gray-900 placeholder:text-gray-400"
          />
        </label>

        <label className="block">
          <span className="text-label-sm font-medium text-gray-700">Regenerate horizon</span>
          <select
            value={recomputeHorizon}
            onChange={(e) => setRecomputeHorizon(Number(e.target.value) as 30 | 60 | 90)}
            className="mt-1 h-10 w-full rounded-btn border border-gray-300 bg-white px-3 text-body-sm text-gray-900"
          >
            <option value={30}>30 days</option>
            <option value={60}>60 days</option>
            <option value={90}>90 days</option>
          </select>
        </label>
      </div>

      {lowConfidenceCount > 0 && (
        <div className="bg-warning-bg border border-warning/30 rounded-card p-4">
          <p className="text-label-md font-semibold text-gray-900">Low confidence forecasts detected</p>
          <p className="text-body-sm text-gray-600 mt-1">
            {lowConfidenceCount} forecast(s) have insufficient confidence. Treat recommendations as directional and validate against recent operational context.
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white rounded-card shadow-level-1 p-5">
          <p className="text-label-md text-gray-500 uppercase tracking-wide">Forecast Coverage</p>
          <p className="text-display-sm font-bold text-gray-900 tabular-nums mt-0.5">{data.length}</p>
        </div>
        <div className="bg-white rounded-card shadow-level-1 p-5">
          <p className="text-label-md text-gray-500 uppercase tracking-wide">High Confidence</p>
          <p className="text-display-sm font-bold text-success tabular-nums mt-0.5">{highConfidenceCount}</p>
        </div>
        <div className="bg-white rounded-card shadow-level-1 p-5">
          <p className="text-label-md text-gray-500 uppercase tracking-wide">Low Confidence</p>
          <p className="text-display-sm font-bold text-warning tabular-nums mt-0.5">{lowConfidenceCount}</p>
        </div>
      </div>

      <div className="bg-white rounded-card shadow-level-1 p-5">
        <p className="text-label-md text-gray-500 uppercase tracking-wide">Latest Forecast Job</p>
        <p className="text-body-lg font-semibold text-gray-900 mt-1">{latestJobStatus.replace('_', ' ')}</p>
      </div>

      <div className="bg-white rounded-card shadow-level-1 p-5">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-heading-sm font-semibold text-gray-900">Trend Preview</p>
            <p className="text-body-sm text-gray-500 mt-0.5">
              {selectedForecast ? selectedForecast.productName : 'Select a forecast to preview trend'}
            </p>
          </div>
          {selectedForecast && (
            <span
              className={[
                'px-2 py-0.5 rounded-chip text-label-sm font-medium',
                selectedForecast.lowConfidence ? 'bg-warning-bg text-warning' : 'bg-success-bg text-success',
              ].join(' ')}
            >
              {selectedForecast.lowConfidence ? 'Low confidence' : 'High confidence'}
            </span>
          )}
        </div>

        {chartData.length === 0 ? (
          <div className="h-64 mt-4 rounded-card bg-gray-50 flex items-center justify-center text-body-sm text-gray-500">
            No forecast points available for preview.
          </div>
        ) : (
          <div className="h-72 mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                <XAxis dataKey="day" tick={{ fontSize: 12, fill: '#6B7280' }} />
                <YAxis tick={{ fontSize: 12, fill: '#6B7280' }} />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="predictedDemand" name="Predicted" stroke="#2563EB" dot={false} strokeWidth={2} />
                <Line type="monotone" dataKey="lowerBound" name="Lower bound" stroke="#D97706" dot={false} strokeDasharray="4 3" />
                <Line type="monotone" dataKey="upperBound" name="Upper bound" stroke="#16A34A" dot={false} strokeDasharray="4 3" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      <div className="bg-white rounded-card shadow-level-1 overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-100">
          <h2 className="text-heading-sm font-semibold text-gray-900">Forecasts</h2>
        </div>

        {filteredData.length === 0 ? (
          <div className="px-5 py-14 text-center">
            <p className="text-heading-sm font-semibold text-gray-900">No matching forecasts</p>
            <p className="text-body-md text-gray-500 mt-1">Try changing horizon or clearing the search term.</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {filteredData.slice(0, 25).map((forecast) => (
              <div
                key={forecast.productId}
                className={[
                  'px-5 py-4 flex items-center justify-between gap-4 cursor-pointer transition-colors',
                  selectedForecast?.productId === forecast.productId ? 'bg-accent-soft' : 'hover:bg-gray-50',
                ].join(' ')}
                onClick={() => setSelectedProductId(forecast.productId)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    setSelectedProductId(forecast.productId)
                  }
                }}
              >
                <div className="min-w-0">
                  <p className="text-body-md font-semibold text-gray-900 truncate">{forecast.productName}</p>
                  <p className="text-label-md text-gray-500 mt-0.5">
                    Horizon: {forecast.horizonDays} days • Confidence: {forecast.confidence}%
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className={[
                    'px-2 py-0.5 rounded-chip text-label-sm font-medium',
                    forecast.lowConfidence ? 'bg-warning-bg text-warning' : 'bg-success-bg text-success',
                  ].join(' ')}>
                    {forecast.lowConfidence ? 'Low confidence' : 'Ready'}
                  </span>
                  <button
                    type="button"
                    onClick={() => void onRegenerate(forecast.productId)}
                    disabled={recomputeMutation.isPending}
                    className="h-8 px-3 rounded-btn border border-gray-300 bg-white text-label-sm text-gray-700 hover:bg-gray-50 transition-colors disabled:opacity-60"
                  >
                    {recomputeMutation.isPending ? 'Regenerating...' : 'Regenerate'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
