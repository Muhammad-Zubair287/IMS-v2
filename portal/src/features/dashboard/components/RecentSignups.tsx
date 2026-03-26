import type { RecentSignup } from '@/types'
import { formatDate } from '@/lib/utils'
import { TIER_COLORS, STATUS_COLORS } from '@/constants'
import { Link } from '@tanstack/react-router'

interface Props {
  signups: RecentSignup[]
}

export function RecentSignups({ signups }: Props) {
  return (
    <div className="bg-white rounded-xl border border-gray-100 shadow-card p-5">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-sm font-semibold text-gray-900">Recent Signups</h2>
        <Link to="/tenants" className="text-xs text-accent hover:underline">
          View all →
        </Link>
      </div>

      {signups.length === 0 ? (
        <p className="text-sm text-gray-400 text-center py-6">No recent signups</p>
      ) : (
        <ul className="space-y-3">
          {signups.map(t => (
            <li key={t.id} className="flex items-center justify-between gap-3">
              <div className="flex-1 min-w-0">
                <Link
                  to="/tenants/$tenantId"
                  params={{ tenantId: t.id }}
                  className="text-sm font-medium text-gray-900 hover:text-accent truncate block"
                >
                  {t.name}
                </Link>
                <p className="text-xs text-gray-400">{formatDate(t.createdAt)}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className={`text-xs px-2 py-0.5 rounded-full font-medium capitalize ${TIER_COLORS[t.tier] ?? 'bg-gray-100 text-gray-600'}`}>
                  {t.tier}
                </span>
                <span className={`text-xs px-2 py-0.5 rounded-full font-medium capitalize ${STATUS_COLORS[t.status] ?? 'bg-gray-100 text-gray-600'}`}>
                  {t.status}
                </span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
