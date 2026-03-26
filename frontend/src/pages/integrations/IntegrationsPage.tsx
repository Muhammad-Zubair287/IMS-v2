import { Link2, CheckCircle, AlertCircle, ExternalLink } from 'lucide-react'
import { useFeature } from '@/hooks/useFeature'
import { FEATURES } from '@/constants/features'
import LockedFeatureCard from '@/components/common/LockedFeatureCard/LockedFeatureCard'
import { useIntegrations } from '@/features/integrations/hooks/useIntegrations'
import type { IntegrationDetail } from '@/features/integrations/types'

// ── Types ──────────────────────────────────────────────────────────────────────

type IntegrationStatus = 'connected' | 'disconnected' | 'error' | 'rate_limited'

interface Integration {
  id: 'amazon' | 'shopify' | 'erp'
  name: string
  description: string
  logoText: string      // initials placeholder
  logoBg: string
  status?: IntegrationStatus
  errorCount?: number
  lastSyncAt?: string
  feature: string
  requiredTier: 'growth' | 'enterprise'
}

// ── Catalogue ──────────────────────────────────────────────────────────────────

const INTEGRATIONS: Integration[] = [
  {
    id: 'amazon',
    name: 'Amazon SP-API',
    description: 'Sync listings, inventory levels, and FBA stock with Amazon Seller Central.',
    logoText: 'AMZ',
    logoBg: 'bg-amber-100',
    feature: FEATURES.AMAZON_SYNC,
    requiredTier: 'growth',
  },
  {
    id: 'shopify',
    name: 'Shopify',
    description: 'Bi-directional inventory sync with your Shopify storefronts.',
    logoText: 'SHO',
    logoBg: 'bg-green-100',
    feature: FEATURES.SHOPIFY_SYNC,
    requiredTier: 'growth',
  },
  {
    id: 'erp',
    name: 'ERP Connector',
    description: 'Connect to SAP, Oracle NetSuite, or Microsoft Dynamics via standard APIs.',
    logoText: 'ERP',
    logoBg: 'bg-blue-100',
    feature: FEATURES.ERP_INTEGRATION,
    requiredTier: 'enterprise',
  },
]

// ── Helpers ────────────────────────────────────────────────────────────────────

const STATUS_CONFIG: Record<IntegrationStatus, { label: string; cls: string; icon: React.ReactNode }> = {
  connected:    { label: 'Connected',    cls: 'bg-success-bg text-success',   icon: <CheckCircle className="w-3.5 h-3.5" /> },
  disconnected: { label: 'Disconnected', cls: 'bg-gray-100 text-gray-500',    icon: <AlertCircle className="w-3.5 h-3.5" /> },
  error:        { label: 'Error',        cls: 'bg-danger-bg text-danger',     icon: <AlertCircle className="w-3.5 h-3.5" /> },
  rate_limited: { label: 'Rate Limited', cls: 'bg-warning-bg text-warning',   icon: <AlertCircle className="w-3.5 h-3.5" /> },
}

function mergeCatalogWithDetails(catalog: Integration[], details: IntegrationDetail[]): Integration[] {
  return catalog.map((item) => {
    const detail = details.find((entry) => entry.type === item.id)
    if (!detail) {
      return {
        ...item,
        status: 'disconnected',
        errorCount: 0,
      }
    }

    return {
      ...item,
      status: detail.status,
      errorCount: detail.errorCount,
      lastSyncAt: detail.lastSyncAt,
    }
  })
}

// ── Integration card ───────────────────────────────────────────────────────────

function IntegrationCard({
  integration,
  isLocked,
}: {
  integration: Integration
  isLocked: boolean
}) {
  const status = integration.status ?? 'disconnected'
  const cfg = STATUS_CONFIG[status]

  return (
    <div
      className={[
        'bg-white rounded-card shadow-level-1 p-5 flex flex-col gap-4',
        isLocked ? 'opacity-70' : '',
      ].join(' ')}
    >
      {/* Header */}
      <div className="flex items-start gap-3">
        <div className={`w-12 h-12 rounded-xl ${integration.logoBg} flex items-center justify-center flex-shrink-0`}>
          <span className="text-label-md font-bold text-gray-700">{integration.logoText}</span>
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <p className="text-heading-sm font-semibold text-gray-900">{integration.name}</p>
            {isLocked && (
              <span className={`px-2 py-0.5 rounded-chip text-label-sm font-semibold ${integration.requiredTier === 'enterprise' ? 'bg-purple-100 text-purple-700' : 'bg-blue-100 text-blue-700'}`}>
                {integration.requiredTier === 'enterprise' ? 'Enterprise' : 'Growth'}
              </span>
            )}
          </div>
          <p className="text-body-sm text-gray-500 mt-0.5">{integration.description}</p>
        </div>
      </div>

      {/* Status and last sync */}
      {!isLocked && (
        <div className="flex items-center justify-between">
          <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-chip text-label-sm font-medium ${cfg.cls}`}>
            {cfg.icon}
            {cfg.label}
          </span>
          {(integration.lastSyncAt || integration.errorCount) && (
            <span className="text-label-md text-gray-400">
              {integration.lastSyncAt ? `Last sync: ${integration.lastSyncAt}` : `${integration.errorCount} errors`}
            </span>
          )}
        </div>
      )}

      {/* Action */}
      <button
        disabled={isLocked}
        className={[
          'h-9 w-full rounded-btn text-label-md font-medium transition-colors flex items-center justify-center gap-2',
          isLocked
            ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
            : integration.status === 'connected'
            ? 'border border-gray-300 bg-white text-gray-700 hover:bg-gray-50'
            : 'bg-accent text-white hover:bg-accent-hover',
        ].join(' ')}
      >
        <ExternalLink className="w-4 h-4" />
        {isLocked ? 'Upgrade to Connect' : integration.status === 'connected' ? 'Manage' : 'Connect'}
      </button>
    </div>
  )
}

// ── Main page ──────────────────────────────────────────────────────────────────

export default function IntegrationsPage() {
  const canUseAmazon   = useFeature(FEATURES.AMAZON_SYNC)
  const canUseShopify  = useFeature(FEATURES.SHOPIFY_SYNC)
  const canUseERP      = useFeature(FEATURES.ERP_INTEGRATION)
  const { data, isLoading, isError, refetch } = useIntegrations()

  // Check if user can see the integrations page at all (needs at least growth / amazon sync)
  const canViewPage = canUseAmazon || canUseShopify || canUseERP

  if (!canViewPage) {
    return (
      <LockedFeatureCard
        feature="Integrations"
        requiredTier="growth"
        description="Connect your inventory to Amazon, Shopify, and ERP systems for seamless multi-channel sync."
      />
    )
  }

  if (isLoading) {
    return (
      <div className="px-8 py-6 max-w-7xl mx-auto space-y-5">
        <div className="h-10 rounded-card skeleton" />
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {Array.from({ length: 3 }).map((_, idx) => (
            <div key={idx} className="h-64 rounded-card skeleton" />
          ))}
        </div>
      </div>
    )
  }

  if (isError) {
    return (
      <div className="px-8 py-6 max-w-7xl mx-auto">
        <div className="bg-white rounded-card shadow-level-1 p-6 text-center">
          <p className="text-heading-sm font-semibold text-gray-900">Unable to load integrations</p>
          <p className="text-body-md text-gray-500 mt-1">Please try again. If the issue persists, contact support.</p>
          <button
            type="button"
            onClick={() => void refetch()}
            className="mt-4 h-9 px-4 rounded-btn bg-accent text-white text-label-md font-medium hover:bg-accent-hover"
          >
            Retry
          </button>
        </div>
      </div>
    )
  }

  const mergedIntegrations = mergeCatalogWithDetails(INTEGRATIONS, data ?? [])

  if (mergedIntegrations.length === 0) {
    return (
      <div className="px-8 py-6 max-w-7xl mx-auto">
        <div className="bg-white rounded-card shadow-level-1 p-8 text-center">
          <p className="text-heading-sm font-semibold text-gray-900">No integrations available</p>
          <p className="text-body-md text-gray-500 mt-1">Connect a provider to begin syncing inventory data.</p>
        </div>
      </div>
    )
  }

  function isLocked(integration: Integration) {
    if (integration.id === 'amazon') return !canUseAmazon
    if (integration.id === 'shopify') return !canUseShopify
    if (integration.id === 'erp') return !canUseERP
    return true
  }

  return (
    <div className="px-8 py-6 max-w-7xl mx-auto">
      {/* ── Page header ── */}
      <div className="mb-6">
        <h1 className="text-display-sm font-bold text-gray-900">Integrations</h1>
        <p className="text-body-md text-gray-500 mt-0.5">Connect third-party platforms to sync your inventory automatically</p>
      </div>

      {/* ── Cards ── */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {mergedIntegrations.map((i) => (
          <IntegrationCard key={i.id} integration={i} isLocked={isLocked(i)} />
        ))}
      </div>

      {/* ── Webhook note ── */}
      <div className="mt-8 bg-accent-tint border border-accent/20 rounded-card px-5 py-4 flex items-center gap-3">
        <Link2 className="w-5 h-5 text-accent flex-shrink-0" />
        <p className="text-body-sm text-accent-hover">
          Need a custom integration? Use{' '}
          <span className="font-semibold">Webhooks</span> to send real-time events to any HTTP endpoint on the Enterprise plan.
        </p>
      </div>
    </div>
  )
}
