import { useEffect, useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link } from '@tanstack/react-router'
import { useAuthStore } from '@/store/authStore'
import {
  useNotificationBroadcast,
  useNotificationDeliveryStats,
  useNotificationPreferences,
  useUpdateNotificationPreferences,
} from '@/features/notifications/hooks/useNotifications'
import {
  broadcastNotificationSchema,
  notificationPreferencesSchema,
  type BroadcastNotificationFormInput,
  type NotificationPreferencesFormInput,
} from '@/features/notifications/schema'

const CHANNEL_OPTIONS = [
  { key: 'inApp', label: 'In-app' },
  { key: 'email', label: 'Email' },
  { key: 'push', label: 'Push' },
  { key: 'sms', label: 'SMS' },
] as const

function parseMutedTypes(raw: string): string[] {
  return raw
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean)
}

export default function NotificationSettingsPage() {
  const role = useAuthStore((state) => state.user?.role)
  const isAdmin = role === 'admin'

  const [prefSaved, setPrefSaved] = useState(false)
  const [broadcastSent, setBroadcastSent] = useState(false)

  const {
    data: preferences,
    isLoading: prefsLoading,
    isError: prefsError,
    refetch: refetchPreferences,
  } = useNotificationPreferences()

  const updatePreferences = useUpdateNotificationPreferences()
  const broadcastMutation = useNotificationBroadcast()
  const {
    data: deliveryStats,
    isLoading: statsLoading,
    isError: statsError,
    refetch: refetchStats,
  } = useNotificationDeliveryStats(isAdmin)

  const preferenceDefaults = useMemo<NotificationPreferencesFormInput>(() => ({
    inAppEnabled: preferences?.inAppEnabled ?? true,
    emailEnabled: preferences?.emailEnabled ?? true,
    pushEnabled: preferences?.pushEnabled ?? false,
    smsEnabled: preferences?.smsEnabled ?? false,
    mutedTypesInput: (preferences?.mutedTypes ?? []).join(', '),
  }), [preferences])

  const {
    register: registerPrefs,
    handleSubmit: submitPrefs,
    reset: resetPrefs,
    formState: { errors: prefErrors, isSubmitting: isSubmittingPrefs },
  } = useForm<NotificationPreferencesFormInput>({
    resolver: zodResolver(notificationPreferencesSchema),
    defaultValues: preferenceDefaults,
  })

  useEffect(() => {
    resetPrefs(preferenceDefaults)
  }, [preferenceDefaults, resetPrefs])

  const {
    register: registerBroadcast,
    handleSubmit: submitBroadcast,
    formState: { errors: broadcastErrors, isSubmitting: isSubmittingBroadcast },
    watch,
    setValue,
    reset: resetBroadcast,
  } = useForm<BroadcastNotificationFormInput>({
    resolver: zodResolver(broadcastNotificationSchema),
    defaultValues: {
      type: 'system',
      severity: 'info',
      title: '',
      message: '',
      actionLabel: '',
      actionUrl: '',
      channels: ['inApp'],
    },
  })

  const selectedChannels = watch('channels')

  function toggleChannel(channel: (typeof CHANNEL_OPTIONS)[number]['key']) {
    const current = selectedChannels ?? []
    if (current.includes(channel)) {
      setValue('channels', current.filter((value) => value !== channel), { shouldValidate: true })
      return
    }
    setValue('channels', [...current, channel], { shouldValidate: true })
  }

  async function onSavePreferences(values: NotificationPreferencesFormInput) {
    setPrefSaved(false)
    await updatePreferences.mutateAsync({
      inAppEnabled: values.inAppEnabled,
      emailEnabled: values.emailEnabled,
      pushEnabled: values.pushEnabled,
      smsEnabled: values.smsEnabled,
      mutedTypes: parseMutedTypes(values.mutedTypesInput ?? ''),
    })
    setPrefSaved(true)
  }

  async function onSendBroadcast(values: BroadcastNotificationFormInput) {
    setBroadcastSent(false)
    await broadcastMutation.mutateAsync({
      type: values.type,
      severity: values.severity,
      title: values.title,
      message: values.message,
      channels: values.channels,
      ...(values.actionLabel ? { actionLabel: values.actionLabel } : {}),
      ...(values.actionUrl ? { actionUrl: values.actionUrl } : {}),
    })
    resetBroadcast({
      type: 'system',
      severity: values.severity,
      title: '',
      message: '',
      actionLabel: '',
      actionUrl: '',
      channels: ['inApp'],
    })
    setBroadcastSent(true)
  }

  return (
    <div className="px-8 py-6 max-w-7xl mx-auto space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-display-sm font-bold text-gray-900">Notification Settings</h1>
          <p className="text-body-md text-gray-500 mt-0.5">
            Configure channels and notification behavior for your account.
          </p>
        </div>
        <Link
          to="/notifications"
          className="h-10 px-4 rounded-btn border border-gray-300 bg-white text-label-md text-gray-700 hover:bg-gray-50 transition-colors inline-flex items-center"
        >
          Back to Notifications
        </Link>
      </div>

      <form onSubmit={submitPrefs(onSavePreferences)} className="bg-white rounded-card shadow-level-1 p-6 space-y-5">
        <div>
          <h2 className="text-heading-sm font-semibold text-gray-900">Channel Preferences</h2>
          <p className="text-body-md text-gray-500 mt-1">Control which channels should be used for your notifications.</p>
        </div>

        {prefsLoading ? <p className="text-body-md text-gray-500">Loading preferences...</p> : null}
        {prefsError ? (
          <div className="rounded-card border border-danger/30 bg-danger-bg px-3 py-2 text-label-md text-danger">
            Failed to load preferences.
            <button
              type="button"
              onClick={() => void refetchPreferences()}
              className="ml-2 underline"
            >
              Retry
            </button>
          </div>
        ) : null}

        <div className="grid grid-cols-2 gap-4">
          <label className="flex items-center gap-2 text-body-md text-gray-700">
            <input type="checkbox" {...registerPrefs('inAppEnabled')} className="h-4 w-4" />
            In-app notifications
          </label>
          <label className="flex items-center gap-2 text-body-md text-gray-700">
            <input type="checkbox" {...registerPrefs('emailEnabled')} className="h-4 w-4" />
            Email notifications
          </label>
          <label className="flex items-center gap-2 text-body-md text-gray-700">
            <input type="checkbox" {...registerPrefs('pushEnabled')} className="h-4 w-4" />
            Push notifications
          </label>
          <label className="flex items-center gap-2 text-body-md text-gray-700">
            <input type="checkbox" {...registerPrefs('smsEnabled')} className="h-4 w-4" />
            SMS notifications
          </label>
        </div>

        <div>
          <label className="block text-label-md font-medium text-gray-700 mb-1">Muted types (comma-separated)</label>
          <input
            {...registerPrefs('mutedTypesInput')}
            placeholder="stock.low, stock.out"
            className="input-field"
          />
          {prefErrors.mutedTypesInput ? (
            <p className="mt-1 text-label-sm text-danger">{prefErrors.mutedTypesInput.message}</p>
          ) : null}
        </div>

        {updatePreferences.isError ? (
          <div className="rounded-card border border-danger/30 bg-danger-bg px-3 py-2 text-label-md text-danger">
            Failed to save preferences. Please try again.
          </div>
        ) : null}

        {prefSaved ? (
          <div className="rounded-card border border-success/30 bg-success-bg px-3 py-2 text-label-md text-success">
            Preferences saved.
          </div>
        ) : null}

        <div className="flex items-center gap-3">
          <button
            type="submit"
            disabled={isSubmittingPrefs || isSubmittingPrefs || updatePreferences.isPending || prefsLoading}
            className="h-10 px-4 rounded-btn bg-accent text-white text-label-md font-medium hover:bg-accent-hover transition-colors disabled:opacity-60"
          >
            Save Preferences
          </button>
        </div>
      </form>

      <div className="bg-white rounded-card shadow-level-1 p-6 space-y-5">
        <div>
          <h2 className="text-heading-sm font-semibold text-gray-900">Admin Broadcast</h2>
          <p className="text-body-md text-gray-500 mt-1">Send announcements and inspect delivery metrics.</p>
        </div>

        {!isAdmin ? (
          <div className="rounded-card border border-gray-200 bg-gray-50 px-3 py-2 text-label-md text-gray-600">
            Only admins can send broadcasts and view delivery stats.
          </div>
        ) : (
          <>
            <form onSubmit={submitBroadcast(onSendBroadcast)} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-label-md font-medium text-gray-700 mb-1">Type</label>
                  <input {...registerBroadcast('type')} className="input-field" placeholder="system" />
                  {broadcastErrors.type ? <p className="mt-1 text-label-sm text-danger">{broadcastErrors.type.message}</p> : null}
                </div>
                <div>
                  <label className="block text-label-md font-medium text-gray-700 mb-1">Severity</label>
                  <select {...registerBroadcast('severity')} className="input-field">
                    <option value="info">Info</option>
                    <option value="warning">Warning</option>
                    <option value="error">Error</option>
                    <option value="success">Success</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-label-md font-medium text-gray-700 mb-1">Title</label>
                <input {...registerBroadcast('title')} className="input-field" placeholder="Scheduled maintenance" />
                {broadcastErrors.title ? <p className="mt-1 text-label-sm text-danger">{broadcastErrors.title.message}</p> : null}
              </div>

              <div>
                <label className="block text-label-md font-medium text-gray-700 mb-1">Message</label>
                <textarea
                  {...registerBroadcast('message')}
                  rows={4}
                  className="input-field"
                  placeholder="Service window starts at 23:00 UTC."
                />
                {broadcastErrors.message ? <p className="mt-1 text-label-sm text-danger">{broadcastErrors.message.message}</p> : null}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-label-md font-medium text-gray-700 mb-1">Action Label (optional)</label>
                  <input {...registerBroadcast('actionLabel')} className="input-field" placeholder="View details" />
                </div>
                <div>
                  <label className="block text-label-md font-medium text-gray-700 mb-1">Action URL (optional)</label>
                  <input {...registerBroadcast('actionUrl')} className="input-field" placeholder="https://..." />
                  {broadcastErrors.actionUrl ? <p className="mt-1 text-label-sm text-danger">{broadcastErrors.actionUrl.message}</p> : null}
                </div>
              </div>

              <div>
                <label className="block text-label-md font-medium text-gray-700 mb-2">Channels</label>
                <div className="flex flex-wrap gap-2">
                  {CHANNEL_OPTIONS.map((option) => {
                    const selected = (selectedChannels ?? []).includes(option.key)
                    return (
                      <button
                        key={option.key}
                        type="button"
                        onClick={() => toggleChannel(option.key)}
                        className={[
                          'h-9 px-3 rounded-btn border text-label-sm transition-colors',
                          selected ? 'border-accent bg-accent-tint text-accent-hover' : 'border-gray-300 bg-white text-gray-700 hover:bg-gray-50',
                        ].join(' ')}
                      >
                        {option.label}
                      </button>
                    )
                  })}
                </div>
                {broadcastErrors.channels ? <p className="mt-1 text-label-sm text-danger">{broadcastErrors.channels.message}</p> : null}
              </div>

              {broadcastMutation.isError ? (
                <div className="rounded-card border border-danger/30 bg-danger-bg px-3 py-2 text-label-md text-danger">
                  Failed to send broadcast.
                </div>
              ) : null}

              {broadcastSent ? (
                <div className="rounded-card border border-success/30 bg-success-bg px-3 py-2 text-label-md text-success">
                  Broadcast queued successfully.
                </div>
              ) : null}

              <div>
                <button
                  type="submit"
                  disabled={isSubmittingBroadcast || broadcastMutation.isPending}
                  className="h-10 px-4 rounded-btn bg-accent text-white text-label-md font-medium hover:bg-accent-hover transition-colors disabled:opacity-60"
                >
                  Send Broadcast
                </button>
              </div>
            </form>

            <div className="pt-3 border-t border-gray-100 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-label-lg font-semibold text-gray-900">Delivery Stats</h3>
                <button
                  type="button"
                  onClick={() => void refetchStats()}
                  className="h-8 px-3 rounded-btn border border-gray-300 bg-white text-label-sm text-gray-700 hover:bg-gray-50 transition-colors"
                >
                  Refresh
                </button>
              </div>

              {statsLoading ? <p className="text-body-md text-gray-500">Loading delivery stats...</p> : null}
              {statsError ? (
                <p className="text-body-md text-danger">Failed to load delivery stats.</p>
              ) : null}

              {!statsLoading && !statsError && deliveryStats ? (
                <div className="grid grid-cols-4 gap-3">
                  <div className="rounded-card border border-gray-200 p-3 bg-white">
                    <p className="text-label-sm text-gray-500">Total</p>
                    <p className="text-heading-sm tabular-nums text-gray-900">{deliveryStats.totals.total}</p>
                  </div>
                  <div className="rounded-card border border-gray-200 p-3 bg-success-bg">
                    <p className="text-label-sm text-gray-500">Delivered</p>
                    <p className="text-heading-sm tabular-nums text-success">{deliveryStats.totals.delivered}</p>
                  </div>
                  <div className="rounded-card border border-gray-200 p-3 bg-warning-bg">
                    <p className="text-label-sm text-gray-500">Pending</p>
                    <p className="text-heading-sm tabular-nums text-warning">{deliveryStats.totals.pending}</p>
                  </div>
                  <div className="rounded-card border border-gray-200 p-3 bg-danger-bg">
                    <p className="text-label-sm text-gray-500">Failed</p>
                    <p className="text-heading-sm tabular-nums text-danger">{deliveryStats.totals.failed}</p>
                  </div>
                </div>
              ) : null}
            </div>
          </>
        )}
      </div>
    </div>
  )
}
