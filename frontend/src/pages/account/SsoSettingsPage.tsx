import { useEffect, useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { AlertCircle, Check, Loader2 } from 'lucide-react'
import { useFeature } from '@/hooks/useFeature'
import { LockedFeatureCard } from '@/components/common/LockedFeatureCard'
import type { Feature } from '@/constants/features'
import { useSsoConfig, useTestSsoConfig, useUpdateSsoConfig } from '@/features/account/hooks/useSsoSettings'
import { ssoConfigSchema } from '@/features/account/schema/sso.schema'
import type { SsoFormInput } from '@/features/account/schema/sso.schema'

export default function SsoSettingsPage() {
  const canUseSso = useFeature('sso' as Feature)
  const [successMessage, setSuccessMessage] = useState('')
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null)
  const { data: ssoConfig, isLoading, error } = useSsoConfig()
  const updateMutation = useUpdateSsoConfig()
  const testMutation = useTestSsoConfig()

  const origin = useMemo(() => window.location.origin, [])

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<SsoFormInput>({
    resolver: zodResolver(ssoConfigSchema),
    defaultValues: {
      protocol: 'saml',
      provider: 'custom',
      entityId: origin,
      acsUrl: `${origin}/auth/sso/callback`,
      ssoUrl: '',
      sloUrl: '',
      certificateOrSecret: '',
      jitProvisioning: true,
      forceSso: false,
      mfaFromIdp: false,
    },
  })

  useEffect(() => {
    if (ssoConfig) {
      reset({
        protocol: ssoConfig.protocol,
        provider: ssoConfig.provider,
        entityId: ssoConfig.entityId,
        acsUrl: ssoConfig.acsUrl,
        ssoUrl: ssoConfig.ssoUrl,
        sloUrl: ssoConfig.sloUrl ?? '',
        certificateOrSecret:
          ssoConfig.protocol === 'saml' ? (ssoConfig.certificate ?? '') : '',
        jitProvisioning: ssoConfig.jitProvisioning ?? true,
        forceSso: ssoConfig.forceSso ?? false,
        mfaFromIdp: ssoConfig.mfaFromIdp ?? false,
      })
    }
  }, [reset, ssoConfig])

  if (!canUseSso) {
    return (
      <div className="px-8 py-6 max-w-7xl mx-auto">
        <h1 className="text-display-sm font-bold text-gray-900 mb-6">Single Sign-On (SSO)</h1>
        <LockedFeatureCard
          feature="sso"
          requiredTier="enterprise"
          description="Configure SAML/OIDC single sign-on for your team to use their corporate identity provider."
        />
      </div>
    )
  }

  async function onSubmit(data: SsoFormInput) {
    try {
      await updateMutation.mutateAsync({
        protocol: data.protocol,
        provider: data.provider,
        entityId: data.entityId,
        acsUrl: data.acsUrl,
        ssoUrl: data.ssoUrl,
        sloUrl: data.sloUrl || undefined,
        certificate: data.protocol === 'saml' ? data.certificateOrSecret : undefined,
        clientSecret: data.protocol === 'oidc' ? data.certificateOrSecret : undefined,
        jitProvisioning: data.jitProvisioning ?? true,
        forceSso: data.forceSso ?? false,
        mfaFromIdp: data.mfaFromIdp ?? false,
      })
      setSuccessMessage('SSO configuration saved successfully')
      setTimeout(() => setSuccessMessage(''), 5000)
    } catch (err) {
      console.error('Failed to save SSO config:', err)
    }
  }

  async function handleTestConnection() {
    try {
      const result = await testMutation.mutateAsync({
        email: 'sso-test@example.com',
        name: 'SSO Test User',
        ssoSubject: 'sso-connection-test',
      })
      setTestResult({ success: result.ok, message: result.message })
    } catch (err) {
      setTestResult({ success: false, message: 'Connection failed' })
    }
  }

  if (isLoading) {
    return (
      <div className="px-8 py-6 max-w-7xl mx-auto">
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-6 h-6 animate-spin text-gray-400" />
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="px-8 py-6 max-w-7xl mx-auto">
        <div className="flex items-center gap-2 p-4 rounded-lg bg-danger-bg text-danger">
          <AlertCircle className="w-5 h-5" />
          <span>Failed to load SSO configuration. Please try again.</span>
        </div>
      </div>
    )
  }

  return (
    <div className="px-8 py-6 max-w-7xl mx-auto space-y-8">
      {/* Page header */}
      <div>
        <h1 className="text-display-sm font-bold text-gray-900">Single Sign-On Settings</h1>
        <p className="text-body-md text-gray-500 mt-0.5">Configure SAML and OIDC authentication for your organization</p>
      </div>

      {successMessage && (
        <div className="flex gap-2 p-3 rounded-md bg-success-bg text-success">
          <Check className="w-4 h-4 flex-shrink-0 mt-0.5" />
          <p className="text-sm">{successMessage}</p>
        </div>
      )}

      {/* SSO Config Form */}
      <div className="bg-white rounded-lg shadow-sm p-6 border border-gray-200 max-w-2xl">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Protocol</label>
            <select
              {...register('protocol')}
              className="w-full h-10 px-3 rounded-md border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">Select protocol</option>
              <option value="saml">SAML 2.0</option>
              <option value="oidc">OpenID Connect</option>
            </select>
            {errors.protocol && <p className="text-xs text-danger mt-1">{errors.protocol.message}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Provider</label>
            <select
              {...register('provider')}
              className="w-full h-10 px-3 rounded-md border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="custom">Custom</option>
              <option value="okta">Okta</option>
              <option value="azure_ad">Azure AD</option>
              <option value="google">Google Workspace</option>
              <option value="auth0">Auth0</option>
              <option value="ping">Ping Identity</option>
            </select>
            {errors.provider && <p className="text-xs text-danger mt-1">{errors.provider.message}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">SSO URL</label>
            <input
              type="url"
              placeholder="https://idp.example.com/sso"
              {...register('ssoUrl')}
              className="w-full h-10 px-3 rounded-md border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            {errors.ssoUrl && <p className="text-xs text-danger mt-1">{errors.ssoUrl.message}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Entity ID</label>
            <input
              type="text"
              {...register('entityId')}
              className="w-full h-10 px-3 rounded-md border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            {errors.entityId && <p className="text-xs text-danger mt-1">{errors.entityId.message}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">ACS URL</label>
            <input
              type="url"
              {...register('acsUrl')}
              className="w-full h-10 px-3 rounded-md border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            {errors.acsUrl && <p className="text-xs text-danger mt-1">{errors.acsUrl.message}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">SLO URL (Optional)</label>
            <input
              type="url"
              placeholder="https://idp.example.com/slo"
              {...register('sloUrl')}
              className="w-full h-10 px-3 rounded-md border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            {errors.sloUrl && <p className="text-xs text-danger mt-1">{errors.sloUrl.message}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Certificate / Client Secret</label>
            <textarea
              placeholder="Paste your SAML certificate or OIDC client secret"
              {...register('certificateOrSecret')}
              className="w-full px-3 py-2 rounded-md border border-gray-300 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-500 min-h-24"
            />
            {errors.certificateOrSecret && <p className="text-xs text-danger mt-1">{errors.certificateOrSecret.message}</p>}
          </div>

          <div className="space-y-2">
            <label className="flex items-center gap-2">
              <input type="checkbox" {...register('jitProvisioning')} className="w-4 h-4 rounded" />
              <span className="text-sm text-gray-700">Enable Just-In-Time Provisioning</span>
            </label>
            <p className="text-xs text-gray-500 ml-6">Automatically create user accounts on first login</p>
          </div>

          <div className="space-y-2">
            <label className="flex items-center gap-2">
              <input type="checkbox" {...register('forceSso')} className="w-4 h-4 rounded" />
              <span className="text-sm text-gray-700">Require SSO for all users</span>
            </label>
            <p className="text-xs text-gray-500 ml-6">Disable password-based login for your organization</p>
          </div>

          <div className="space-y-2">
            <label className="flex items-center gap-2">
              <input type="checkbox" {...register('mfaFromIdp')} className="w-4 h-4 rounded" />
              <span className="text-sm text-gray-700">Trust MFA from identity provider</span>
            </label>
            <p className="text-xs text-gray-500 ml-6">Use IdP-provided MFA context for authentication assurance</p>
          </div>

          <div className="flex gap-3 pt-4 border-t border-gray-200">
            <button
              type="button"
              onClick={handleTestConnection}
              disabled={testMutation.isPending}
              className="h-10 px-4 rounded-md border border-gray-300 bg-white text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors flex items-center gap-2"
            >
              {testMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Loader2 className="w-4 h-4" />}
              Test Connection
            </button>
            <button
              type="submit"
              disabled={updateMutation.isPending}
              className="h-10 px-4 rounded-md bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 transition-colors"
            >
              {updateMutation.isPending ? 'Saving...' : 'Save Configuration'}
            </button>
          </div>
        </form>

        {testResult && (
          <div className={`mt-4 flex gap-2 p-3 rounded-md ${testResult.success ? 'bg-success-bg text-success' : 'bg-danger-bg text-danger'}`}>
            {testResult.success ? <Check className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
            <p className="text-sm">{testResult.message}</p>
          </div>
        )}
      </div>

      {/* Info Box */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-6">
        <h3 className="font-semibold text-gray-900 mb-2">Metadata & Integration</h3>
        <p className="text-sm text-gray-600 mb-3">
          Provide your IdP with the following metadata to complete the integration:
        </p>
        <div className="space-y-2 text-sm text-gray-600 font-mono">
          <p>Assertion Consumer Service URL: https://app.example.com/auth/sso/callback</p>
          <p>Entity ID: https://app.example.com</p>
        </div>
      </div>
    </div>
  )
}
