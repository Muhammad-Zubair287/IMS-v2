import { EmptyState, ErrorState, LoadingState } from '@/components/common'
import { useTenantActivity, useTenantNotes } from '../../hooks/useTenants'

export function AuditTab({ tenantId }: { tenantId: string }) {
  const activity = useTenantActivity(tenantId)
  const notes = useTenantNotes(tenantId)

  if (activity.isLoading || notes.isLoading) return <LoadingState message="Loading tenant activity..." />
  if (activity.isError || notes.isError) return <ErrorState message="Failed to load tenant activity and notes." />

  const activityItems = activity.data ?? []
  const noteItems = notes.data ?? []

  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
      <section className="rounded-xl border border-gray-100 bg-white p-5 shadow-card">
        <h3 className="text-sm font-semibold text-gray-900">Activity Log</h3>
        {activityItems.length === 0 ? (
          <div className="mt-4">
            <EmptyState title="No activity found" />
          </div>
        ) : (
          <ul className="mt-3 space-y-2 text-sm">
            {activityItems.slice(0, 20).map((item, index) => {
              const row = item as { action?: string; createdAt?: string }
              return (
                <li key={`${row.action ?? 'activity'}-${index}`} className="rounded-lg border border-gray-200 p-3">
                  <p className="font-medium text-gray-900">{row.action ?? 'Activity event'}</p>
                  <p className="mt-1 text-xs text-gray-500">{row.createdAt ? new Date(row.createdAt).toLocaleString() : 'Unknown time'}</p>
                </li>
              )
            })}
          </ul>
        )}
      </section>

      <section className="rounded-xl border border-gray-100 bg-white p-5 shadow-card">
        <h3 className="text-sm font-semibold text-gray-900">Admin Notes</h3>
        {noteItems.length === 0 ? (
          <div className="mt-4">
            <EmptyState title="No notes found" />
          </div>
        ) : (
          <ul className="mt-3 space-y-2 text-sm">
            {noteItems.slice(0, 20).map((item, index) => {
              const row = item as { note?: string; createdAt?: string }
              return (
                <li key={`${row.note ?? 'note'}-${index}`} className="rounded-lg border border-gray-200 p-3">
                  <p className="text-gray-900">{row.note ?? 'Note entry'}</p>
                  <p className="mt-1 text-xs text-gray-500">{row.createdAt ? new Date(row.createdAt).toLocaleString() : 'Unknown time'}</p>
                </li>
              )
            })}
          </ul>
        )}
      </section>
    </div>
  )
}
