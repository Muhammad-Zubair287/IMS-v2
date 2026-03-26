import type { KpiCardProps } from '../types'

// Design spec: KPI / Metric Card
// Icon: 32×32px (w-8 h-8) coloured square, radius 8px (rounded-lg), icon 18px white
// Label: 12px SemiBold UPPERCASE #6B7280 (text-label-sm)
// Number: text-number-hero 48px Bold for primary KPIs
// Trend: pill badge rounded-chip, 12px SemiBold, green ↑ / red ↓
// Sub-text: 13px text-body-sm #6B7280

export default function KpiCard({
  icon,
  iconBg,
  iconColor,
  label,
  value,
  trend,
  trendPositive = true,
  sub,
  subVariant = 'neutral',
  valueVariant = 'neutral',
}: KpiCardProps) {
  const colorClass =
    valueVariant === 'danger'
      ? 'text-danger'
      : valueVariant === 'warning'
        ? 'text-warning'
        : valueVariant === 'success'
          ? 'text-success'
          : 'text-gray-900'

  // Use responsive sizing: long values (7+ chars) use text-number-lg (36px) to prevent overflow
  const valueStr = String(value)
  const sizeClass = valueStr.length > 6 ? 'text-number-lg' : 'text-number-hero'

  const valueClass = `mt-1 ${sizeClass} font-bold tabular-nums leading-none truncate ${colorClass}`

  const subClass = [
    'mt-1.5 text-body-sm',
    subVariant === 'success'
      ? 'text-success'
      : subVariant === 'warning'
        ? 'text-warning'
        : subVariant === 'danger'
          ? 'text-danger'
          : 'text-gray-500',
  ].join(' ')

  return (
    <div className="bg-white rounded-card shadow-level-1 p-6 min-w-0">
      <div className="flex items-start justify-between gap-3">
        {/* Icon square — 32×32px, 8px radius */}
        <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${iconBg}`}>
          <span className={iconColor}>{icon}</span>
        </div>

        {/* Trend pill badge */}
        {trend && (
          <span
            className={[
              'text-label-sm font-semibold px-2 py-0.5 rounded-chip tabular-nums flex-shrink-0',
              trendPositive ? 'bg-success-bg text-success' : 'bg-danger-bg text-danger',
            ].join(' ')}
          >
            {trend}
          </span>
        )}
      </div>

      {/* Label — 12px SemiBold UPPERCASE */}
      <p className="mt-3 text-label-sm font-semibold uppercase tracking-wide text-gray-500">
        {label}
      </p>

      {/* Primary number — responsive size: 48px for short values, 36px for long values */}
      <div className="min-w-0 overflow-hidden">
        <p className={valueClass}>{value}</p>
      </div>

      {/* Sub-text */}
      {sub && <p className={subClass}>{sub}</p>}
    </div>
  )
}
