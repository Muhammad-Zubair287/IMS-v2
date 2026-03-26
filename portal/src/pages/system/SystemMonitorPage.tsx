import { EmptyState, ErrorState, LoadingState } from '@/components/common'
import { useSystemErrors, useSystemHealth, useSystemLogs, useSystemMetrics, useSystemQueues } from '@/features/system/hooks/useSystem'

export default function SystemMonitorPage() {
  const health = useSystemHealth()
  const queues = useSystemQueues()
  const errors = useSystemErrors()
  const logs = useSystemLogs()
  const metrics = useSystemMetrics()

  if (health.isLoading || queues.isLoading || errors.isLoading || logs.isLoading || metrics.isLoading) {
    return <LoadingState message="Loading system monitor..." />
  }

  if (health.isError || queues.isError || errors.isError || logs.isError || metrics.isError) {
    return <ErrorState message="Failed to load system monitoring data." />
  }

  const queueItems = queues.data ?? []
  const errorItems = errors.data ?? []
  const logItems = logs.data ?? []

  return (
    <div className="mx-auto max-w-screen-xl space-y-6">
      <div>
        <h1 className="text-xl font-bold text-gray-900">System Monitoring</h1>
        <p className="mt-1 text-sm text-gray-500">Health, queues, errors, logs, and system metrics.</p>
      </div>

      <section className="rounded-xl border border-gray-200 bg-white p-4 shadow-card">
        <h2 className="text-sm font-semibold text-gray-900">System Health</h2>
        <pre className="mt-2 overflow-x-auto rounded-lg bg-gray-50 p-3 text-xs text-gray-700">{JSON.stringify(health.data, null, 2)}</pre>
      </section>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <section className="rounded-xl border border-gray-200 bg-white p-4 shadow-card">
          <h2 className="text-sm font-semibold text-gray-900">Queues</h2>
          {queueItems.length === 0 ? <EmptyState title="No queues found" /> : <p className="mt-2 text-sm text-gray-500 tabular-nums">{queueItems.length} queues</p>}
        </section>
        <section className="rounded-xl border border-gray-200 bg-white p-4 shadow-card">
          <h2 className="text-sm font-semibold text-gray-900">Errors</h2>
          {errorItems.length === 0 ? <EmptyState title="No errors found" /> : <p className="mt-2 text-sm text-gray-500 tabular-nums">{errorItems.length} issues</p>}
        </section>
        <section className="rounded-xl border border-gray-200 bg-white p-4 shadow-card">
          <h2 className="text-sm font-semibold text-gray-900">Logs</h2>
          {logItems.length === 0 ? <EmptyState title="No logs found" /> : <p className="mt-2 text-sm text-gray-500 tabular-nums">{logItems.length} entries</p>}
        </section>
      </div>
    </div>
  )
}
