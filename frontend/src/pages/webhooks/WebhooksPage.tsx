import { useState, type ReactNode } from 'react'
import { Webhook, Plus, Activity, AlertCircle, CheckCircle, XCircle, Code } from 'lucide-react'
import { useFeature } from '@/hooks/useFeature'
import { FEATURES } from '@/constants/features'
import LockedFeatureCard from '@/components/common/LockedFeatureCard/LockedFeatureCard'
import { useCreateWebhook, useUpdateWebhook, useWebhooks } from '@/features/webhooks/hooks/useWebhooks'
import WebhookFormModal from '@/features/webhooks/components/WebhookFormModal'
import type { WebhookFormValues } from '@/features/webhooks/schema'
import type { WebhookEndpoint, WebhookStatus } from '@/features/webhooks/types/types'

// ── Helpers ────────────────────────────────────────────────────────────────────

const STATUS_CONFIG: Record<WebhookStatus, { label: string; cls: string; icon: ReactNode }> = {
  active:   { label: 'Active',   cls: 'bg-success-bg text-success', icon: <CheckCircle className="w-3.5 h-3.5" /> },
  inactive: { label: 'Inactive', cls: 'bg-gray-100 text-gray-500',  icon: <XCircle className="w-3.5 h-3.5" />    },
  error:    { label: 'Error',    cls: 'bg-danger-bg text-danger',   icon: <AlertCircle className="w-3.5 h-3.5" /> },
  paused:   { label: 'Paused',   cls: 'bg-warning-bg text-warning', icon: <AlertCircle className="w-3.5 h-3.5" /> },
  failed:   { label: 'Failed',   cls: 'bg-danger-bg text-danger',   icon: <AlertCircle className="w-3.5 h-3.5" /> },
}

function SkeletonRow() {
  return (
    <tr className="animate-pulse">
      {Array.from({ length: 5 }).map((_, i) => (
        <td key={i} className="px-4 py-3"><div className="h-4 bg-gray-100 rounded" /></td>
      ))}
    </tr>
  )
}

function getSuccessRate(webhook: WebhookEndpoint): number {
  if (webhook.totalDeliveries === 0) return 100
  return Math.round((webhook.successfulDeliveries / webhook.totalDeliveries) * 100)
}

// ── Main page ──────────────────────────────────────────────────────────────────

export default function WebhooksPage() {
  const canUse = useFeature(FEATURES.CUSTOM_WEBHOOKS)
  const { data, isLoading, isError } = useWebhooks({ limit: 20 })
  const createMutation = useCreateWebhook()
  const updateMutation = useUpdateWebhook()
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [formMode, setFormMode] = useState<'create' | 'edit'>('create')
  const [editingWebhook, setEditingWebhook] = useState<WebhookEndpoint | undefined>(undefined)
  const [submitError, setSubmitError] = useState<string | undefined>(undefined)

  const webhooks = data?.webhooks ?? []

  function openCreateForm() {
    setSubmitError(undefined)
    setEditingWebhook(undefined)
    setFormMode('create')
    setIsFormOpen(true)
  }

  function openEditForm(webhook: WebhookEndpoint) {
    setSubmitError(undefined)
    setEditingWebhook(webhook)
    setFormMode('edit')
    setIsFormOpen(true)
  }

  function closeForm() {
    setIsFormOpen(false)
    setEditingWebhook(undefined)
    setSubmitError(undefined)
  }

  async function handleSubmit(values: WebhookFormValues) {
    setSubmitError(undefined)
    try {
      if (formMode === 'create') {
        await createMutation.mutateAsync({
          name: values.name,
          description: values.description || undefined,
          url: values.url,
          secret: values.secret ?? '',
          events: values.events,
          maxRetries: values.maxRetries,
          retryBackoffMultiplier: values.retryBackoffMultiplier,
        })
      } else if (editingWebhook) {
        await updateMutation.mutateAsync({
          id: editingWebhook.id,
          body: {
            name: values.name,
            description: values.description || undefined,
            url: values.url,
            secret: values.secret || undefined,
            events: values.events,
            status: values.status,
            maxRetries: values.maxRetries,
            retryBackoffMultiplier: values.retryBackoffMultiplier,
          },
        })
      }
      closeForm()
    } catch {
      setSubmitError('Unable to save webhook endpoint. Please review fields and try again.')
    }
  }

  const isSubmitting = createMutation.isPending || updateMutation.isPending

  if (!canUse) {
    return (
      <LockedFeatureCard
        feature="Custom Webhooks"
        requiredTier="enterprise"
        description="Send real-time inventory events to any HTTP endpoint — integrate with Slack, Zapier, or your own systems."
      />
    )
  }

  return (
    <div className="px-8 py-6 max-w-7xl mx-auto space-y-6">
      {/* ── Page header ── */}
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-display-sm font-bold text-gray-900">Webhooks</h1>
          <p className="text-body-md text-gray-500 mt-0.5">Send real-time inventory events to external HTTP endpoints</p>
        </div>
        <div className="flex items-center gap-3">
          <button className="h-10 px-4 rounded-btn border border-gray-300 bg-white text-label-md font-medium text-gray-700 hover:bg-gray-50 transition-colors flex items-center gap-2">
            <Code className="w-4 h-4" />
            View Docs
          </button>
          <button onClick={openCreateForm} className="h-10 px-4 rounded-btn bg-accent text-white text-label-md font-medium hover:bg-accent-hover transition-colors flex items-center gap-2">
            <Plus className="w-4 h-4" />
            Add Endpoint
          </button>
        </div>
      </div>

      {/* ── Summary cards ── */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        {[
          { label: 'Active Endpoints',  value: String(webhooks.filter((w) => w.status === 'active').length),  sub: 'receiving events' },
          { label: 'Failing Endpoints', value: String(webhooks.filter((w) => w.status === 'error' || w.status === 'failed').length), sub: 'needs attention'  },
          { label: 'Total Deliveries',  value: String(webhooks.reduce((sum, w) => sum + w.totalDeliveries, 0)),                             sub: 'all time'         },
          {
            label: 'Avg Success Rate',
            value: `${webhooks.length === 0 ? 0 : Math.round(webhooks.reduce((sum, w) => sum + getSuccessRate(w), 0) / webhooks.length)}%`,
            sub: 'all endpoints',
          },
        ].map((s) => (
          <div key={s.label} className="bg-white rounded-card shadow-level-1 px-5 py-4">
            <p className="text-label-md text-gray-500 uppercase tracking-wide">{s.label}</p>
            <p className="text-display-sm font-bold tabular-nums text-gray-900 mt-0.5">{s.value}</p>
            <p className="text-label-md text-gray-400 mt-0.5">{s.sub}</p>
          </div>
        ))}
      </div>

      {/* ── Endpoints table ── */}
      <div className="bg-white rounded-card shadow-level-1 overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-100 flex items-center gap-2">
          <Webhook className="w-4 h-4 text-gray-500" />
          <h2 className="text-heading-sm font-semibold text-gray-900">Endpoints</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-gray-100">
                <th className="px-4 py-3 text-label-md text-gray-500 font-semibold">URL</th>
                <th className="px-4 py-3 text-label-md text-gray-500 font-semibold">Events</th>
                <th className="px-4 py-3 text-label-md text-gray-500 font-semibold">Success Rate</th>
                <th className="px-4 py-3 text-label-md text-gray-500 font-semibold">Last Triggered</th>
                <th className="px-4 py-3 text-label-md text-gray-500 font-semibold">Status</th>
                <th className="px-4 py-3 text-label-md text-gray-500 font-semibold" />
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {isLoading
                ? Array.from({ length: 3 }).map((_, i) => <SkeletonRow key={i} />)
                : isError
                ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-16 text-center">
                      <p className="text-body-md text-danger">Failed to load webhook endpoints. Please try again.</p>
                    </td>
                  </tr>
                )
                : webhooks.length === 0
                ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-16 text-center">
                      <div className="flex flex-col items-center gap-3">
                        <Webhook className="w-10 h-10 text-gray-300" />
                        <p className="text-body-md text-gray-500">No endpoints configured. Add your first endpoint to start receiving events.</p>
                      </div>
                    </td>
                  </tr>
                )
                : webhooks.map((w) => {
                  const cfg = STATUS_CONFIG[w.status] ?? STATUS_CONFIG.error
                  const successRate = getSuccessRate(w)
                  return (
                    <tr key={w.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <Activity className="w-3.5 h-3.5 text-gray-400 flex-shrink-0" />
                          <span className="text-body-sm font-mono text-gray-900 truncate max-w-sm">{w.url}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-1">
                          {w.events.map((e) => (
                            <span key={e} className="px-1.5 py-0.5 rounded-tag bg-gray-100 text-label-sm text-gray-600 font-mono">
                              {e}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`text-body-sm font-semibold tabular-nums ${successRate >= 90 ? 'text-success' : successRate >= 70 ? 'text-warning' : 'text-danger'}`}>
                          {successRate}%
                        </span>
                      </td>
                      <td className="px-4 py-3 text-body-sm text-gray-500">{w.lastDeliveredAt ?? '—'}</td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-chip text-label-sm font-medium ${cfg.cls}`}>
                          {cfg.icon}
                          {cfg.label}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button onClick={() => openEditForm(w)} className="h-7 px-3 rounded-btn border border-gray-300 bg-white text-label-sm text-gray-700 hover:bg-gray-50 transition-colors">
                          Edit
                        </button>
                      </td>
                    </tr>
                  )
                })
              }
            </tbody>
          </table>
        </div>
      </div>

      <WebhookFormModal
        isOpen={isFormOpen}
        mode={formMode}
        initialWebhook={editingWebhook}
        isSubmitting={isSubmitting}
        submitError={submitError}
        onClose={closeForm}
        onSubmit={handleSubmit}
      />
    </div>
  )
}
