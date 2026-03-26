import { useEffect } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import type { WebhookEndpoint } from '../types/types'
import { WEBHOOK_EVENT_OPTIONS, webhookFormSchema, type WebhookFormValues } from '../schema'

interface WebhookFormModalProps {
  isOpen: boolean
  mode: 'create' | 'edit'
  initialWebhook?: WebhookEndpoint
  isSubmitting: boolean
  submitError?: string
  onClose: () => void
  onSubmit: (values: WebhookFormValues) => Promise<void>
}

function toDefaultValues(mode: 'create' | 'edit', initialWebhook?: WebhookEndpoint): WebhookFormValues {
  return {
    mode,
    name: initialWebhook?.name ?? '',
    description: initialWebhook?.description ?? '',
    url: initialWebhook?.url ?? '',
    secret: '',
    events: initialWebhook?.events ?? [],
    status: initialWebhook?.status === 'inactive' ? 'inactive' : 'active',
    maxRetries: initialWebhook?.maxRetries ?? 3,
    retryBackoffMultiplier: initialWebhook?.retryBackoffMultiplier ?? 2,
  }
}

export default function WebhookFormModal({
  isOpen,
  mode,
  initialWebhook,
  isSubmitting,
  submitError,
  onClose,
  onSubmit,
}: WebhookFormModalProps) {
  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors },
  } = useForm<WebhookFormValues>({
    resolver: zodResolver(webhookFormSchema),
    defaultValues: toDefaultValues(mode, initialWebhook),
  })

  useEffect(() => {
    reset(toDefaultValues(mode, initialWebhook))
  }, [mode, initialWebhook, reset])

  if (!isOpen) return null

  const selectedEvents = (watch('events') ?? []) as string[]

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-900/40">
      <div className="w-full max-w-2xl rounded-card bg-white shadow-level-2">
        <form
          onSubmit={handleSubmit(async (values) => {
            await onSubmit(values)
          })}
        >
          <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
            <h3 className="text-heading-sm font-semibold text-gray-900">
              {mode === 'create' ? 'Add Webhook Endpoint' : 'Edit Webhook Endpoint'}
            </h3>
            <button
              type="button"
              onClick={onClose}
              className="h-8 px-3 rounded-btn border border-gray-300 bg-white text-label-sm text-gray-700 hover:bg-gray-50"
            >
              Close
            </button>
          </div>

          <div className="p-5 space-y-4">
            <input type="hidden" {...register('mode')} value={mode} />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <label className="block">
                <span className="text-label-sm font-medium text-gray-700">Name</span>
                <input
                  {...register('name')}
                  placeholder="ERP Sync Endpoint"
                  className="mt-1 h-10 w-full rounded-btn border border-gray-300 px-3 text-body-sm text-gray-900"
                />
                {errors.name && <p className="text-label-sm text-danger mt-1">{errors.name.message}</p>}
              </label>

              <label className="block">
                <span className="text-label-sm font-medium text-gray-700">Status</span>
                <select
                  {...register('status')}
                  className="mt-1 h-10 w-full rounded-btn border border-gray-300 px-3 text-body-sm text-gray-900"
                >
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
              </label>
            </div>

            <label className="block">
              <span className="text-label-sm font-medium text-gray-700">Endpoint URL</span>
              <input
                {...register('url')}
                placeholder="https://example.com/webhooks/inventory"
                className="mt-1 h-10 w-full rounded-btn border border-gray-300 px-3 text-body-sm text-gray-900"
              />
              {errors.url && <p className="text-label-sm text-danger mt-1">{errors.url.message}</p>}
            </label>

            <label className="block">
              <span className="text-label-sm font-medium text-gray-700">Signing Secret</span>
              <input
                {...register('secret')}
                type="password"
                placeholder={mode === 'create' ? 'Required (min 8 chars)' : 'Optional: set to rotate secret'}
                className="mt-1 h-10 w-full rounded-btn border border-gray-300 px-3 text-body-sm text-gray-900"
              />
              {errors.secret && <p className="text-label-sm text-danger mt-1">{errors.secret.message}</p>}
            </label>

            <label className="block">
              <span className="text-label-sm font-medium text-gray-700">Description</span>
              <textarea
                {...register('description')}
                rows={3}
                placeholder="Optional description for this integration endpoint"
                className="mt-1 w-full rounded-btn border border-gray-300 p-3 text-body-sm text-gray-900"
              />
              {errors.description && <p className="text-label-sm text-danger mt-1">{errors.description.message}</p>}
            </label>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <label className="block">
                <span className="text-label-sm font-medium text-gray-700">Max Retries</span>
                <input
                  {...register('maxRetries')}
                  type="number"
                  min={0}
                  max={10}
                  className="mt-1 h-10 w-full rounded-btn border border-gray-300 px-3 text-body-sm text-gray-900 tabular-nums"
                />
                {errors.maxRetries && <p className="text-label-sm text-danger mt-1">{errors.maxRetries.message}</p>}
              </label>

              <label className="block">
                <span className="text-label-sm font-medium text-gray-700">Retry Backoff Multiplier</span>
                <input
                  {...register('retryBackoffMultiplier')}
                  type="number"
                  min={1}
                  max={5}
                  step={0.5}
                  className="mt-1 h-10 w-full rounded-btn border border-gray-300 px-3 text-body-sm text-gray-900 tabular-nums"
                />
                {errors.retryBackoffMultiplier && <p className="text-label-sm text-danger mt-1">{errors.retryBackoffMultiplier.message}</p>}
              </label>
            </div>

            <div>
              <p className="text-label-sm font-medium text-gray-700 mb-2">Events</p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {WEBHOOK_EVENT_OPTIONS.map((eventName) => {
                  const isChecked = selectedEvents.includes(eventName)
                  return (
                    <label key={eventName} className="flex items-center gap-2 rounded-btn border border-gray-200 px-3 py-2">
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={(e) => {
                          const next = e.target.checked
                            ? [...selectedEvents, eventName]
                            : selectedEvents.filter((event) => event !== eventName)
                          setValue('events', next, { shouldValidate: true, shouldDirty: true })
                        }}
                      />
                      <span className="text-label-sm font-mono text-gray-700">{eventName}</span>
                    </label>
                  )
                })}
              </div>
              {errors.events && <p className="text-label-sm text-danger mt-1">{errors.events.message}</p>}
            </div>

            {submitError ? <p className="text-label-sm text-danger">{submitError}</p> : null}
          </div>

          <div className="px-5 py-4 border-t border-gray-100 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="h-9 px-4 rounded-btn border border-gray-300 bg-white text-label-md font-medium text-gray-700 hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="h-9 px-4 rounded-btn bg-accent text-white text-label-md font-medium hover:bg-accent-hover disabled:opacity-60"
            >
              {isSubmitting ? 'Saving...' : mode === 'create' ? 'Create Endpoint' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
