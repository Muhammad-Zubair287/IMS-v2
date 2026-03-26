import { useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useNavigate } from '@tanstack/react-router'
import { Check, Copy } from 'lucide-react'
import LockedFeatureCard from '@/components/common/LockedFeatureCard/LockedFeatureCard'
import { useFeature } from '@/hooks/useFeature'
import { FEATURES } from '@/constants/features'
import { API_KEYS_SETTINGS_PATH, isApiKeysBackendEnabled } from '@/features/api-keys/constants'
import { createApiKeySchema, type CreateApiKeyForm } from '@/features/api-keys/schema'
import { useCreateApiKey } from '@/features/api-keys/hooks/useApiKeys'

const AVAILABLE_SCOPES = [
  'inventory:read',
  'inventory:write',
  'transactions:read',
  'transactions:write',
  'reports:read',
  'webhooks:read',
  'webhooks:write',
  'api_keys:manage',
]

export default function NewApiKeyPage() {
  const apiKeysBackendReady = isApiKeysBackendEnabled()
  const canUse = useFeature(FEATURES.CUSTOM_WEBHOOKS) && apiKeysBackendReady
  const navigate = useNavigate()
  const createMutation = useCreateApiKey()
  const [createdSecret, setCreatedSecret] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)

  const defaultValues = useMemo<CreateApiKeyForm>(() => ({
    name: '',
    scopes: ['inventory:read'],
    expiresAt: '',
    allowedIps: '',
  }), [])

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    watch,
    setValue,
  } = useForm<CreateApiKeyForm>({
    resolver: zodResolver(createApiKeySchema),
    defaultValues,
  })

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

  const selectedScopes = watch('scopes')

  function toggleScope(scope: string) {
    if (selectedScopes.includes(scope)) {
      setValue('scopes', selectedScopes.filter((s) => s !== scope), { shouldValidate: true })
    } else {
      setValue('scopes', [...selectedScopes, scope], { shouldValidate: true })
    }
  }

  async function onSubmit(values: CreateApiKeyForm) {
    const allowedIps = (values.allowedIps ?? '')
      .split(',')
      .map((part) => part.trim())
      .filter(Boolean)

    const result = await createMutation.mutateAsync({
      name: values.name,
      scopes: values.scopes,
      expiresAt: values.expiresAt || undefined,
      allowedIps: allowedIps.length > 0 ? allowedIps : undefined,
    })

    setCreatedSecret(result.plainTextKey)
    setCopied(false)
  }

  async function onCopySecret() {
    if (!createdSecret) return
    await navigator.clipboard.writeText(createdSecret)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  return (
    <div className="px-8 py-6 max-w-5xl mx-auto space-y-6">
      <div>
        <h1 className="text-display-sm font-bold text-gray-900">Create API Key</h1>
        <p className="text-body-md text-gray-500 mt-0.5">Generate a scoped key for programmatic access</p>
      </div>

      {createdSecret ? (
        <div className="bg-white rounded-card shadow-level-1 p-6 space-y-4">
          <p className="text-heading-sm font-semibold text-gray-900">API key created</p>
          <p className="text-body-md text-gray-500">Copy this value now. It will not be shown again.</p>
          <div className="flex items-center gap-2">
            <code className="flex-1 bg-gray-50 border border-gray-200 rounded-btn px-3 py-2 text-body-sm font-mono break-all">
              {createdSecret}
            </code>
            <button
              type="button"
              onClick={() => void onCopySecret()}
              className="h-9 px-3 rounded-btn border border-gray-300 bg-white text-label-md text-gray-700 hover:bg-gray-50 transition-colors inline-flex items-center gap-1.5"
            >
              {copied ? <Check className="w-4 h-4 text-success" /> : <Copy className="w-4 h-4" />}
              {copied ? 'Copied' : 'Copy'}
            </button>
          </div>
          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={() => navigate({ to: API_KEYS_SETTINGS_PATH })}
              className="h-10 px-4 rounded-btn bg-accent text-white text-label-md font-medium hover:bg-accent-hover transition-colors"
            >
              Back to API Keys
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} className="bg-white rounded-card shadow-level-1 p-6 space-y-5">
          <div>
            <label className="block text-label-md font-medium text-gray-700 mb-1">Key Name</label>
            <input
              {...register('name')}
              className="input-field"
              placeholder="e.g. Warehouse App Integration"
            />
            {errors.name && <p className="mt-1 text-label-sm text-danger">{errors.name.message}</p>}
          </div>

          <div>
            <label className="block text-label-md font-medium text-gray-700 mb-2">Scopes</label>
            <div className="grid grid-cols-2 gap-2">
              {AVAILABLE_SCOPES.map((scope) => {
                const checked = selectedScopes.includes(scope)
                return (
                  <button
                    key={scope}
                    type="button"
                    onClick={() => toggleScope(scope)}
                    className={[
                      'h-9 px-3 rounded-btn border text-label-sm text-left transition-colors',
                      checked ? 'border-accent bg-accent-tint text-accent-hover' : 'border-gray-300 bg-white text-gray-700 hover:bg-gray-50',
                    ].join(' ')}
                  >
                    {scope}
                  </button>
                )
              })}
            </div>
            {errors.scopes && <p className="mt-1 text-label-sm text-danger">{errors.scopes.message}</p>}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-label-md font-medium text-gray-700 mb-1">Expiry Date (optional)</label>
              <input type="date" {...register('expiresAt')} className="input-field" />
            </div>
            <div>
              <label className="block text-label-md font-medium text-gray-700 mb-1">Allowed IPs (optional)</label>
              <input
                {...register('allowedIps')}
                className="input-field"
                placeholder="203.0.113.10, 10.0.0.0/24"
              />
            </div>
          </div>

          {createMutation.isError && (
            <div className="rounded-card border border-danger/30 bg-danger-bg px-3 py-2 text-label-md text-danger">
              Failed to create API key. Please review input and try again.
            </div>
          )}

          <div className="flex items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => navigate({ to: API_KEYS_SETTINGS_PATH })}
              className="h-10 px-4 rounded-btn border border-gray-300 bg-white text-label-md text-gray-700 hover:bg-gray-50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || createMutation.isPending}
              className="h-10 px-4 rounded-btn bg-accent text-white text-label-md font-medium hover:bg-accent-hover transition-colors disabled:opacity-60"
            >
              Create Key
            </button>
          </div>
        </form>
      )}
    </div>
  )
}