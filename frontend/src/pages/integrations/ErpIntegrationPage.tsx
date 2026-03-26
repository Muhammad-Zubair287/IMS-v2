import { FEATURES } from '@/constants/features'
import LockedFeatureCard from '@/components/common/LockedFeatureCard/LockedFeatureCard'
import { useFeature } from '@/hooks/useFeature'
import { useIntegrations } from '@/features/integrations/hooks/useIntegrations'
import { IntegrationInfoCard } from '@/features/integrations/components'

export default function ErpIntegrationPage() {
  const canUseErp = useFeature(FEATURES.ERP_INTEGRATION)
  const { data, isLoading, isError, refetch } = useIntegrations()

  if (!canUseErp) {
    return (
      <LockedFeatureCard
        feature="ERP Integration"
        requiredTier="enterprise"
        description="Connect your ERP for accounting and stock synchronization."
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
          <p className="text-heading-sm font-semibold text-gray-900">Unable to load ERP integration</p>
          <button type="button" onClick={() => void refetch()} className="mt-4 h-9 px-4 rounded-btn bg-accent text-white text-label-md font-medium hover:bg-accent-hover">
            Retry
          </button>
        </div>
      </div>
    )
  }

  const erp = data?.find((item) => item.type === 'erp')

  return (
    <div className="px-8 py-6 max-w-7xl mx-auto">
      <h1 className="text-display-sm font-bold text-gray-900">ERP Integration</h1>
      <p className="text-body-md text-gray-500 mt-1">Manage ERP connection and sync state.</p>
      <IntegrationInfoCard
        status={erp?.status ?? 'disconnected'}
        errorCount={erp?.errorCount ?? 0}
        lastSyncAt={erp?.lastSyncAt}
      />
    </div>
  )
}
