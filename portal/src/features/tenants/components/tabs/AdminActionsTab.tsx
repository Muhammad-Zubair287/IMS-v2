import { useState } from 'react'
import { AlertTriangle, ShieldOff, ShieldCheck, RefreshCw, Trash2 } from 'lucide-react'
import type { Tenant } from '@/types'
import { useSuspendTenant, useExtendTrial, useOverridePlan, useStartImpersonation, useEndImpersonation } from '../../hooks/useTenants'
import { ImpersonationBanner } from '../ImpersonationBanner'
import { cn } from '@/lib/utils'

interface Props {
  tenant: Tenant
}

interface ConfirmModalProps {
  title: string
  description: string
  confirmLabel: string
  danger?: boolean
  extraFields?: React.ReactNode
  onConfirm: (reason: string) => void
  onCancel: () => void
  isLoading: boolean
}

function ConfirmModal({
  title,
  description,
  confirmLabel,
  danger = false,
  extraFields,
  onConfirm,
  onCancel,
  isLoading,
}: ConfirmModalProps) {
  const [reason, setReason] = useState('')

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-md p-6">
        <div className="flex items-start gap-3 mb-4">
          <div className={`h-9 w-9 rounded-lg flex items-center justify-center shrink-0 ${danger ? 'bg-red-100' : 'bg-amber-100'}`}>
            <AlertTriangle className={`h-5 w-5 ${danger ? 'text-red-600' : 'text-amber-600'}`} />
          </div>
          <div>
            <h3 className="font-semibold text-gray-900">{title}</h3>
            <p className="text-sm text-gray-500 mt-1">{description}</p>
          </div>
        </div>

        {extraFields}

        <div className="mt-4">
          <label className="block text-sm font-medium text-gray-700 mb-1.5">
            Reason <span className="text-red-500">*</span>
          </label>
          <textarea
            className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-accent"
            rows={3}
            placeholder="Explain why this action is being taken…"
            value={reason}
            onChange={e => setReason(e.target.value)}
          />
        </div>

        <div className="flex gap-3 mt-4">
          <button
            onClick={onCancel}
            className="flex-1 border border-gray-200 text-gray-700 py-2 rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={() => onConfirm(reason)}
            disabled={!reason.trim() || isLoading}
            className={cn(
              'flex-1 py-2 rounded-lg text-sm font-medium text-white transition-colors disabled:opacity-50',
              danger ? 'bg-red-600 hover:bg-red-700' : 'bg-accent hover:bg-accent-hover',
            )}
          >
            {isLoading ? 'Processing…' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}

type Modal =
  | 'suspend'
  | 'unsuspend'
  | 'extend_trial'
  | 'override_plan'
  | 'impersonate'
  | null

export function AdminActionsTab({ tenant }: Props) {
  const [modal, setModal] = useState<Modal>(null)
  const [trialDays, setTrialDays] = useState(14)
  const [newTier, setNewTier] = useState<string>(tenant.tier)
  const [impersonationToken, setImpersonationToken] = useState<string | null>(null)
  const [impersonationExpiry, setImpersonationExpiry] = useState<string | null>(null)
  const [impersonationSessionId, setImpersonationSessionId] = useState<string | null>(null)
  const [impersonationRole, setImpersonationRole] = useState<'admin' | 'manager' | 'staff' | 'viewer'>('viewer')
  const [impersonationNotes, setImpersonationNotes] = useState('')

  const suspendMutation = useSuspendTenant()
  const extendTrialMutation = useExtendTrial()
  const overridePlanMutation = useOverridePlan()
  const startImpersonationMutation = useStartImpersonation()
  const endImpersonationMutation = useEndImpersonation()

  const isSuspended = tenant.status === 'suspended'

  const handleSuspend = async (reason: string) => {
    await suspendMutation.mutateAsync({ tenantId: tenant._id, status: 'suspended', reason })
    setModal(null)
  }

  const handleUnsuspend = async (reason: string) => {
    await suspendMutation.mutateAsync({ tenantId: tenant._id, status: 'active', reason })
    setModal(null)
  }

  const handleExtendTrial = async (reason: string) => {
    await extendTrialMutation.mutateAsync({ tenantId: tenant._id, days: trialDays, reason })
    setModal(null)
  }

  const handleOverridePlan = async (reason: string) => {
    await overridePlanMutation.mutateAsync({ tenantId: tenant._id, tier: newTier, reason })
    setModal(null)
  }

  const handleImpersonate = async (reason: string) => {
    const result = await startImpersonationMutation.mutateAsync({
      tenantId: tenant._id,
      role: impersonationRole,
      reason,
      reasonNotes: impersonationNotes || undefined,
    })

    setImpersonationToken(result.impersonationToken)
    setImpersonationExpiry(result.expiresAt)
    setImpersonationSessionId(result.sessionId ?? null)
    setImpersonationNotes('')
    setModal(null)
  }

  return (
    <>
      {/* Impersonation banner */}
      {impersonationToken && impersonationExpiry && (
        <ImpersonationBanner
          tenantName={tenant.name}
          expiresAt={impersonationExpiry}
          onExit={() => {
            const sessionId = impersonationSessionId
            if (sessionId) {
              void endImpersonationMutation.mutateAsync(sessionId)
            }
            setImpersonationToken(null)
            setImpersonationExpiry(null)
            setImpersonationSessionId(null)
          }}
        />
      )}

      <div className={cn('space-y-4', impersonationToken && 'mt-12')}>
        {/* Impersonation token box */}
        {impersonationToken && (
          <div className="bg-accent-light border border-accent/30 rounded-xl p-4">
            <p className="text-sm font-semibold text-accent mb-2">Impersonation Token (valid 1 hour)</p>
            <p className="text-xs text-gray-500 mb-2">Expires: {impersonationExpiry}</p>
            <code className="block text-xs text-gray-800 bg-white border border-gray-200 rounded-lg p-3 break-all font-mono">
              {impersonationToken}
            </code>
            <p className="text-xs text-gray-400 mt-2">
              Use this token as the Authorization Bearer header when calling the tenant API.
            </p>
          </div>
        )}

        {/* Actions grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {/* Impersonate */}
          <ActionCard
            icon={ShieldCheck}
            title="Impersonate Tenant"
            description="Start a time-boxed impersonation session. Reason and role are required."
            buttonLabel="Start Session"
            buttonColor="accent"
            onClick={() => setModal('impersonate')}
            isLoading={startImpersonationMutation.isPending}
          />

          {/* Suspend / Unsuspend */}
          {isSuspended ? (
            <ActionCard
              icon={ShieldCheck}
              title="Unsuspend Tenant"
              description="Re-enable this tenant's access. They will be notified."
              buttonLabel="Unsuspend"
              buttonColor="success"
              onClick={() => setModal('unsuspend')}
            />
          ) : (
            <ActionCard
              icon={ShieldOff}
              title="Suspend Tenant"
              description="Immediately revoke access. Users will see a suspension notice."
              buttonLabel="Suspend"
              buttonColor="danger"
              onClick={() => setModal('suspend')}
              danger
            />
          )}

          {/* Extend trial */}
          <ActionCard
            icon={RefreshCw}
            title="Extend Trial"
            description="Add additional days to this tenant's trial period."
            buttonLabel="Extend Trial"
            buttonColor="accent"
            onClick={() => setModal('extend_trial')}
          />

          {/* Override plan */}
          <ActionCard
            icon={RefreshCw}
            title="Override Plan"
            description="Change this tenant's subscription tier without going through Stripe."
            buttonLabel="Override Plan"
            buttonColor="accent"
            onClick={() => setModal('override_plan')}
          />

          {/* Terminate */}
          <ActionCard
            icon={Trash2}
            title="Terminate Tenant"
            description="Permanently terminate this tenant. This action cannot be undone."
            buttonLabel="Terminate"
            buttonColor="danger"
            onClick={() => setModal('suspend')}
            danger
          />
        </div>
      </div>

      {/* Modals */}
      {modal === 'suspend' && (
        <ConfirmModal
          title="Suspend Tenant"
          description={`Suspending "${tenant.name}" will revoke all user access immediately.`}
          confirmLabel="Suspend"
          danger
          onConfirm={handleSuspend}
          onCancel={() => setModal(null)}
          isLoading={suspendMutation.isPending}
        />
      )}

      {modal === 'unsuspend' && (
        <ConfirmModal
          title="Unsuspend Tenant"
          description={`Re-enable access for "${tenant.name}".`}
          confirmLabel="Unsuspend"
          onConfirm={handleUnsuspend}
          onCancel={() => setModal(null)}
          isLoading={suspendMutation.isPending}
        />
      )}

      {modal === 'extend_trial' && (
        <ConfirmModal
          title="Extend Trial"
          description={`Extend the trial period for "${tenant.name}".`}
          confirmLabel="Extend Trial"
          extraFields={
            <div className="mt-3">
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Days to add</label>
              <input
                type="number"
                min={1}
                max={90}
                value={trialDays}
                onChange={e => setTrialDays(Number(e.target.value))}
                className="w-24 rounded-lg border border-gray-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent"
              />
            </div>
          }
          onConfirm={handleExtendTrial}
          onCancel={() => setModal(null)}
          isLoading={extendTrialMutation.isPending}
        />
      )}

      {modal === 'override_plan' && (
        <ConfirmModal
          title="Override Subscription Plan"
          description={`Manually set the plan for "${tenant.name}". Stripe will not be updated.`}
          confirmLabel="Override Plan"
          extraFields={
            <div className="mt-3">
              <label className="block text-sm font-medium text-gray-700 mb-1.5">New tier</label>
              <select
                value={newTier}
                onChange={e => setNewTier(e.target.value)}
                className="rounded-lg border border-gray-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent"
              >
                <option value="starter">Starter</option>
                <option value="growth">Growth</option>
                <option value="enterprise">Enterprise</option>
              </select>
            </div>
          }
          onConfirm={handleOverridePlan}
          onCancel={() => setModal(null)}
          isLoading={overridePlanMutation.isPending}
        />
      )}

      {modal === 'impersonate' && (
        <ConfirmModal
          title="Start Impersonation Session"
          description={`This creates a 15-minute non-renewable session for "${tenant.name}".`}
          confirmLabel="Start Session"
          extraFields={
            <div className="mt-3 grid grid-cols-1 gap-3">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">Impersonation role</label>
                <select
                  value={impersonationRole}
                  onChange={(event) => setImpersonationRole(event.target.value as 'admin' | 'manager' | 'staff' | 'viewer')}
                  className="rounded-lg border border-gray-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent"
                >
                  <option value="admin">Admin</option>
                  <option value="manager">Manager</option>
                  <option value="staff">Staff</option>
                  <option value="viewer">Viewer (read-only)</option>
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">Internal notes (optional)</label>
                <textarea
                  value={impersonationNotes}
                  onChange={(event) => setImpersonationNotes(event.target.value)}
                  rows={2}
                  className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent"
                  placeholder="Additional context for audit trail"
                />
              </div>
            </div>
          }
          onConfirm={handleImpersonate}
          onCancel={() => setModal(null)}
          isLoading={startImpersonationMutation.isPending}
        />
      )}
    </>
  )
}

function ActionCard({
  icon: Icon,
  title,
  description,
  buttonLabel,
  buttonColor,
  onClick,
  isLoading = false,
  danger = false,
}: {
  icon: React.ElementType
  title: string
  description: string
  buttonLabel: string
  buttonColor: 'accent' | 'danger' | 'success'
  onClick: () => void
  isLoading?: boolean
  danger?: boolean
}) {
  const colorMap = {
    accent: 'bg-accent hover:bg-accent-hover text-white',
    danger: 'bg-red-600 hover:bg-red-700 text-white',
    success: 'bg-success hover:bg-green-700 text-white',
  }

  return (
    <div className={cn(
      'bg-white rounded-xl border shadow-card p-4 flex flex-col gap-3',
      danger ? 'border-red-100' : 'border-gray-100',
    )}>
      <div className="flex items-start gap-3">
        <div className={`h-8 w-8 rounded-lg flex items-center justify-center shrink-0 ${danger ? 'bg-red-50' : 'bg-accent-light'}`}>
          <Icon className={`h-4 w-4 ${danger ? 'text-red-500' : 'text-accent'}`} />
        </div>
        <div>
          <p className="text-sm font-semibold text-gray-900">{title}</p>
          <p className="text-xs text-gray-500 mt-0.5">{description}</p>
        </div>
      </div>
      <button
        onClick={onClick}
        disabled={isLoading}
        className={cn(
          'self-start text-xs font-medium px-3 py-1.5 rounded-lg transition-colors disabled:opacity-50',
          colorMap[buttonColor],
        )}
      >
        {isLoading ? 'Processing…' : buttonLabel}
      </button>
    </div>
  )
}
