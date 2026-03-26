import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { EmptyState, ErrorState, LoadingState } from '@/components/common'
import { useInvitePlatformUser, usePlatformUsers } from '@/features/platform-users/hooks/usePlatformUsers'

const inviteSchema = z.object({
  email: z.string().email('Valid email is required'),
  name: z.string().min(2, 'Name is required'),
  role: z.enum(['super_admin', 'platform_admin', 'support_agent', 'billing_admin', 'developer', 'read_only']),
})

type InviteFormValues = z.infer<typeof inviteSchema>

export default function PlatformUsersPage() {
  const users = usePlatformUsers()
  const inviteUser = useInvitePlatformUser()

  const form = useForm<InviteFormValues>({
    resolver: zodResolver(inviteSchema),
    defaultValues: {
      email: '',
      name: '',
      role: 'support_agent',
    },
  })

  const onSubmit = async (values: InviteFormValues) => {
    await inviteUser.mutateAsync(values)
    form.reset({ email: '', name: '', role: 'support_agent' })
  }

  if (users.isLoading) return <LoadingState message="Loading platform users..." />
  if (users.isError) return <ErrorState message="Failed to load platform users." />

  const items = users.data ?? []

  return (
    <div className="mx-auto max-w-screen-xl space-y-6">
      <div>
        <h1 className="text-xl font-bold text-gray-900">Platform Users</h1>
        <p className="mt-1 text-sm text-gray-500">Manage access for internal platform operators.</p>
      </div>

      <section className="rounded-xl border border-gray-200 bg-white p-4 shadow-card">
        <h2 className="text-sm font-semibold text-gray-900">Invite User</h2>
        <form className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-4" onSubmit={form.handleSubmit(onSubmit)}>
          <input className="rounded-lg border border-gray-200 px-3 py-2 text-sm" placeholder="Email" {...form.register('email')} />
          <input className="rounded-lg border border-gray-200 px-3 py-2 text-sm" placeholder="Name" {...form.register('name')} />
          <select className="rounded-lg border border-gray-200 px-3 py-2 text-sm" {...form.register('role')}>
            <option value="super_admin">Super Admin</option>
            <option value="platform_admin">Platform Admin</option>
            <option value="support_agent">Support Agent</option>
            <option value="billing_admin">Billing Admin</option>
            <option value="developer">Developer</option>
            <option value="read_only">Read Only</option>
          </select>
          <button type="submit" className="rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-hover">
            Invite
          </button>
        </form>
      </section>

      <section className="rounded-xl border border-gray-200 bg-white p-4 shadow-card">
        <h2 className="text-sm font-semibold text-gray-900">User Directory</h2>
        {items.length === 0 ? (
          <div className="mt-4">
            <EmptyState title="No platform users found" description="Invite users to grant platform access." />
          </div>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200 text-left text-gray-500">
                  <th className="py-2">Name</th>
                  <th className="py-2">Email</th>
                  <th className="py-2">Role</th>
                  <th className="py-2">Status</th>
                </tr>
              </thead>
              <tbody>
                {items.map((user) => (
                  <tr key={user._id} className="border-b border-gray-100">
                    <td className="py-2">{user.name}</td>
                    <td className="py-2">{user.email}</td>
                    <td className="py-2">{user.role}</td>
                    <td className="py-2">{user.isActive ? 'Active' : 'Inactive'}</td>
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
