import { TrendingUp, TrendingDown, Users, Activity, RefreshCw } from 'lucide-react'
import type { KpiData } from '@/types'
import { formatCurrency } from '@/lib/utils'
import { cn } from '@/lib/utils'

interface Props {
  kpis: KpiData
}

function KpiCard({
  title,
  value,
  sub,
  icon: Icon,
  trend,
  trendUp,
}: {
  title: string
  value: string
  sub: string
  icon: React.ElementType
  trend?: string
  trendUp?: boolean
}) {
  return (
    <div className="bg-white rounded-xl border border-gray-100 shadow-card p-5">
      <div className="flex items-center justify-between mb-3">
        <span className="text-sm font-medium text-gray-500">{title}</span>
        <div className="h-9 w-9 rounded-lg bg-accent-light flex items-center justify-center">
          <Icon className="h-4 w-4 text-accent" />
        </div>
      </div>
      <p className="text-2xl font-bold text-gray-900 tabular-nums">{value}</p>
      <div className="flex items-center gap-2 mt-1">
        {trend !== undefined && (
          <span
            className={cn(
              'flex items-center gap-0.5 text-xs font-medium',
              trendUp ? 'text-green-600' : 'text-red-600',
            )}
          >
            {trendUp ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
            {trend}
          </span>
        )}
        <span className="text-xs text-gray-400">{sub}</span>
      </div>
    </div>
  )
}

export function PlatformKpiCards({ kpis }: Props) {
  const uptimeOk = kpis.platformUptime >= 99.9

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
      <KpiCard
        title="Monthly Recurring Revenue"
        value={formatCurrency(kpis.mrr)}
        sub="this month"
        icon={TrendingUp}
        trend={`${kpis.mrrTrend > 0 ? '+' : ''}${kpis.mrrTrend}%`}
        trendUp={kpis.mrrTrend >= 0}
      />
      <KpiCard
        title="Active Tenants"
        value={String(kpis.activeTenants)}
        sub={`${kpis.newTenantsThisMonth} new this month`}
        icon={Users}
        trend={`+${kpis.newTenantsThisMonth}`}
        trendUp={kpis.newTenantsThisMonth >= 0}
      />
      <KpiCard
        title="Platform Uptime"
        value={`${kpis.platformUptime}%`}
        sub="30-day rolling"
        icon={Activity}
        trend={uptimeOk ? '✓ SLA met' : '⚠ Below SLA'}
        trendUp={uptimeOk}
      />
      <KpiCard
        title="Churn Rate"
        value={`${kpis.churnRate}%`}
        sub="this period"
        icon={RefreshCw}
        trend={kpis.churnTrend === 'down' ? '↓ Improving' : kpis.churnTrend === 'up' ? '↑ Worsening' : '→ Flat'}
        trendUp={kpis.churnTrend !== 'up'}
      />
    </div>
  )
}
