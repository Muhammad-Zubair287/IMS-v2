import { Link } from '@tanstack/react-router'
import type { Tenant } from '@/types'
import { TenantStatusChip, TenantTierChip } from './TenantStatusChip'
import { formatDate } from '@/lib/utils'
import { cn } from '@/lib/utils'

interface Props {
  tenants: Tenant[]
  isLoading: boolean
}

export function TenantTable({ tenants, isLoading }: Props) {
  if (isLoading) {
    return (
      <div className="bg-white rounded-xl border border-gray-100 shadow-card overflow-hidden">
        <div className="p-8 text-center text-sm text-gray-400">Loading tenants…</div>
      </div>
    )
  }

  if (tenants.length === 0) {
    return (
      <div className="bg-white rounded-xl border border-gray-100 shadow-card overflow-hidden">
        <div className="p-8 text-center text-sm text-gray-400">No tenants match the current filter.</div>
      </div>
    )
  }

  return (
    <div className="bg-white rounded-xl border border-gray-100 shadow-card overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-100 bg-gray-50">
              <th className="text-left px-4 py-3 font-medium text-gray-500 text-xs">Company</th>
              <th className="text-left px-4 py-3 font-medium text-gray-500 text-xs">Owner</th>
              <th className="text-left px-4 py-3 font-medium text-gray-500 text-xs">Plan</th>
              <th className="text-left px-4 py-3 font-medium text-gray-500 text-xs">Status</th>
              <th className="text-left px-4 py-3 font-medium text-gray-500 text-xs">Joined</th>
              <th className="text-left px-4 py-3 font-medium text-gray-500 text-xs">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {tenants.map(tenant => (
              <tr
                key={tenant._id}
                className={cn(
                  'hover:bg-gray-50 transition-colors',
                  tenant.status === 'suspended' && 'bg-red-50/50',
                  tenant.status === 'terminated' && 'opacity-50',
                )}
              >
                <td className="px-4 py-3">
                  <div>
                    <p className="font-medium text-gray-900">{tenant.name}</p>
                    <p className="text-xs text-gray-400">{tenant.slug}</p>
                  </div>
                </td>
                <td className="px-4 py-3 text-gray-600">{tenant.ownerEmail}</td>
                <td className="px-4 py-3">
                  <TenantTierChip tier={tenant.tier} />
                </td>
                <td className="px-4 py-3">
                  <TenantStatusChip status={tenant.status} />
                </td>
                <td className="px-4 py-3 text-gray-500 tabular-nums">
                  {formatDate(tenant.createdAt)}
                </td>
                <td className="px-4 py-3">
                  <Link
                    to="/tenants/$tenantId"
                    params={{ tenantId: tenant._id }}
                    className="text-accent hover:underline text-xs font-medium"
                  >
                    View →
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
