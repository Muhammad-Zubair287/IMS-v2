import { useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend,
} from 'recharts'
import {
  TrendingUp, Package, AlertTriangle, Activity, ArrowRight, Lock, RefreshCw,
} from 'lucide-react'
import { useAuthStore } from '@/store/authStore'
import { useFeature } from '@/hooks/useFeature'
import { FEATURES } from '@/constants/features'
import { KpiCard, TxTypeBadge } from '@/features/dashboard/components'
import type { TransactionActivity, TransactionType } from '@/features/dashboard/types'
import { useDashboardData } from '@/features/dashboard/hooks/useDashboard'
import {
  useAiForecast,
  useDashboardActivity,
  useDashboardAlerts,
  useDashboardKPIs,
} from '@/features/analytics/hooks/useAnalytics'
import { useDashboardRealtime } from '@/features/analytics/hooks/useDashboardRealtime'
import { useWhiteLabelUiPreferences } from '@/features/white-label/hooks/useWhiteLabel'

// ── Period options ────────────────────────────────────────────────

const PERIOD_OPTIONS = ['7D', '30D', '90D'] as const
type Period = typeof PERIOD_OPTIONS[number]

// ── Tier badge styles ───────────────────────────────────────────────

const TIER_BADGE_CLASS: Record<string, string> = {
  enterprise: 'bg-accent-tint text-accent',
  growth:     'bg-blue-100 text-blue-700',
  starter:    'bg-gray-100 text-gray-600',
}

const TRANSACTION_TYPES: TransactionType[] = ['STOCK_IN', 'STOCK_OUT', 'ADJUSTMENT', 'TRANSFER']

function toTransactionType(value: string): TransactionType {
  const normalized = value.toUpperCase()
  if ((TRANSACTION_TYPES as string[]).includes(normalized)) {
    return normalized as TransactionType
  }
  return 'ADJUSTMENT'
}

// ── Main page ─────────────────────────────────────────────────────

export default function DashboardPage() {
  const user = useAuthStore((s) => s.user)
  const canUseMultiWarehouse = useFeature(FEATURES.MULTI_WAREHOUSE)
  const canUsePredictiveAnalytics = useFeature(FEATURES.PREDICTIVE_ANALYTICS)
  const { hideUpgradePrompts } = useWhiteLabelUiPreferences()

  const navigate = useNavigate()

  const [activePeriod, setActivePeriod] = useState<Period>('30D')
  const periodParam = activePeriod === '7D' ? '7d' : activePeriod === '90D' ? '90d' : '30d'
  const {
    data: legacyData,
    isLoading: isLegacyLoading,
    isError: isLegacyError,
    refetch: refetchLegacy,
  } = useDashboardData(periodParam as '7d' | '30d' | '90d')

  const kpisQuery = useDashboardKPIs()
  const activityQuery = useDashboardActivity({ limit: 8 })
  const alertsQuery = useDashboardAlerts({ limit: 8 })
  const forecastQuery = useAiForecast(canUsePredictiveAnalytics)

  const isLoading =
    isLegacyLoading ||
    kpisQuery.isLoading ||
    activityQuery.isLoading ||
    alertsQuery.isLoading ||
    (canUsePredictiveAnalytics && forecastQuery.isLoading)
  const isError =
    isLegacyError ||
    kpisQuery.isError ||
    activityQuery.isError ||
    alertsQuery.isError

  const refetchAll = async () => {
    await Promise.all([
      refetchLegacy(),
      kpisQuery.refetch(),
      activityQuery.refetch(),
      alertsQuery.refetch(),
      canUsePredictiveAnalytics ? forecastQuery.refetch() : Promise.resolve(),
    ])
  }

  useDashboardRealtime({
    onKpiUpdate: () => {
      void kpisQuery.refetch()
    },
    onAlertsUpdate: () => {
      void alertsQuery.refetch()
    },
    onActivityUpdate: () => {
      void activityQuery.refetch()
    },
  })

  const greeting = (() => {
    const hour = new Date().getHours()
    if (hour < 12) return 'Good morning'
    if (hour < 18) return 'Good afternoon'
    return 'Good evening'
  })()

  const tierBadgeClass = TIER_BADGE_CLASS[user?.tier ?? 'starter']

  // ── Loading skeleton ────────────────────────────────────────────────
  if (isLoading || (!legacyData && !isError)) {
    return (
      <div className="px-8 py-6 space-y-6 max-w-7xl mx-auto">
        <div className="h-16 skeleton rounded-card" />
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-36 skeleton rounded-card" />
          ))}
        </div>
        <div className="grid grid-cols-12 gap-4">
          <div className="col-span-12 xl:col-span-8 h-80 skeleton rounded-card" />
          <div className="col-span-12 xl:col-span-4 h-80 skeleton rounded-card" />
        </div>
      </div>
    )
  }

  // ── Error state ───────────────────────────────────────────────────
  if (isError || !legacyData || !kpisQuery.data) {
    return (
      <div className="px-8 py-6 max-w-7xl mx-auto flex items-center justify-center h-96">
        <div className="text-center space-y-2">
          <p className="text-heading-sm font-semibold text-gray-900">Unable to load dashboard</p>
          <p className="text-body-md text-gray-500">Check your connection and refresh the page.</p>
        </div>
      </div>
    )
  }

  const { stats: legacyStats, chartData, warehouseUtilization } = legacyData

  const kpis = kpisQuery.data
  const totalValueTrend = `${Math.abs(kpis.totalStockValue.changeVsLastWeek).toFixed(1)}%`
  const totalValueFormatted = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: kpis.totalStockValue.currency || 'USD',
    maximumFractionDigits: 0,
  }).format(kpis.totalStockValue.value)

  const stats = {
    totalValueFormatted,
    totalValueTrend,
    totalValueTrendPositive: kpis.totalStockValue.changeVsLastWeek >= 0,
    activeProducts: legacyStats.activeProducts,
    lowStockCount: kpis.lowStockCount.value,
    outOfStockCount: kpis.lowStockCount.critical,
    transactionsToday: kpis.transactionsToday.value,
    transactionsPendingApproval: kpis.pendingApprovals.value,
  }

  const stockAlerts = alertsQuery.data && alertsQuery.data.length > 0
    ? alertsQuery.data.map((alert) => ({
      id: alert.id,
      name: alert.message,
      sku: alert.code,
      status: alert.level === 'critical' ? 'Out of Stock' as const : 'Low Stock' as const,
    }))
    : legacyData.stockAlerts

  const recentTransactions: TransactionActivity[] =
    activityQuery.data && activityQuery.data.length > 0
      ? activityQuery.data.map((item) => ({
        id: item.id,
        type: toTransactionType(item.type),
        product: item.reference ?? 'Activity',
        user: 'U',
        qty: 0,
      }))
      : legacyData.recentTransactions

  return (
    <div className="px-8 py-6 space-y-6 max-w-[1440px] mx-auto">

      {/* ── Page header (80px per W1 template): greeting + tier  |  sync button ── */}
      <div className="flex items-start justify-between gap-4 min-h-20">
        <div>
          {/* Spec: page greeting = 24px Bold = text-display-sm */}
          <h1 className="text-display-sm font-bold text-gray-900">
            {greeting}, {user?.firstName ?? 'there'}
          </h1>
          <div className="flex items-center gap-2 mt-1">
            <span className="text-body-md text-gray-500">Your Organisation</span>
            <span className="text-gray-300">·</span>
            <span className={`px-2 py-0.5 rounded-chip text-label-sm font-semibold uppercase ${tierBadgeClass}`}>
              {user?.tier ?? 'STARTER'}
            </span>
          </div>
        </div>
        <button
          type="button"
          className="flex items-center gap-2 h-10 px-4 rounded-btn border border-gray-200 text-label-md text-gray-600 hover:bg-gray-50 transition-colors"
          aria-label="Sync inventory data"
          onClick={() => void refetchAll()}
        >
          <RefreshCw className="w-4 h-4" />
          <span>Sync</span>
        </button>
      </div>

      {/* ── Row 1: KPI Cards ───────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">

        {/* Card 1 — Total Inventory Value */}
        <KpiCard
          icon={<TrendingUp className="w-4 h-4" />}
          iconBg="bg-blue-100"
          iconColor="text-accent"
          label="Total Value"
          value={stats.totalValueFormatted}
          trend={stats.totalValueTrend}
          trendPositive={stats.totalValueTrendPositive}
          sub="vs last 30 days"
        />

        {/* Card 2 — Active Products; icon uses info token (no teal) */}
        <KpiCard
          icon={<Package className="w-4 h-4" />}
          iconBg="bg-info-bg"
          iconColor="text-info"
          label="Active Products"
          value={stats.activeProducts.toLocaleString()}
          sub={
            stats.lowStockCount > 0
              ? `${stats.lowStockCount} products low stock →`
              : 'All products healthy'
          }
          subVariant={stats.lowStockCount > 0 ? 'warning' : 'success'}
        />

        {/* Card 3 — Low Stock Alerts; spec: number #D97706 if >0, #16A34A if 0 */}
        <KpiCard
          icon={<AlertTriangle className="w-4 h-4" />}
          iconBg="bg-warning-bg"
          iconColor="text-warning"
          label="Low Stock Alerts"
          value={String(stats.lowStockCount + stats.outOfStockCount)}
          valueVariant={stats.lowStockCount + stats.outOfStockCount > 0 ? 'warning' : 'success'}
          sub={stats.outOfStockCount > 0 ? `${stats.outOfStockCount} out of stock` : undefined}
          subVariant="danger"
        />

        {/* Card 4 — Transactions Today */}
        <KpiCard
          icon={<Activity className="w-4 h-4" />}
          iconBg="bg-accent-tint"
          iconColor="text-accent"
          label="Transactions Today"
          value={String(stats.transactionsToday)}
          sub={
            stats.transactionsPendingApproval > 0
              ? `${stats.transactionsPendingApproval} pending approval`
              : undefined
          }
          subVariant="warning"
        />
      </div>

      {/* ── Row 2: Transaction Chart (8 col) + Stock Alerts (4 col) ─────────────── */}
      <div className="grid grid-cols-12 gap-4">

        {/* Chart — Spec: period toggle [7D·30D·90D] goes in card header, NOT page header */}
        <div className="col-span-12 xl:col-span-8 bg-white rounded-card shadow-level-1 p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-heading-sm font-semibold text-gray-900">Transaction Activity</h2>
            <div className="flex items-center gap-1">
              {PERIOD_OPTIONS.map((period) => (
                <button
                  key={period}
                  type="button"
                  onClick={() => setActivePeriod(period)}
                  className={[
                    'h-7 px-2.5 rounded-btn text-label-sm transition-colors',
                    activePeriod === period
                      ? 'bg-accent text-white'
                      : 'border border-gray-200 text-gray-600 hover:bg-gray-50',
                  ].join(' ')}
                >
                  {period}
                </button>
              ))}
            </div>
          </div>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={chartData} barCategoryGap="30%">
              <XAxis dataKey="date" tick={{ fontSize: 12, fill: '#6B7280' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 12, fill: '#6B7280' }} axisLine={false} tickLine={false} width={28} />
              <Tooltip
                contentStyle={{ border: '1px solid #E5E7EB', borderRadius: 8, fontSize: 12 }}
                cursor={{ fill: '#F9FAFB' }}
              />
              <Legend iconType="square" iconSize={10} wrapperStyle={{ fontSize: 12, paddingTop: 12 }} />
              <Bar dataKey="stockIn"     name="Stock In"    fill="#16A34A" radius={[3, 3, 0, 0]} />
              <Bar dataKey="stockOut"    name="Stock Out"   fill="#DC2626" radius={[3, 3, 0, 0]} />
              <Bar dataKey="adjustments" name="Adjustments" fill="#D97706" radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Stock Alerts — 4 col */}
        <div className="col-span-12 xl:col-span-4 bg-white rounded-card shadow-level-1 p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-heading-sm font-semibold text-gray-900">
              Stock Alerts{' '}
              {stockAlerts.length > 0 && (
                <span className="text-label-sm font-semibold text-danger">({stockAlerts.length})</span>
              )}
            </h2>
            <button type="button" onClick={() => void navigate({ to: '/products' })} className="text-label-md text-accent hover:underline flex items-center gap-1">
              View All <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          {stockAlerts.length === 0 ? (
            <div className="p-3 rounded-lg bg-success-bg text-success text-body-md">
              All products in healthy stock range.
            </div>
          ) : (
            <div className="flex flex-col">
              {stockAlerts.map((alert) => (
                <div
                  key={alert.id}
                  className="flex items-center justify-between py-2.5 border-b border-gray-100 last:border-0 cursor-pointer hover:bg-gray-50 -mx-2 px-2 rounded-lg transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-label-lg font-medium text-gray-900 truncate">{alert.name}</p>
                    <p className="text-label-sm text-gray-400 font-mono">{alert.sku}</p>
                  </div>
                  <span
                    className={[
                      'ml-3 flex-shrink-0 px-2 py-0.5 rounded-chip text-label-sm font-semibold',
                      alert.status === 'Out of Stock'
                        ? 'bg-danger-bg text-danger'
                        : 'bg-warning-bg text-warning',
                    ].join(' ')}
                  >
                    {alert.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* ── Row 3: Warehouse Utilization (6 col, Growth+) + Recent Activity (6 col) ── */}
      <div className="grid grid-cols-12 gap-4">

        {/* Warehouse Utilization — locked overlay for Starter */}
        <div className="col-span-12 xl:col-span-6 bg-white rounded-card shadow-level-1 p-6 relative overflow-hidden">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-heading-sm font-semibold text-gray-900">Warehouse Utilization</h2>
            <button type="button" onClick={() => void navigate({ to: '/warehouses' })} className="text-label-md text-accent hover:underline flex items-center gap-1">
              View All <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="flex flex-col gap-4">
            {warehouseUtilization.map((wh) => (
              <div key={wh.id}>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-label-lg font-medium text-gray-900">{wh.name}</span>
                  <span
                    className={[
                      'text-label-md font-semibold tabular-nums',
                      wh.pct > 85 ? 'text-danger' : wh.pct > 70 ? 'text-warning' : 'text-success',
                    ].join(' ')}
                  >
                    {wh.pct}%
                  </span>
                </div>
                <div className="h-2 rounded-full bg-gray-100 overflow-hidden">
                  <div
                    className={[
                      'h-full rounded-full transition-all duration-500',
                      wh.pct > 85 ? 'bg-danger' : wh.pct > 70 ? 'bg-warning' : 'bg-success',
                    ].join(' ')}
                    style={{ width: `${wh.pct}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
          {!canUseMultiWarehouse && (
            <div className="absolute inset-0 bg-white/80 backdrop-blur-sm flex flex-col items-center justify-center gap-3 rounded-card">
              <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center">
                <Lock className="w-5 h-5 text-gray-400" />
              </div>
              <p className="text-body-md font-medium text-gray-700">Growth plan required</p>
              {!hideUpgradePrompts && (
                <button
                  type="button"
                  className="h-8 px-4 rounded-btn bg-accent text-white text-label-md font-medium hover:bg-accent-hover transition-colors"
                >
                  Upgrade →
                </button>
              )}
            </div>
          )}
        </div>

        {/* Recent Activity — user avatar uses bg-accent-tint (not bg-accent/10) */}
        <div className="col-span-12 xl:col-span-6 bg-white rounded-card shadow-level-1 p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-heading-sm font-semibold text-gray-900">Recent Activity</h2>
            <button type="button" onClick={() => void navigate({ to: '/transactions' })} className="text-label-md text-accent hover:underline flex items-center gap-1">
              View All <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="flex flex-col">
            {recentTransactions.map((tx) => (
              <div key={tx.id} className="flex items-center gap-3 h-11 border-b border-gray-100 last:border-0">
                <TxTypeBadge type={tx.type} />
                <p className="flex-1 text-label-lg font-medium text-gray-900 truncate">{tx.product}</p>
                <div className="flex items-center gap-2">
                  {/* Spec: use bg-accent-tint, not bg-accent/10 */}
                  <div className="w-6 h-6 rounded-full bg-accent-tint flex items-center justify-center">
                    <span className="text-xs font-semibold text-accent">{tx.user}</span>
                  </div>
                  <span
                    className={[
                      'text-label-md font-semibold tabular-nums w-12 text-right',
                      tx.qty > 0 ? 'text-success' : 'text-danger',
                    ].join(' ')}
                  >
                    {tx.qty > 0 ? `+${tx.qty}` : tx.qty}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── Row 4: AI Stockout Forecast (Enterprise only) ──────────────────────── */}
      <div className="bg-white rounded-card shadow-level-1 p-6 relative overflow-hidden">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-heading-sm font-semibold text-gray-900">AI Stockout Forecast</h2>
          <button type="button" className="text-label-md text-accent hover:underline flex items-center gap-1">
            View Full Report <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
        <div className="h-32 bg-gray-50 rounded-lg px-4 py-3">
          {canUsePredictiveAnalytics && forecastQuery.data ? (
            <div className="h-full flex items-center justify-between gap-4">
              <div>
                <p className="text-label-md text-gray-500">Forecast Product Coverage</p>
                <p className="text-heading-lg font-semibold text-gray-900 tabular-nums">{forecastQuery.data.productCount}</p>
              </div>
              <div>
                <p className="text-label-md text-gray-500">High Risk SKUs</p>
                <p className="text-heading-lg font-semibold text-danger tabular-nums">{forecastQuery.data.highRiskCount}</p>
              </div>
              <div>
                <p className="text-label-md text-gray-500">Generated</p>
                <p className="text-body-sm text-gray-700">{new Date(forecastQuery.data.generatedAt).toLocaleString()}</p>
              </div>
            </div>
          ) : (
            <div className="h-full flex items-center justify-center text-body-md text-gray-400">
              30-day predictive forecast timeline
            </div>
          )}
        </div>
        {!canUsePredictiveAnalytics && (
          <div className="absolute inset-0 bg-white/85 backdrop-blur-sm flex flex-col items-center justify-center gap-3 rounded-card">
            <div className="w-10 h-10 rounded-full bg-accent-tint flex items-center justify-center">
              <Lock className="w-5 h-5 text-accent" />
            </div>
            <p className="text-body-md font-medium text-gray-800">
              Upgrade to Enterprise for predictive analytics
            </p>
            {!hideUpgradePrompts && (
              <button
                type="button"
                className="h-8 px-4 rounded-btn bg-accent text-white text-label-md font-medium hover:bg-accent-hover transition-colors"
              >
                Upgrade to Enterprise →
              </button>
            )}
          </div>
        )}
      </div>

      {/* ── Page footer (W1 template: 40px, right-aligned 'Last synced … · Sync now') ── */}
      <div className="h-10 flex items-center justify-end">
        <p className="text-body-sm text-gray-400">
          Last synced just now ·{' '}
          <button type="button" onClick={() => void refetchAll()} className="text-accent hover:underline">
            Sync now
          </button>
        </p>
      </div>
    </div>
  )
}
