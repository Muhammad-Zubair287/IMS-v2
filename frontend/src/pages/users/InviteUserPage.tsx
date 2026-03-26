import { Link, useNavigate } from '@tanstack/react-router'
import { ArrowLeft } from 'lucide-react'
import { InviteUserForm } from '@/features/users/components/InviteUserForm'
import { useAuthStore } from '@/store/authStore'

export default function InviteUserPage() {
  const navigate = useNavigate()
  const user = useAuthStore((s) => s.user)

  return (
    <div className="px-8 py-6 max-w-4xl mx-auto space-y-6">
      <Link
        to="/users"
        className="inline-flex items-center gap-1.5 text-label-md text-gray-500 hover:text-accent transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Users
      </Link>

      <div className="bg-white rounded-card shadow-level-1 p-6">
        <h1 className="text-display-sm font-bold text-gray-900">Invite Team Member</h1>
        <p className="text-body-md text-gray-500 mt-1">
          Invite a new user and assign their role and access.
        </p>
      </div>

      <section className="bg-white rounded-card shadow-level-1 p-6">
        <InviteUserForm
          maxUsers={user?.limits?.maxUsers ?? 0}
          currentUserCount={0}
          onSuccess={() => navigate({ to: '/users' })}
        />
      </section>
    </div>
  )
}
