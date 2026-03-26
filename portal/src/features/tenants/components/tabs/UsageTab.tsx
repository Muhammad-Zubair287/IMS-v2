import type { TenantUsage } from '@/types'

interface Props {
  usage: TenantUsage
}

export function UsageTab({ usage }: Props) {
  const metrics = [
    { label: 'Users', current: usage.users.current, max: usage.users.max },
    { label: 'Warehouses', current: usage.warehouses.current, max: usage.warehouses.max },
    { label: 'Products', current: usage.products.current, max: usage.products.max },
  ]

  return (
    <div className="space-y-4">
      {metrics.map(m => {
        const pct = m.max > 0 && m.max < 999_999 ? Math.min((m.current / m.max) * 100, 100) : 0
        const warn = pct >= 80

        return (
          <div key={m.label} className="bg-white rounded-xl border border-gray-100 shadow-card p-5">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold text-gray-900">{m.label}</h3>
              <span className={`text-sm font-semibold tabular-nums ${warn ? 'text-amber-600' : 'text-gray-700'}`}>
                {m.current.toLocaleString()} / {m.max >= 999_999 ? 'Unlimited' : m.max.toLocaleString()}
              </span>
            </div>
            {m.max < 999_999 && (
              <div className="h-3 bg-gray-100 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all ${warn ? 'bg-amber-500' : 'bg-accent'}`}
                  style={{ width: `${pct}%` }}
                />
              </div>
            )}
            {warn && (
              <p className="text-xs text-amber-600 mt-1">Usage above 80% — consider upgrading plan</p>
            )}
          </div>
        )
      })}
    </div>
  )
}
