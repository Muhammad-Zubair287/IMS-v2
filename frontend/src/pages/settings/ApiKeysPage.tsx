import { useState } from 'react'
import { KeyRound, RefreshCcw, ShieldX, Copy, Check } from 'lucide-react'
import { Link } from '@tanstack/react-router'
import LockedFeatureCard from '@/components/common/LockedFeatureCard/LockedFeatureCard'
import { useFeature } from '@/hooks/useFeature'
import { FEATURES } from '@/constants/features'
import { API_KEYS_SETTINGS_PATH, isApiKeysBackendEnabled } from '@/features/api-keys/constants'
import {
  useApiKeys,
  useRevokeApiKey,
  useRotateApiKey,
} from '@/features/api-keys/hooks/useApiKeys'

export default function ApiKeysPage() {
  const apiKeysBackendReady = isApiKeysBackendEnabled()
  const canUse = useFeature(FEATURES.CUSTOM_WEBHOOKS) && apiKeysBackendReady
  const { data, isLoading, isError, refetch } = useApiKeys({}, canUse)
  const revokeMutation = useRevokeApiKey()
  const rotateMutation = useRotateApiKey()

  const [revealedSecret, setRevealedSecret] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)

  if (!canUse) {
    return (
      <LockedFeatureCard
        feature="Public API Keys"
        requiredTier="enterprise"
        description={
          apiKeysBackendReady
            ? 'Create and manage API keys to integrate IMS with your internal and third-party systems securely.'
            : 'API Keys are not enabled in this environment yet. Enable VITE_ENABLE_API_KEYS=true after backend route setup.'
        }
      />
    )
  }

  const keys = data ?? []

  async function onRotate(id: string) {
    const result = await rotateMutation.mutateAsync(id)
    setRevealedSecret(result.plainTextKey)
    setCopied(false)
  }

  async function onRevoke(id: string) {
    await revokeMutation.mutateAsync(id)
  }

  async function onCopySecret() {
    if (!revealedSecret) return
    await navigator.clipboard.writeText(revealedSecret)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  return (
    <div className="px-8 py-6 max-w-7xl mx-auto space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-display-sm font-bold text-gray-900">API Keys</h1>
          <p className="text-body-md text-gray-500 mt-0.5">Create scoped keys for secure API access</p>
        </div>
        <Link
          to={`${API_KEYS_SETTINGS_PATH}/new`}
          className="h-10 px-4 rounded-btn bg-accent text-white text-label-md font-medium hover:bg-accent-hover transition-colors inline-flex items-center gap-2"
        >
          <KeyRound className="w-4 h-4" />
          New API Key
        </Link>
      </div>

      {revealedSecret && (
        <div className="bg-warning-bg border border-warning/30 rounded-card p-4">
          <p className="text-label-md font-semibold text-gray-900">New key value (shown once)</p>
          <p className="text-body-sm text-gray-600 mt-1">Store this value now. It cannot be retrieved later.</p>
          <div className="mt-3 flex items-center gap-2">
            <code className="flex-1 bg-white border border-gray-200 rounded-btn px-3 py-2 text-body-sm text-gray-900 font-mono break-all">
              {revealedSecret}
            </code>
            <button
              type="button"
              onClick={() => void onCopySecret()}
              className="h-9 px-3 rounded-btn border border-gray-300 bg-white text-label-md text-gray-700 hover:bg-gray-50 transition-colors inline-flex items-center gap-1.5"
            >
              {copied ? <Check className="w-4 h-4 text-success" /> : <Copy className="w-4 h-4" />}
              {copied ? 'Copied' : 'Copy'}
            </button>
            <button
              type="button"
              onClick={() => setRevealedSecret(null)}
              className="h-9 px-3 rounded-btn border border-gray-300 bg-white text-label-md text-gray-700 hover:bg-gray-50 transition-colors"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      <div className="bg-white rounded-card shadow-level-1 overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-100">
          <h2 className="text-heading-sm font-semibold text-gray-900">Active Keys</h2>
        </div>

        {isLoading ? (
          <div className="px-5 py-10 text-body-md text-gray-500">Loading API keys...</div>
        ) : isError ? (
          <div className="px-5 py-10 text-center">
            <p className="text-body-md text-danger">Failed to load API keys.</p>
            <button
              type="button"
              onClick={() => void refetch()}
              className="mt-3 h-9 px-4 rounded-btn bg-accent text-white text-label-md font-medium hover:bg-accent-hover"
            >
              Retry
            </button>
          </div>
        ) : keys.length === 0 ? (
          <div className="px-5 py-14 text-center">
            <p className="text-heading-sm font-semibold text-gray-900">No API keys yet</p>
            <p className="text-body-md text-gray-500 mt-1">Create your first key to start integrating via API.</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {keys.map((key) => (
              <div key={key.id} className="px-5 py-4 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-body-md font-semibold text-gray-900 truncate">{key.name}</p>
                  <p className="text-label-md text-gray-500 mt-0.5">
                    Scopes: {key.scopes.join(', ') || '—'}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className={[
                    'px-2 py-0.5 rounded-chip text-label-sm font-medium',
                    key.status === 'active' ? 'bg-success-bg text-success' :
                    key.status === 'revoked' ? 'bg-danger-bg text-danger' :
                    'bg-warning-bg text-warning',
                  ].join(' ')}>
                    {key.status}
                  </span>
                  <button
                    type="button"
                    onClick={() => void onRotate(key.id)}
                    disabled={rotateMutation.isPending}
                    className="h-8 px-3 rounded-btn border border-gray-300 bg-white text-label-sm text-gray-700 hover:bg-gray-50 transition-colors inline-flex items-center gap-1.5"
                  >
                    <RefreshCcw className="w-3.5 h-3.5" />
                    Rotate
                  </button>
                  <button
                    type="button"
                    onClick={() => void onRevoke(key.id)}
                    disabled={revokeMutation.isPending || key.status !== 'active'}
                    className="h-8 px-3 rounded-btn border border-danger/30 bg-white text-label-sm text-danger hover:bg-danger-bg transition-colors inline-flex items-center gap-1.5 disabled:opacity-50"
                  >
                    <ShieldX className="w-3.5 h-3.5" />
                    Revoke
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}