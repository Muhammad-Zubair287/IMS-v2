import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Mail, AlertCircle } from 'lucide-react'
import { inviteUserSchema } from '../schema'
import { useInviteUser } from '../hooks/useUsers'
import { useAuthStore } from '@/store/authStore'
import type { z } from 'zod'

type InviteFormData = z.input<typeof inviteUserSchema>

interface InviteUserFormProps {
  maxUsers?: number
  currentUserCount?: number
  onSuccess?: () => void
}

export function InviteUserForm({ maxUsers = 5, currentUserCount = 0, onSuccess }: InviteUserFormProps) {
  const inviteMutation = useInviteUser()
  const user = useAuthStore((s) => s.user)

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<InviteFormData>({
    resolver: zodResolver(inviteUserSchema),
  })

  const isAtSeatLimit = maxUsers > 0 && currentUserCount >= maxUsers
  const canInvite = user?.tier === 'enterprise'

  async function onSubmit(data: InviteFormData) {
    try {
      await inviteMutation.mutateAsync(data)
      reset()
      onSuccess?.()
    } catch (err) {
      console.error('Failed to invite user:', err)
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 max-w-md">
      {isAtSeatLimit && (
        <div className="flex gap-2 p-3 rounded-md bg-warning-bg text-warning">
          <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
          <div className="text-sm">
            You have reached your seat limit ({currentUserCount}/{maxUsers}). Upgrade to add more users.
          </div>
        </div>
      )}

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
        <div className="relative">
          <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="email"
            placeholder="user@example.com"
            {...register('email')}
            className="w-full h-10 pl-9 pr-3 rounded-md border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        {errors.email && <p className="text-xs text-danger mt-1">{errors.email.message}</p>}
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">First Name</label>
          <input
            type="text"
            placeholder="John"
            {...register('firstName')}
            className="w-full h-10 px-3 rounded-md border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          {errors.firstName && <p className="text-xs text-danger mt-1">{errors.firstName.message}</p>}
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Last Name</label>
          <input
            type="text"
            placeholder="Doe"
            {...register('lastName')}
            className="w-full h-10 px-3 rounded-md border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          {errors.lastName && <p className="text-xs text-danger mt-1">{errors.lastName.message}</p>}
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Role</label>
        <select
          {...register('role')}
          className="w-full h-10 px-3 rounded-md border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="">Select a role</option>
          <option value="admin">Admin</option>
          <option value="manager">Manager</option>
          <option value="staff">Staff</option>
          <option value="viewer">Viewer</option>
        </select>
        {errors.role && <p className="text-xs text-danger mt-1">{errors.role.message}</p>}
      </div>

      {canInvite && (
        <div>
          <label className="flex items-center gap-2">
            <input type="checkbox" {...register('enforceMfa')} className="w-4 h-4 rounded" />
            <span className="text-sm text-gray-700">Require MFA for this user</span>
          </label>
        </div>
      )}

      <button
        type="submit"
        disabled={isAtSeatLimit || inviteMutation.isPending}
        className="w-full h-10 rounded-md bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors"
      >
        {inviteMutation.isPending ? 'Inviting...' : 'Send Invite'}
      </button>

      {inviteMutation.isError && (
        <p className="text-sm text-danger">Failed to invite user. Please try again.</p>
      )}
    </form>
  )
}
