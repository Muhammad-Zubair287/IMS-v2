import { useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import type { AxiosError } from 'axios'
import LockedFeatureCard from '@/components/common/LockedFeatureCard/LockedFeatureCard'
import { WHITE_LABEL_ENDPOINTS } from '@/constants/endpoints'
import {
  useActivateWhiteLabel,
  useDeactivateWhiteLabel,
  useDeleteWhiteLabelLogo,
  usePreviewWhiteLabel,
  useUpdateWhiteLabelConfig,
  useUploadWhiteLabelFavicon,
  useUploadWhiteLabelLoginBackground,
  useUploadWhiteLabelLogo,
  useWhiteLabelAccess,
  useWhiteLabelConfig,
  useWhiteLabelDomainStatus,
  useVerifyWhiteLabelEmailDomain,
} from '@/features/white-label/hooks/useWhiteLabel'
import { whiteLabelSchema, type WhiteLabelFormValues } from '@/features/white-label/schema'

function LoadingState() {
  return <p className="text-body-md text-gray-500">Loading white-label settings...</p>
}

function ErrorState({ message }: { message: string }) {
  return (
    <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-red-700 text-body-md">
      {message}
    </div>
  )
}

function toApiErrorMessage(error: unknown, fallback: string): string {
  const axiosError = error as AxiosError<{ error?: { code?: string; message?: string; ratio?: number; minimum?: number } }>
  const payload = axiosError?.response?.data?.error
  if (!payload?.message) return fallback

  if (payload.code === 'CONTRAST_TOO_LOW' && payload.ratio !== undefined && payload.minimum !== undefined) {
    return `${payload.message} (current ${payload.ratio}, required ${payload.minimum})`
  }

  return payload.message
}

const FILE_RULES = {
  logo: { allowedMimeTypes: ['image/png', 'image/webp', 'image/svg+xml'], maxBytes: 2 * 1024 * 1024 },
  darkLogo: { allowedMimeTypes: ['image/png', 'image/webp', 'image/svg+xml'], maxBytes: 2 * 1024 * 1024 },
  favicon: { allowedMimeTypes: ['image/png', 'image/x-icon'], maxBytes: 512 * 1024 },
  loginBackground: { allowedMimeTypes: ['image/png', 'image/jpeg', 'image/webp'], maxBytes: 5 * 1024 * 1024 },
} as const

type UploadSlot = keyof typeof FILE_RULES

function validateUploadFile(slot: UploadSlot, file: File): string | null {
  const rule = FILE_RULES[slot]
  if (!(rule.allowedMimeTypes as readonly string[]).includes(file.type)) {
    return `Invalid file type. Allowed: ${rule.allowedMimeTypes.join(', ')}`
  }
  if (file.size > rule.maxBytes) {
    return `File is too large. Max ${(rule.maxBytes / 1024 / 1024).toFixed(1)}MB allowed.`
  }
  return null
}

function refreshRuntimeThemeStylesheet() {
  if (typeof document === 'undefined') return
  const href = `${WHITE_LABEL_ENDPOINTS.THEME_CSS}?v=${Date.now()}`
  const existing = document.getElementById('ims-runtime-theme-css') as HTMLLinkElement | null
  if (existing) {
    existing.href = href
    return
  }
  const link = document.createElement('link')
  link.id = 'ims-runtime-theme-css'
  link.rel = 'stylesheet'
  link.href = href
  document.head.appendChild(link)
}

export default function WhiteLabelPage() {
  const [actionError, setActionError] = useState<string | null>(null)
  const access = useWhiteLabelAccess()
  const canLoadWhiteLabelConfig = access.hasFeature && access.hasAddOn
  const configQuery = useWhiteLabelConfig(canLoadWhiteLabelConfig)
  const domainStatusQuery = useWhiteLabelDomainStatus(canLoadWhiteLabelConfig)
  const updateMutation = useUpdateWhiteLabelConfig()
  const activateMutation = useActivateWhiteLabel()
  const deactivateMutation = useDeactivateWhiteLabel()
  const verifyEmailMutation = useVerifyWhiteLabelEmailDomain()
  const previewMutation = usePreviewWhiteLabel()
  const uploadLogoMutation = useUploadWhiteLabelLogo()
  const uploadDarkLogoMutation = useUploadWhiteLabelLogo()
  const uploadFaviconMutation = useUploadWhiteLabelFavicon()
  const uploadLoginBgMutation = useUploadWhiteLabelLoginBackground()
  const deleteLogoMutation = useDeleteWhiteLabelLogo()

  const defaultValues = useMemo<WhiteLabelFormValues>(() => {
    const config = configQuery.data?.config
    return {
      platformName: config?.platformName ?? '',
      supportEmail: config?.supportEmail ?? '',
      helpUrl: config?.helpUrl ?? '',
      logoUrl: config?.logoUrl ?? '',
      logoUrlDark: config?.logoUrlDark ?? '',
      faviconUrl: config?.faviconUrl ?? '',
      primaryColour: config?.primaryColour ?? '',
      primaryHoverColour: config?.primaryHoverColour ?? '',
      primaryTextOnColour: config?.primaryTextOnColour ?? '',
      loginBgColour: config?.loginBgColour ?? '',
      loginBgImageUrl: config?.loginBgImageUrl ?? '',
      loginTagline: config?.loginTagline ?? '',
      emailHeaderColour: config?.emailHeaderColour ?? '',
      emailFooterText: config?.emailFooterText ?? '',
      emailFromName: config?.emailFromName ?? '',
      emailFromAddress: config?.emailFromAddress ?? '',
      customDomain: config?.customDomain ?? '',
      hideStockraBranding: config?.hideStockraBranding ?? false,
      hideUpgradePrompts: config?.hideUpgradePrompts ?? false,
      customCss: config?.customCss ?? '',
    }
  }, [configQuery.data])

  const form = useForm<WhiteLabelFormValues>({
    resolver: zodResolver(whiteLabelSchema),
    values: defaultValues,
    mode: 'onChange',
  })

  const emailStatus = configQuery.data?.config.emailDomainStatus ?? 'not_configured'
  const domainStatus = domainStatusQuery.data?.status ?? 'not_configured'

  if (!access.canAccess) {
    return (
      <LockedFeatureCard
        feature="White Label"
        requiredTier="enterprise"
        description="Enable brand customization with enterprise white-label capability."
      />
    )
  }

  if (!access.hasAddOn) {
    return (
      <LockedFeatureCard
        feature="White Label Add-on"
        requiredTier="enterprise"
        description="White-label add-on is not active for this tenant. Ask your billing/platform admin to enable it."
      />
    )
  }

  if (configQuery.isLoading) {
    return <LoadingState />
  }

  if (configQuery.isError) {
    return <ErrorState message="Failed to load white-label settings. Please try again." />
  }

  return (
    <div className="px-8 py-6 max-w-7xl mx-auto space-y-6">
      <div>
        <h1 className="text-display-sm font-bold text-gray-900">White Label</h1>
        <p className="text-body-md text-gray-500 mt-0.5">
          Configure branding, theme, domain, and email sender settings.
        </p>
      </div>

      {!access.hasAddOn && (
        <div className="rounded-lg border border-amber-300 bg-amber-50 p-4 text-amber-800 text-body-md">
          White-label add-on is not currently active for this tenant. You can view settings, but activation may be blocked until billing add-on provisioning is complete.
        </div>
      )}

      <div className="bg-white shadow-sm rounded-lg border border-gray-200 p-6 space-y-3">
        <h2 className="text-title-md font-semibold text-gray-900">Domain Status</h2>
        {domainStatusQuery.isLoading ? (
          <p className="text-body-md text-gray-500">Checking domain status...</p>
        ) : domainStatusQuery.isError ? (
          <p className="text-body-md text-red-600">Unable to fetch domain status.</p>
        ) : (
          <div className="space-y-1">
            <p className="text-body-md text-gray-700">
              Status: <span className="font-semibold">{domainStatus}</span>
            </p>
            {domainStatusQuery.data?.message && (
              <p className="text-body-md text-gray-500">{domainStatusQuery.data.message}</p>
            )}
            {domainStatus === 'pending' && (
              <p className="text-body-md text-amber-700">DNS verification is pending. Status auto-refreshes every 10 seconds.</p>
            )}
            {domainStatusQuery.data?.requiredRecords && domainStatusQuery.data.requiredRecords.length > 0 && (
              <div className="rounded-md border border-gray-200 bg-gray-50 p-3 space-y-2">
                {domainStatusQuery.data.requiredRecords.map((record) => (
                  <p key={`${record.type}-${record.host}-${record.value}`} className="text-xs text-gray-700 font-mono break-all">
                    {record.type} {record.host} {record.value}
                  </p>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      <div className="bg-white shadow-sm rounded-lg border border-gray-200 p-6 space-y-3">
        <h2 className="text-title-md font-semibold text-gray-900">Email Sender Verification</h2>
        <p className="text-body-md text-gray-700">
          Status: <span className="font-semibold">{emailStatus}</span>
        </p>
        {emailStatus !== 'verified' && (
          <p className="text-body-md text-amber-700">
            Sender domain is not verified yet. System emails will use the default sender until verification succeeds.
          </p>
        )}
      </div>

      <form
        className="bg-white shadow-sm rounded-lg border border-gray-200 p-6 space-y-4"
        onSubmit={form.handleSubmit(async (values) => {
          setActionError(null)
          await updateMutation.mutateAsync(values)
          refreshRuntimeThemeStylesheet()
        })}
      >
        {actionError && <ErrorState message={actionError} />}

        {updateMutation.isError && (
          <ErrorState message={toApiErrorMessage(updateMutation.error, 'Failed to save white-label settings.')} />
        )}

        {activateMutation.isError && (
          <ErrorState message={toApiErrorMessage(activateMutation.error, 'Failed to activate white-label.')} />
        )}

        {deactivateMutation.isError && (
          <ErrorState message={toApiErrorMessage(deactivateMutation.error, 'Failed to deactivate white-label.')} />
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">Platform Name</label>
            <input
              className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2"
              {...form.register('platformName')}
            />
            {form.formState.errors.platformName && (
              <p className="mt-1 text-sm text-red-600">{form.formState.errors.platformName.message}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700">Support Email</label>
            <input
              className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2"
              {...form.register('supportEmail')}
            />
            {form.formState.errors.supportEmail && (
              <p className="mt-1 text-sm text-red-600">{form.formState.errors.supportEmail.message}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700">Custom Domain</label>
            <input
              className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2"
              placeholder="brand.example.com"
              {...form.register('customDomain')}
            />
            {form.formState.errors.customDomain && (
              <p className="mt-1 text-sm text-red-600">{form.formState.errors.customDomain.message}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700">Primary Colour</label>
            <input
              className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2"
              placeholder="#2563EB"
              {...form.register('primaryColour')}
            />
            {form.formState.errors.primaryColour && (
              <p className="mt-1 text-sm text-red-600">{form.formState.errors.primaryColour.message}</p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <label className="flex items-center gap-2 text-sm text-gray-700">
            <input type="checkbox" {...form.register('hideStockraBranding')} />
            Hide Stockra Branding
          </label>
          <label className="flex items-center gap-2 text-sm text-gray-700">
            <input type="checkbox" {...form.register('hideUpgradePrompts')} />
            Hide Upgrade Prompts
          </label>
        </div>

        <div className="flex flex-wrap gap-3">
          <label className="rounded-md border border-gray-300 px-3 py-2 text-sm cursor-pointer">
            {uploadLogoMutation.isPending ? 'Uploading logo...' : 'Upload Logo'}
            <input
              type="file"
              className="hidden"
              accept="image/png,image/webp,image/svg+xml"
              onChange={(event) => {
                const file = event.target.files?.[0]
                if (!file) return
                const validationError = validateUploadFile('logo', file)
                if (validationError) {
                  setActionError(validationError)
                  return
                }
                setActionError(null)
                uploadLogoMutation.mutate(file, {
                  onSuccess: (result) => {
                    form.setValue('logoUrl', result.url, { shouldDirty: true })
                  },
                })
              }}
            />
          </label>

          <label className="rounded-md border border-gray-300 px-3 py-2 text-sm cursor-pointer">
            {uploadDarkLogoMutation.isPending ? 'Uploading dark logo...' : 'Upload Dark Logo'}
            <input
              type="file"
              className="hidden"
              accept="image/png,image/webp,image/svg+xml"
              onChange={(event) => {
                const file = event.target.files?.[0]
                if (!file) return
                const validationError = validateUploadFile('darkLogo', file)
                if (validationError) {
                  setActionError(validationError)
                  return
                }
                setActionError(null)
                uploadDarkLogoMutation.mutate(file, {
                  onSuccess: (result) => {
                    form.setValue('logoUrlDark', result.url, { shouldDirty: true })
                  },
                })
              }}
            />
          </label>

          <label className="rounded-md border border-gray-300 px-3 py-2 text-sm cursor-pointer">
            {uploadFaviconMutation.isPending ? 'Uploading favicon...' : 'Upload Favicon'}
            <input
              type="file"
              className="hidden"
              accept="image/png,image/x-icon"
              onChange={(event) => {
                const file = event.target.files?.[0]
                if (!file) return
                const validationError = validateUploadFile('favicon', file)
                if (validationError) {
                  setActionError(validationError)
                  return
                }
                setActionError(null)
                uploadFaviconMutation.mutate(file, {
                  onSuccess: (result) => {
                    form.setValue('faviconUrl', result.url, { shouldDirty: true })
                  },
                })
              }}
            />
          </label>

          <label className="rounded-md border border-gray-300 px-3 py-2 text-sm cursor-pointer">
            {uploadLoginBgMutation.isPending ? 'Uploading background...' : 'Upload Login Background'}
            <input
              type="file"
              className="hidden"
              accept="image/png,image/jpeg,image/webp"
              onChange={(event) => {
                const file = event.target.files?.[0]
                if (!file) return
                const validationError = validateUploadFile('loginBackground', file)
                if (validationError) {
                  setActionError(validationError)
                  return
                }
                setActionError(null)
                uploadLoginBgMutation.mutate(file, {
                  onSuccess: (result) => {
                    form.setValue('loginBgImageUrl', result.url, { shouldDirty: true })
                  },
                })
              }}
            />
          </label>

          <button
            type="button"
            className="rounded-md border border-gray-300 px-4 py-2 text-sm font-medium"
            onClick={() => deleteLogoMutation.mutate(undefined, { onSuccess: () => form.setValue('logoUrl', '', { shouldDirty: true }) })}
            disabled={deleteLogoMutation.isPending}
          >
            {deleteLogoMutation.isPending ? 'Deleting logo...' : 'Delete Logo'}
          </button>
        </div>

        {(uploadLogoMutation.isError || uploadDarkLogoMutation.isError || uploadFaviconMutation.isError || uploadLoginBgMutation.isError || deleteLogoMutation.isError || verifyEmailMutation.isError || previewMutation.isError) && (
          <ErrorState message="One or more white-label actions failed. Please retry and verify backend support for this action." />
        )}

        <div className="flex flex-wrap gap-3">
          <button
            type="submit"
            className="rounded-md bg-blue-600 text-white px-4 py-2 text-sm font-medium disabled:opacity-60"
            disabled={updateMutation.isPending}
          >
            {updateMutation.isPending ? 'Saving...' : 'Save Changes'}
          </button>

          <button
            type="button"
            className="rounded-md border border-gray-300 px-4 py-2 text-sm font-medium"
            onClick={async () => {
              setActionError(null)
              if (!access.hasAddOn) {
                setActionError('Activation blocked: white-label add-on is not active for this tenant.')
                return
              }
              const isValid = await form.trigger()
              if (!isValid) {
                setActionError('Please fix form validation errors before activation.')
                return
              }
              if (form.getValues('customDomain') && domainStatus === 'pending') {
                setActionError('Custom domain verification is still pending. Activate after DNS becomes active.')
                return
              }
              await activateMutation.mutateAsync()
              refreshRuntimeThemeStylesheet()
            }}
            disabled={activateMutation.isPending}
          >
            {activateMutation.isPending ? 'Activating...' : 'Activate'}
          </button>

          <button
            type="button"
            className="rounded-md border border-gray-300 px-4 py-2 text-sm font-medium"
            onClick={async () => {
              await deactivateMutation.mutateAsync()
              refreshRuntimeThemeStylesheet()
            }}
            disabled={deactivateMutation.isPending}
          >
            {deactivateMutation.isPending ? 'Deactivating...' : 'Deactivate'}
          </button>

          <button
            type="button"
            className="rounded-md border border-gray-300 px-4 py-2 text-sm font-medium"
            onClick={async () => {
              await verifyEmailMutation.mutateAsync()
            }}
            disabled={verifyEmailMutation.isPending}
          >
            {verifyEmailMutation.isPending ? 'Verifying...' : 'Verify Email Domain'}
          </button>

          <button
            type="button"
            className="rounded-md border border-gray-300 px-4 py-2 text-sm font-medium"
            onClick={async () => {
              await previewMutation.mutateAsync(form.getValues())
            }}
            disabled={previewMutation.isPending}
          >
            {previewMutation.isPending ? 'Generating Preview...' : 'Generate Preview'}
          </button>

          <button
            type="button"
            className="rounded-md border border-gray-300 px-4 py-2 text-sm font-medium"
            onClick={() => refreshRuntimeThemeStylesheet()}
          >
            Refresh Runtime Theme
          </button>
        </div>

        {previewMutation.data?.css && (
          <div className="rounded-md border border-gray-200 bg-gray-50 p-3">
            <p className="text-sm font-medium text-gray-700 mb-1">Preview CSS</p>
            <pre className="text-xs text-gray-600 overflow-auto whitespace-pre-wrap">{previewMutation.data.css}</pre>
          </div>
        )}
      </form>
    </div>
  )
}
