import { EmptyState, ErrorState, LoadingState } from '@/components/common'
import { useAuditLogs } from '@/features/audit/hooks/useAudit'

export default function AuditLogPage() {
  const logs = useAuditLogs()

  if (logs.isLoading) return <LoadingState message="Loading audit logs..." />
  if (logs.isError) return <ErrorState message="Failed to load audit logs." />

  const items = logs.data ?? []

  return (
    <div className="mx-auto max-w-screen-xl space-y-6">
      <div>
        <h1 className="text-xl font-bold text-gray-900">Audit Log</h1>
        <p className="mt-1 text-sm text-gray-500">Immutable history of sensitive platform actions.</p>
      </div>

      <section className="rounded-xl border border-gray-200 bg-white p-4 shadow-card">
        {items.length === 0 ? (
          <EmptyState title="No audit logs found" description="Audit entries will appear as platform actions occur." />
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200 text-left text-gray-500">
                  <th className="py-2">Action</th>
                  <th className="py-2">Target</th>
                  <th className="py-2">Actor</th>
                  <th className="py-2">At</th>
                </tr>
              </thead>
              <tbody>
                {items.slice(0, 50).map((log) => (
                  <tr key={log._id} className="border-b border-gray-100">
                    <td className="py-2">{log.action}</td>
                    <td className="py-2">{log.targetType}</td>
                    <td className="py-2">{log.actorName ?? 'System'}</td>
                    <td className="py-2 tabular-nums">{new Date(log.createdAt).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}
