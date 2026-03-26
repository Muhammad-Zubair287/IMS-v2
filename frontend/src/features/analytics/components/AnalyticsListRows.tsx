interface AnalyticsListRow {
  id: string
  label: string
  value: string | number
  valueTone?: 'default' | 'success' | 'warning' | 'danger'
}

interface AnalyticsListRowsProps {
  rows: AnalyticsListRow[]
  emptyMessage: string
}

const toneClass: Record<NonNullable<AnalyticsListRow['valueTone']>, string> = {
  default: 'text-gray-900',
  success: 'text-success',
  warning: 'text-warning',
  danger: 'text-danger',
}

export function AnalyticsListRows({ rows, emptyMessage }: AnalyticsListRowsProps) {
  if (rows.length === 0) {
    return (
      <div className="h-36 rounded-card bg-gray-50 flex items-center justify-center">
        <p className="text-body-sm text-gray-500">{emptyMessage}</p>
      </div>
    )
  }

  return (
    <div className="space-y-2">
      {rows.map((row) => (
        <div key={row.id} className="flex items-center justify-between border-b border-gray-100 pb-2 last:border-b-0">
          <span className="text-body-sm text-gray-700">{row.label}</span>
          <span className={`text-body-sm font-semibold tabular-nums ${toneClass[row.valueTone ?? 'default']}`}>{row.value}</span>
        </div>
      ))}
    </div>
  )
}
