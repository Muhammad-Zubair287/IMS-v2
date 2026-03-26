import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { LogOut, Lock, Loader2, Check } from 'lucide-react'
import { changePasswordSchema } from '@/features/users/schema'
import { useChangePassword, useListSessions, useRevokeSession, useRevokeAllSessions } from '@/features/users/hooks/useUsers'
import type { z } from 'zod'

type PasswordFormData = z.input<typeof changePasswordSchema>

export default function SecuritySettingsPage() {
  const [successMessage, setSuccessMessage] = useState('')
  const changePasswordMutation = useChangePassword()
  const { data: sessions, isLoading: sessionsLoading } = useListSessions()
  const revokeSessionMutation = useRevokeSession()
  const revokeAllMutation = useRevokeAllSessions()

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<PasswordFormData>({
    resolver: zodResolver(changePasswordSchema),
  })

  async function onChangePassword(data: PasswordFormData) {
    try {
      await changePasswordMutation.mutateAsync({
        currentPassword: data.currentPassword,
        newPassword: data.newPassword,
      })
      reset()
      setSuccessMessage('Password changed successfully')
      setTimeout(() => setSuccessMessage(''), 5000)
    } catch (err) {
      console.error('Failed to change password:', err)
    }
  }

  async function handleRevokeSession(sessionId: string) {
    try {
      await revokeSessionMutation.mutateAsync(sessionId)
    } catch (err) {
      console.error('Failed to revoke session:', err)
    }
  }

  async function handleRevokeAllSessions() {
    if (window.confirm('This will sign you out on all devices. Continue?')) {
      try {
        await revokeAllMutation.mutateAsync()
      } catch (err) {
        console.error('Failed to revoke all sessions:', err)
      }
    }
  }

  return (
    <div className="px-8 py-6 max-w-7xl mx-auto space-y-8">
      {/* Page header */}
      <div>
        <h1 className="text-display-sm font-bold text-gray-900">Security Settings</h1>
        <p className="text-body-md text-gray-500 mt-0.5">Manage your password and active sessions</p>
      </div>

      {/* Change Password */}
      <div className="bg-white rounded-lg shadow-sm p-6 border border-gray-200">
        <h2 className="text-heading-md font-semibold text-gray-900 mb-4">Change Password</h2>

        {successMessage && (
          <div className="mb-4 flex gap-2 p-3 rounded-md bg-success-bg text-success">
            <Check className="w-4 h-4 flex-shrink-0 mt-0.5" />
            <p className="text-sm">{successMessage}</p>
          </div>
        )}

        <form onSubmit={handleSubmit(onChangePassword)} className="space-y-4 max-w-md">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Current Password</label>
            <input
              type="password"
              {...register('currentPassword')}
              className="w-full h-10 px-3 rounded-md border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            {errors.currentPassword && <p className="text-xs text-danger mt-1">{errors.currentPassword.message}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">New Password</label>
            <input
              type="password"
              {...register('newPassword')}
              className="w-full h-10 px-3 rounded-md border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            {errors.newPassword && <p className="text-xs text-danger mt-1">{errors.newPassword.message}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Confirm Password</label>
            <input
              type="password"
              {...register('confirmPassword')}
              className="w-full h-10 px-3 rounded-md border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            {errors.confirmPassword && <p className="text-xs text-danger mt-1">{errors.confirmPassword.message}</p>}
          </div>

          <button
            type="submit"
            disabled={changePasswordMutation.isPending}
            className="h-10 px-4 rounded-md bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
          >
            {changePasswordMutation.isPending && <Loader2 className="w-4 h-4 animate-spin" />}
            Update Password
          </button>

          {changePasswordMutation.isError && (
            <p className="text-sm text-danger">Failed to change password. Please try again.</p>
          )}
        </form>
      </div>

      {/* Active Sessions */}
      <div className="bg-white rounded-lg shadow-sm p-6 border border-gray-200">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-heading-md font-semibold text-gray-900">Active Sessions</h2>
          <button
            onClick={handleRevokeAllSessions}
            disabled={revokeAllMutation.isPending || !sessions || sessions.length === 0}
            className="h-9 px-3 rounded-md border border-gray-300 bg-white text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:text-gray-400 disabled:cursor-not-allowed transition-colors"
          >
            Sign Out All Devices
          </button>
        </div>

        {sessionsLoading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="w-5 h-5 animate-spin text-gray-400" />
          </div>
        ) : !sessions || sessions.length === 0 ? (
          <p className="text-body-md text-gray-500">No active sessions.</p>
        ) : (
          <div className="space-y-2 max-w-2xl">
            {sessions.map((session) => (
              <div key={session.id} className="flex items-center justify-between p-3 rounded-md border border-gray-200 hover:bg-gray-50 transition-colors">
                <div className="flex-1">
                  <p className="text-sm font-medium text-gray-900">{session.userAgent || 'Unknown device'}</p>
                  <p className="text-xs text-gray-500">
                    Last used: {new Date(session.lastUsedAt).toLocaleString('en-GB')}
                  </p>
                </div>
                <button
                  onClick={() => handleRevokeSession(session.id)}
                  disabled={revokeSessionMutation.isPending}
                  className="h-8 px-3 rounded-md border border-gray-300 bg-white text-label-sm text-gray-700 hover:bg-gray-50 disabled:text-gray-400 disabled:cursor-not-allowed transition-colors flex items-center gap-1.5"
                >
                  {revokeSessionMutation.isPending ? (
                    <Loader2 className="w-3 h-3 animate-spin" />
                  ) : (
                    <LogOut className="w-3 h-3" />
                  )}
                  Revoke
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* MFA Info */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-6">
        <div className="flex gap-3">
          <Lock className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
          <div>
            <h3 className="font-semibold text-gray-900 mb-1">Two-Factor Authentication</h3>
            <p className="text-sm text-gray-600">
              Your administrator can require MFA for your account. When enabled, you'll be prompted for a code from your authenticator app during login.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
