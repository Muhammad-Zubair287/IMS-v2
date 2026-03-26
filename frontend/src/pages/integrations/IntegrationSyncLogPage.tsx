import { useState } from 'react'
import { useRouterState } from '@tanstack/react-router'
import { FEATURES } from '@/constants/features'
import LockedFeatureCard from '@/components/common/LockedFeatureCard/LockedFeatureCard'
import { useFeature } from '@/hooks/useFeature'
import { getIntegrationIdFromPath } from '@/features/integrations/utils/path'
import {
  useClearIntegrationErrors,
  useIntegrationSyncLog,
  useTriggerIntegrationSync,
} from '@/features/integrations/hooks/useIntegrations'
import type { SyncLogStatus } from '@/features/integrations/types'

export default function IntegrationSyncLogPage() {
  const pathname = useRouterState({ select: (s) => s.location.pathname })
  const integrationId = getIntegrationIdFromPath(pathname)
  const canUseIntegrations = useFeature(FEATURES.AMAZON_SYNC)
  const [status, setStatus] = useState<SyncLogStatus | 'all'>('all')
  const { data, isLoading, isError, refetch } = useIntegrationSyncLog(integrationId, {
    limit: 25,
    status: status === 'all' ? undefined : status,
  })
  const triggerSync = useTriggerIntegrationSync()
  const clearErrors = useClearIntegrationErrors()

  const onSyncNow = async () => {
    if (!integrationId) return
    await triggerSync.mutateAsync(integrationId)
  }

  const onClearErrors = async () => {
    if (!integrationId) return
    await clearErrors.mutateAsync(integrationId)
  }

  if (!canUseIntegrations) {
    return (
      <LockedFeatureCard
        feature="Integration Sync Log"
        requiredTier="growth"
        description="Review and troubleshoot integration sync events."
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
          <p className="text-heading-sm font-semibold text-gray-900">Unable to load sync log</p>
          <button type="button" onClick={() => void refetch()} className="mt-4 h-9 px-4 rounded-btn bg-accent text-white text-label-md font-medium hover:bg-accent-hover">
            Retry
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="px-8 py-6 max-w-7xl mx-auto">
      <h1 className="text-display-sm font-bold text-gray-900">Integration Sync Log</h1>
      <p className="text-body-md text-gray-500 mt-1">Integration: {integrationId || 'unknown'}</p>

      <div className="mt-4 flex items-center gap-3">
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value as SyncLogStatus | 'all')}
          className="h-9 px-3 rounded-btn border border-gray-200 text-body-md text-gray-700"
        >
          <option value="all">All statuses</option>
          <option value="queued">Queued</option>
          <option value="processing">Processing</option>
          <option value="success">Success</option>
          <option value="failed">Failed</option>
          <option value="duplicate">Duplicate</option>
          <option value="skipped">Skipped</option>
        </select>
        <button
          type="button"
          onClick={() => void onSyncNow()}
          disabled={triggerSync.isPending || !integrationId}
          className="h-9 px-4 rounded-btn bg-accent text-white text-label-md font-medium hover:bg-accent-hover disabled:opacity-50"
        >
          {triggerSync.isPending ? 'Syncing...' : 'Sync Now'}
        </button>
        <button
          type="button"
          onClick={() => void onClearErrors()}
          disabled={clearErrors.isPending || !integrationId}
          className="h-9 px-4 rounded-btn border border-gray-200 text-label-md text-gray-700 hover:bg-gray-50 disabled:opacity-50"
        >
          {clearErrors.isPending ? 'Clearing...' : 'Clear Errors'}
        </button>
      </div>

      <div className="mt-6 bg-white rounded-card shadow-level-1 p-6">
        {data && data.rows.length > 0 ? (
          <div className="space-y-2">
            {data.rows.map((entry) => (
              <div key={entry.id} className="flex items-center justify-between border-b border-gray-100 pb-2 gap-3">
                <div>
                  <p className="text-body-md text-gray-700">{entry.eventType}</p>
                  <p className="text-label-sm text-gray-500">{new Date(entry.createdAt).toLocaleString()}</p>
                  {entry.errorMessage ? (
                    <p className="text-label-sm text-danger mt-1">{entry.errorMessage}</p>
                  ) : null}
                </div>
                <span className="text-body-md text-gray-500 capitalize">{entry.status}</span>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-body-md text-gray-400">No sync log entries found.</p>
        )}
      </div>
    </div>
  )
}
