import type { ReactNode } from 'react'

interface AnalyticsMetricCardProps {
  label: string
  value: string | number
  sublabel?: string
  tone?: 'default' | 'success' | 'warning' | 'danger'
  icon?: ReactNode
}

const toneClass: Record<NonNullable<AnalyticsMetricCardProps['tone']>, string> = {
  default: 'text-gray-900',
  success: 'text-success',
  warning: 'text-warning',
  danger: 'text-danger',
}

export function AnalyticsMetricCard({ label, value, sublabel, tone = 'default', icon }: AnalyticsMetricCardProps) {
  return (
    <div className="bg-white rounded-card shadow-level-1 p-5">
      <div className="flex items-center justify-between gap-3">
        <p className="text-label-md text-gray-500 uppercase tracking-wide">{label}</p>
        {icon ?? null}
      </div>
      <p className={`text-display-sm font-bold tabular-nums mt-1 ${toneClass[tone]}`}>{value}</p>
      {sublabel ? <p className="text-label-md text-gray-500 mt-1">{sublabel}</p> : null}
    </div>
  )
}
