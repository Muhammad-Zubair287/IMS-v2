import { useMemo, useState } from 'react'
import { useRouterState } from '@tanstack/react-router'
import { FEATURES } from '@/constants/features'
import LockedFeatureCard from '@/components/common/LockedFeatureCard/LockedFeatureCard'
import { useFeature } from '@/hooks/useFeature'
import { getIntegrationIdFromPath } from '@/features/integrations/utils/path'
import {
  useAutoMatchMappings,
  useCreateProductMapping,
  useDeleteProductMapping,
  useProductMappings,
  useUpdateProductMapping,
} from '@/features/integrations/hooks/useIntegrations'

export default function IntegrationMappingsPage() {
  const pathname = useRouterState({ select: (s) => s.location.pathname })
  const integrationId = getIntegrationIdFromPath(pathname)
  const canUseIntegrations = useFeature(FEATURES.AMAZON_SYNC)
  const { data, isLoading, isError, refetch } = useProductMappings(integrationId)
  const createMapping = useCreateProductMapping()
  const updateMapping = useUpdateProductMapping()
  const deleteMapping = useDeleteProductMapping()
  const autoMatch = useAutoMatchMappings()

  const [imsProductId, setImsProductId] = useState('')
  const [externalProductId, setExternalProductId] = useState('')
  const [externalSku, setExternalSku] = useState('')
  const [notes, setNotes] = useState('')
  const [syncOnly, setSyncOnly] = useState(false)

  const filteredMappings = useMemo(() => {
    const rows = data ?? []
    if (!syncOnly) return rows
    return rows.filter((row) => row.syncEnabled)
  }, [data, syncOnly])

  const onCreateMapping = async () => {
    if (!integrationId || !imsProductId.trim() || !externalProductId.trim()) return

    await createMapping.mutateAsync({
      integrationId,
      payload: {
        imsProductId: imsProductId.trim(),
        externalProductId: externalProductId.trim(),
        externalSku: externalSku.trim() || undefined,
        notes: notes.trim() || undefined,
        syncEnabled: true,
      },
    })

    setImsProductId('')
    setExternalProductId('')
    setExternalSku('')
    setNotes('')
  }

  const onToggleSync = async (mappingId: string, current: boolean) => {
    if (!integrationId) return
    await updateMapping.mutateAsync({
      integrationId,
      mappingId,
      payload: { syncEnabled: !current },
    })
  }

  const onDeleteMapping = async (mappingId: string) => {
    if (!integrationId) return
    await deleteMapping.mutateAsync({ integrationId, mappingId })
  }

  const onAutoMatch = async () => {
    if (!integrationId) return
    await autoMatch.mutateAsync({ integrationId, payload: { dryRun: false } })
  }

  if (!canUseIntegrations) {
    return (
      <LockedFeatureCard
        feature="Product Mappings"
        requiredTier="growth"
        description="Map IMS products to external products for sync."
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
          <p className="text-heading-sm font-semibold text-gray-900">Unable to load mappings</p>
          <button type="button" onClick={() => void refetch()} className="mt-4 h-9 px-4 rounded-btn bg-accent text-white text-label-md font-medium hover:bg-accent-hover">
            Retry
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="px-8 py-6 max-w-7xl mx-auto">
      <h1 className="text-display-sm font-bold text-gray-900">Integration Mappings</h1>
      <p className="text-body-md text-gray-500 mt-1">Integration: {integrationId || 'unknown'}</p>

      <div className="mt-4 bg-white rounded-card shadow-level-1 p-4 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-3">
        <input
          value={imsProductId}
          onChange={(e) => setImsProductId(e.target.value)}
          placeholder="IMS product ID"
          className="h-10 px-3 rounded-btn border border-gray-200 text-body-md text-gray-900"
        />
        <input
          value={externalProductId}
          onChange={(e) => setExternalProductId(e.target.value)}
          placeholder="External product ID"
          className="h-10 px-3 rounded-btn border border-gray-200 text-body-md text-gray-900"
        />
        <input
          value={externalSku}
          onChange={(e) => setExternalSku(e.target.value)}
          placeholder="External SKU (optional)"
          className="h-10 px-3 rounded-btn border border-gray-200 text-body-md text-gray-900"
        />
        <input
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Notes (optional)"
          className="h-10 px-3 rounded-btn border border-gray-200 text-body-md text-gray-900"
        />
        <button
          type="button"
          onClick={() => void onCreateMapping()}
          disabled={createMapping.isPending || !imsProductId.trim() || !externalProductId.trim()}
          className="h-10 px-4 rounded-btn bg-accent text-white text-label-md font-medium hover:bg-accent-hover disabled:opacity-50"
        >
          {createMapping.isPending ? 'Creating...' : 'Create Mapping'}
        </button>
      </div>

      <div className="mt-4 flex items-center gap-3">
        <button
          type="button"
          onClick={() => void onAutoMatch()}
          disabled={autoMatch.isPending || !integrationId}
          className="h-9 px-4 rounded-btn border border-gray-200 text-label-md text-gray-700 hover:bg-gray-50 disabled:opacity-50"
        >
          {autoMatch.isPending ? 'Matching...' : 'Auto-match by SKU'}
        </button>
        <label className="flex items-center gap-2 text-body-md text-gray-600">
          <input type="checkbox" checked={syncOnly} onChange={(e) => setSyncOnly(e.target.checked)} />
          Show sync enabled only
        </label>
      </div>

      <div className="mt-6 bg-white rounded-card shadow-level-1 p-6">
        {filteredMappings.length > 0 ? (
          <div className="space-y-2">
            {filteredMappings.slice(0, 50).map((mapping) => (
              <div key={mapping.id} className="flex items-center justify-between border-b border-gray-100 pb-2 gap-3">
                <div>
                  <p className="text-body-md text-gray-700">{mapping.imsVariantSku || mapping.imsProductId}</p>
                  <p className="text-label-sm text-gray-500">{mapping.externalSku || mapping.externalProductId}</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void onToggleSync(mapping.id, mapping.syncEnabled)}
                    disabled={updateMapping.isPending}
                    className={[
                      'h-8 px-3 rounded-btn text-label-sm font-medium',
                      mapping.syncEnabled
                        ? 'bg-success-bg text-success'
                        : 'bg-gray-100 text-gray-600',
                    ].join(' ')}
                  >
                    {mapping.syncEnabled ? 'Sync On' : 'Sync Off'}
                  </button>
                  <button
                    type="button"
                    onClick={() => void onDeleteMapping(mapping.id)}
                    disabled={deleteMapping.isPending}
                    className="h-8 px-3 rounded-btn bg-danger-bg text-danger text-label-sm font-medium"
                  >
                    Remove
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-body-md text-gray-400">No mappings found.</p>
        )}
      </div>
    </div>
  )
}
