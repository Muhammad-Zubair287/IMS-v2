import { EmptyState, ErrorState, LoadingState } from '@/components/common'
import { useTenantUsers } from '../../hooks/useTenants'

export function UsersTab({ tenantId }: { tenantId: string }) {
  const users = useTenantUsers(tenantId)

  if (users.isLoading) return <LoadingState message="Loading tenant users..." />
  if (users.isError) return <ErrorState message="Failed to load tenant users." />

  const items = users.data ?? []

  return (
    <div className="rounded-xl border border-gray-100 bg-white p-5 shadow-card">
      <h3 className="text-sm font-semibold text-gray-900">Tenant Users</h3>
      {items.length === 0 ? (
        <div className="mt-4">
          <EmptyState title="No users found" description="Users will appear here when available." />
        </div>
      ) : (
        <div className="mt-3 overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200 text-left text-gray-500">
                <th className="py-2">Name</th>
                <th className="py-2">Email</th>
                <th className="py-2">Role</th>
              </tr>
            </thead>
            <tbody>
              {items.map((user, index) => {
                const row = user as { name?: string; email?: string; role?: string }
                return (
                  <tr key={`${row.email ?? 'user'}-${index}`} className="border-b border-gray-100">
                    <td className="py-2">{row.name ?? 'Unknown'}</td>
                    <td className="py-2">{row.email ?? 'N/A'}</td>
                    <td className="py-2">{row.role ?? 'N/A'}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
