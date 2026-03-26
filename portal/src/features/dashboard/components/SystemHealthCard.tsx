import { useEffect, useState } from 'react'
import type { SystemHealth, ServiceHealth } from '@/types'
import { HEALTH_COLORS, HEALTH_BG } from '@/constants'
import { dashboardApi } from '../api/dashboardApi'

interface Props {
  initialHealth: SystemHealth
}

const SERVICE_LABELS: Record<keyof SystemHealth, string> = {
  api: 'API Server',
  database: 'Database',
  backgroundJobs: 'Background Jobs',
  emailService: 'Email Service',
  integrations: 'Integrations',
  storage: 'Storage',
}

function HealthDot({ status }: { status: ServiceHealth['status'] }) {
  return (
    <span
      className={`inline-block h-2 w-2 rounded-full ${
        status === 'healthy' ? 'bg-green-500' : status === 'degraded' ? 'bg-amber-500' : 'bg-red-500'
      }`}
    />
  )
}

export function SystemHealthCard({ initialHealth }: Props) {
  const [health, setHealth] = useState<SystemHealth>(initialHealth)

  useEffect(() => {
    const interval = setInterval(async () => {
      try {
        const data = await dashboardApi.getDashboard()
        setHealth(data.systemHealth)
      } catch {
        // Silently ignore refresh failures
      }
    }, 30_000)
    return () => clearInterval(interval)
  }, [])

  const entries = Object.entries(SERVICE_LABELS) as Array<[keyof SystemHealth, string]>
  const allHealthy = entries.every(([key]) => health[key].status === 'healthy')

  return (
    <div className={`bg-white rounded-xl border shadow-card p-5 ${allHealthy ? 'border-gray-100' : 'border-amber-200'}`}>
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-sm font-semibold text-gray-900">System Health</h2>
        <span
          className={`text-xs font-medium px-2 py-0.5 rounded-full ${
            allHealthy ? 'bg-green-50 text-green-700' : 'bg-amber-50 text-amber-700'
          }`}
        >
          {allHealthy ? 'All systems operational' : 'Issues detected'}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-2">
        {entries.map(([key, label]) => {
          const svc = health[key]
          return (
            <div
              key={key}
              className={`flex items-center justify-between rounded-lg border px-3 py-2 ${HEALTH_BG[svc.status] ?? 'bg-gray-50 border-gray-200'}`}
            >
              <div className="flex items-center gap-2">
                <HealthDot status={svc.status} />
                <span className="text-xs text-gray-700">{label}</span>
              </div>
              {svc.responseTimeMs !== undefined && (
                <span className={`text-xs tabular-nums ${HEALTH_COLORS[svc.status] ?? ''}`}>
                  {svc.responseTimeMs}ms
                </span>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
