import type { Tenant, TenantUsage } from '@/types'
import { formatDate } from '@/lib/utils'
import { TenantStatusChip, TenantTierChip } from '../TenantStatusChip'

interface Props {
  tenant: Tenant
  usage: TenantUsage
}

function UsageBar({ label, current, max }: { label: string; current: number; max: number }) {
  const pct = max > 0 ? Math.min((current / max) * 100, 100) : 0
  const warn = pct >= 80

  return (
    <div>
      <div className="flex justify-between text-xs mb-1">
        <span className="text-gray-600">{label}</span>
        <span className="tabular-nums text-gray-500">
          {current.toLocaleString()} / {max === 999_999 ? '∞' : max.toLocaleString()}
        </span>
      </div>
      <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full transition-all ${warn ? 'bg-amber-500' : 'bg-accent'}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  )
}

export function OverviewTab({ tenant, usage }: Props) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Tenant info */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-card p-5 space-y-4">
        <h3 className="text-sm font-semibold text-gray-900">Tenant Information</h3>
        <dl className="space-y-3 text-sm">
          {[
            ['Name', tenant.name],
            ['Slug', tenant.slug],
            ['Owner Email', tenant.ownerEmail],
            ['Industry', tenant.industry],
            ['Timezone', tenant.settings.timezone],
            ['Currency', tenant.settings.currency],
            ['Created', formatDate(tenant.createdAt)],
            ['Custom Domain', tenant.customDomain ?? '—'],
          ].map(([k, v]) => (
            <div key={k} className="flex gap-3">
              <dt className="w-32 text-gray-500 shrink-0">{k}</dt>
              <dd className="text-gray-900 font-medium">{v}</dd>
            </div>
          ))}
        </dl>
      </div>

      {/* Plan card */}
      <div className="space-y-4">
        <div className="bg-white rounded-xl border border-gray-100 shadow-card p-5">
          <h3 className="text-sm font-semibold text-gray-900 mb-4">Subscription</h3>
          <div className="flex items-center gap-3 mb-4">
            <TenantTierChip tier={tenant.tier} />
            <TenantStatusChip status={tenant.status} />
            {tenant.cancelAtPeriodEnd && (
              <span className="text-xs text-red-600 font-medium">Cancels at period end</span>
            )}
          </div>
          {tenant.trialEndsAt && (
            <p className="text-xs text-gray-500">Trial ends: {formatDate(tenant.trialEndsAt)}</p>
          )}
          {tenant.currentPeriodEnd && (
            <p className="text-xs text-gray-500">Period ends: {formatDate(tenant.currentPeriodEnd)}</p>
          )}
        </div>

        {/* Usage */}
        <div className="bg-white rounded-xl border border-gray-100 shadow-card p-5">
          <h3 className="text-sm font-semibold text-gray-900 mb-4">Usage</h3>
          <div className="space-y-3">
            <UsageBar label="Users" current={usage.users.current} max={usage.users.max} />
            <UsageBar label="Warehouses" current={usage.warehouses.current} max={usage.warehouses.max} />
            <UsageBar label="Products" current={usage.products.current} max={usage.products.max} />
          </div>
        </div>
      </div>
    </div>
  )
}
