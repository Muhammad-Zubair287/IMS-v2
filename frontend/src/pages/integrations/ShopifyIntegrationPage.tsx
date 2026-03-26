import { FEATURES } from '@/constants/features'
import LockedFeatureCard from '@/components/common/LockedFeatureCard/LockedFeatureCard'
import { useFeature } from '@/hooks/useFeature'
import { useIntegrations } from '@/features/integrations/hooks/useIntegrations'
import { IntegrationInfoCard } from '@/features/integrations/components'

export default function ShopifyIntegrationPage() {
  const canUseShopify = useFeature(FEATURES.SHOPIFY_SYNC)
  const { data, isLoading, isError, refetch } = useIntegrations()

  if (!canUseShopify) {
    return (
      <LockedFeatureCard
        feature="Shopify Integration"
        requiredTier="growth"
        description="Connect Shopify to synchronize products and inventory."
      />
    )
  }

  if (isLoading) {
    return <div className="px-8 py-6 max-w-7xl mx-auto h-64 rounded-card skeleton" />
  }

  if (isError) {
    return (
      <div className="px-8 py-6 max-w-7xl mx-auto">
        <div className="bg-white rounded-card shadow-level-1 p-6 text-center">
          <p className="text-heading-sm font-semibold text-gray-900">Unable to load Shopify integration</p>
          <button type="button" onClick={() => void refetch()} className="mt-4 h-9 px-4 rounded-btn bg-accent text-white text-label-md font-medium hover:bg-accent-hover">
            Retry
          </button>
        </div>
      </div>
    )
  }

  const shopify = data?.find((item) => item.type === 'shopify')

  return (
    <div className="px-8 py-6 max-w-7xl mx-auto">
      <h1 className="text-display-sm font-bold text-gray-900">Shopify Integration</h1>
      <p className="text-body-md text-gray-500 mt-1">Manage Shopify connection and sync state.</p>
      <IntegrationInfoCard
        status={shopify?.status ?? 'disconnected'}
        errorCount={shopify?.errorCount ?? 0}
        lastSyncAt={shopify?.lastSyncAt}
      />
    </div>
  )
}
