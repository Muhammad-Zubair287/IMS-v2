import { useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { Users, Search, Plus, Mail, Shield } from 'lucide-react'
import { useUsers } from '@/features/users/hooks/useUsers'
import type { UserResponse } from '@/features/users/types'

// ── Types ──────────────────────────────────────────────────────────────────────

type UserRole   = 'owner' | 'admin' | 'manager' | 'staff' | 'viewer'
type UserStatus = 'active' | 'inactive' | 'pending'

// ── Helpers ────────────────────────────────────────────────────────────────────

const ROLE_BADGE: Record<UserRole, string> = {
  owner:   'bg-blue-100  text-blue-700',
  admin:   'bg-slate-100 text-slate-700',
  manager: 'bg-cyan-100  text-cyan-700',
  staff:   'bg-emerald-100 text-emerald-700',
  viewer:  'bg-gray-100  text-gray-600',
}

const STATUS_CLS: Record<UserStatus, string> = {
  active:   'bg-success-bg text-success',
  inactive: 'bg-gray-100   text-gray-500',
  pending:  'bg-warning-bg text-warning',
}

function Initials({ first, last }: { first: string; last: string }) {
  return (
    <div className="w-8 h-8 rounded-full bg-accent flex items-center justify-center flex-shrink-0">
      <span className="text-white text-xs font-semibold">{first[0]}{last[0]}</span>
    </div>
  )
}

function SkeletonRow() {
  return (
    <tr className="animate-pulse">
      {Array.from({ length: 7 }).map((_, i) => (
        <td key={i} className="px-4 py-3"><div className="h-4 bg-gray-100 rounded" /></td>
      ))}
    </tr>
  )
}

// ── Role filter tabs ───────────────────────────────────────────────────────────

const ROLE_FILTERS = ['All', 'Owner', 'Admin', 'Manager', 'Staff', 'Viewer'] as const
type RoleFilter = (typeof ROLE_FILTERS)[number]

// ── Main page ──────────────────────────────────────────────────────────────────

export default function UsersPage() {
  const navigate = useNavigate()
  const [roleFilter, setRoleFilter] = useState<RoleFilter>('All')
  const [search, setSearch] = useState('')
  const apiRole = roleFilter === 'All' ? undefined : roleFilter.toLowerCase()
  const { data, isLoading, isError } = useUsers({ role: apiRole, search: search || undefined })

  const users = data?.users ?? []
  const total = data?.total ?? 0
  const activeCount = users.filter((u) => u.status === 'active').length

  return (
    <div className="px-8 py-6 space-y-6 max-w-7xl mx-auto">
      {/* ── Page header ── */}
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-display-sm font-bold text-gray-900">Users</h1>
          <p className="text-body-md text-gray-500 mt-0.5">
            {activeCount} active team member{activeCount !== 1 ? 's' : ''}
          </p>
        </div>
        <button
          onClick={() => navigate({ to: '/users/new' })}
          className="h-10 px-4 rounded-btn bg-accent text-white text-label-md font-medium hover:bg-accent-hover transition-colors flex items-center gap-2"
        >
          <Plus className="w-4 h-4" />
          Invite User
        </button>
      </div>

      {/* ── Role summary cards ── */}
      <div className="grid grid-cols-2 xl:grid-cols-5 gap-4">
        {(['owner', 'admin', 'manager', 'staff', 'viewer'] as UserRole[]).map((role) => {
          const count = users.filter((u) => u.role === role && u.status === 'active').length
          return (
            <div key={role} className="bg-white rounded-card shadow-level-1 px-5 py-4 flex items-center gap-4">
              <div className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 ${ROLE_BADGE[role]}`}>
                <Shield className="w-5 h-5" />
              </div>
              <div>
                <p className="text-label-md text-gray-500 capitalize">{role}s</p>
                <p className="text-display-sm font-bold tabular-nums text-gray-900">{count}</p>
              </div>
            </div>
          )
        })}
      </div>

      {/* ── Toolbar ── */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name or email…"
            className="w-64 h-9 pl-9 pr-3 rounded-btn border border-gray-300 text-body-sm placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent"
          />
        </div>
        <div className="flex items-center gap-1">
          {ROLE_FILTERS.map((f) => (
            <button
              key={f}
              onClick={() => setRoleFilter(f)}
              className={[
                'h-8 px-3 rounded-btn text-label-md font-medium transition-colors',
                roleFilter === f
                  ? 'bg-accent text-white'
                  : 'bg-white border border-gray-300 text-gray-700 hover:bg-gray-50',
              ].join(' ')}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      {/* ── Table ── */}
      <div className="bg-white rounded-card shadow-level-1 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-gray-100">
                <th className="px-4 py-3 text-label-md text-gray-500 font-semibold">User</th>
                <th className="px-4 py-3 text-label-md text-gray-500 font-semibold">Email</th>
                <th className="px-4 py-3 text-label-md text-gray-500 font-semibold">Role</th>
                <th className="px-4 py-3 text-label-md text-gray-500 font-semibold">Warehouse</th>
                <th className="px-4 py-3 text-label-md text-gray-500 font-semibold">Last Login</th>
                <th className="px-4 py-3 text-label-md text-gray-500 font-semibold">Status</th>
                <th className="px-4 py-3 text-label-md text-gray-500 font-semibold" />
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {isLoading
                ? Array.from({ length: 7 }).map((_, i) => <SkeletonRow key={i} />)
                : isError
                ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-16 text-center">
                      <p className="text-body-md text-danger">Failed to load users. Please try again.</p>
                    </td>
                  </tr>
                )
                : users.length === 0
                ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-16 text-center">
                      <div className="flex flex-col items-center gap-3">
                        <Users className="w-10 h-10 text-gray-300" />
                        <p className="text-body-md text-gray-500">No users match your filters.</p>
                      </div>
                    </td>
                  </tr>
                )
                : users.map((u: UserResponse) => (
                  <tr key={u.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <Initials first={u.firstName} last={u.lastName} />
                        <span className="text-body-sm font-medium text-gray-900">{u.firstName} {u.lastName}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1.5 text-body-sm text-gray-600">
                        <Mail className="w-3.5 h-3.5 text-gray-400 flex-shrink-0" />
                        {u.email}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-0.5 rounded-chip text-label-sm font-medium capitalize ${ROLE_BADGE[u.role as UserRole] ?? 'bg-gray-100 text-gray-600'}`}>
                        {u.role}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-body-sm text-gray-600">{u.warehouseLabel}</td>
                    <td className="px-4 py-3 text-body-sm text-gray-500 tabular-nums">
                      {u.lastLoginAt ? new Date(u.lastLoginAt).toLocaleString('en-GB') : <span className="text-gray-400 italic">Never</span>}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-0.5 rounded-chip text-label-sm font-medium capitalize ${STATUS_CLS[u.status as UserStatus] ?? 'bg-gray-100 text-gray-500'}`}>
                        {u.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => navigate({ to: '/users/:userId', params: { userId: u.id } })}
                        className="h-7 px-3 rounded-btn border border-gray-300 bg-white text-label-sm text-gray-700 hover:bg-gray-50 transition-colors"
                      >
                        Edit
                      </button>
                    </td>
                  </tr>
                ))
              }
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between px-4 py-3 border-t border-gray-100">
          <p className="text-label-md text-gray-500">Showing {users.length} of {total} users</p>
          <div className="flex items-center gap-2">
            <button disabled className="h-8 px-3 rounded-btn border border-gray-200 text-label-md text-gray-400 disabled:cursor-not-allowed">← Prev</button>
            <button disabled className="h-8 px-3 rounded-btn border border-gray-200 text-label-md text-gray-400 disabled:cursor-not-allowed">Next →</button>
          </div>
        </div>
      </div>
    </div>
  )
}
