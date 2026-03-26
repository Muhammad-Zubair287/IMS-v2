import { Link, useRouterState } from '@tanstack/react-router'
import { ArrowLeft, Mail, UserCircle2, Shield, Warehouse } from 'lucide-react'
import { useUser } from '@/features/users/hooks/useUsers'

export default function UserDetailPage() {
  const { location } = useRouterState()
  const userId = location.pathname.split('/')[2] ?? ''
  const { data: user, isLoading, isError } = useUser(userId)

  return (
    <div className="px-8 py-6 max-w-7xl mx-auto space-y-6">
      <Link
        to="/users"
        className="inline-flex items-center gap-1.5 text-label-md text-gray-500 hover:text-accent transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Users
      </Link>

      {isLoading ? (
        <div className="bg-white rounded-card shadow-level-1 p-6">
          <p className="text-body-md text-gray-500">Loading user details...</p>
        </div>
      ) : isError || !user ? (
        <div className="bg-white rounded-card shadow-level-1 p-6">
          <h1 className="text-heading-sm font-semibold text-gray-900">User not found</h1>
          <p className="text-body-md text-gray-500 mt-1">Unable to load this user profile.</p>
        </div>
      ) : (
        <>
          <div className="bg-white rounded-card shadow-level-1 p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h1 className="text-display-sm font-bold text-gray-900">{user.firstName} {user.lastName}</h1>
                <p className="text-body-md text-gray-500 mt-1">Team member profile and access summary.</p>
              </div>
              <span className="px-2 py-0.5 rounded-chip text-label-sm font-medium capitalize bg-accent-tint text-accent">
                {user.role}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
            <section className="xl:col-span-2 bg-white rounded-card shadow-level-1 p-6 space-y-3">
              <h2 className="text-heading-sm font-semibold text-gray-900">Profile</h2>
              <p className="text-body-md text-gray-700 flex items-center gap-2"><UserCircle2 className="w-4 h-4 text-accent" />Name: {user.firstName} {user.lastName}</p>
              <p className="text-body-md text-gray-700 flex items-center gap-2"><Mail className="w-4 h-4 text-accent" />Email: {user.email}</p>
              <p className="text-body-md text-gray-700 flex items-center gap-2"><Shield className="w-4 h-4 text-accent" />Status: <span className="capitalize">{user.status}</span></p>
              <p className="text-body-md text-gray-700 flex items-center gap-2"><Warehouse className="w-4 h-4 text-accent" />Warehouse Access: {user.warehouseLabel}</p>
            </section>

            <aside className="bg-white rounded-card shadow-level-1 p-6">
              <h2 className="text-heading-sm font-semibold text-gray-900 mb-3">Quick Actions</h2>
              <div className="space-y-2">
                <button className="w-full h-9 rounded-btn border border-gray-300 text-label-md text-gray-700 hover:bg-gray-50 transition-colors">
                  Edit Role
                </button>
                <button className="w-full h-9 rounded-btn border border-gray-300 text-label-md text-gray-700 hover:bg-gray-50 transition-colors">
                  Manage Access
                </button>
              </div>
            </aside>
          </div>
        </>
      )}
    </div>
  )
}
