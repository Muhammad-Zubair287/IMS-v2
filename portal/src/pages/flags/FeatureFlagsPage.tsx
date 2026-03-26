import { useMemo } from 'react'
import { EmptyState, ErrorState, LoadingState } from '@/components/common'
import { useBetaProgramme, useFeatureFlags, useFeatureFlagOverrides } from '@/features/flags/hooks/useFlags'

export default function FeatureFlagsPage() {
  const flagsQuery = useFeatureFlags()
  const betaQuery = useBetaProgramme()

  const firstFlagKey = useMemo(() => flagsQuery.data?.[0]?.key ?? '', [flagsQuery.data])
  const overridesQuery = useFeatureFlagOverrides(firstFlagKey)

  if (flagsQuery.isLoading || betaQuery.isLoading) {
    return <LoadingState message="Loading feature flags..." />
  }

  if (flagsQuery.isError || betaQuery.isError) {
    return <ErrorState message="Failed to load feature flags." />
  }

  const flags = flagsQuery.data ?? []
  const beta = betaQuery.data ?? []

  return (
    <div className="mx-auto max-w-screen-xl space-y-6">
      <div>
        <h1 className="text-xl font-bold text-gray-900">Feature Flags</h1>
        <p className="mt-1 text-sm text-gray-500">Manage global flags, tenant overrides, and beta programmes.</p>
      </div>

      <section className="rounded-xl border border-gray-200 bg-white p-4 shadow-card">
        <h2 className="text-sm font-semibold text-gray-900">Global Flags</h2>
        {flags.length === 0 ? (
          <div className="mt-4">
            <EmptyState title="No feature flags found" description="Create flags in backend or seed data to manage them here." />
          </div>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200 text-left text-gray-500">
                  <th className="py-2">Key</th>
                  <th className="py-2">Enabled</th>
                  <th className="py-2">Beta</th>
                </tr>
              </thead>
              <tbody>
                {flags.map((flag) => (
                  <tr key={flag.key} className="border-b border-gray-100">
                    <td className="py-2 font-mono">{flag.key}</td>
                    <td className="py-2">{flag.enabled ? 'Yes' : 'No'}</td>
                    <td className="py-2">{flag.isBeta ? 'Yes' : 'No'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <section className="rounded-xl border border-gray-200 bg-white p-4 shadow-card">
          <h2 className="text-sm font-semibold text-gray-900">Beta Programme</h2>
          <p className="mt-1 text-sm text-gray-500 tabular-nums">{beta.length} enrolments</p>
        </section>

        <section className="rounded-xl border border-gray-200 bg-white p-4 shadow-card">
          <h2 className="text-sm font-semibold text-gray-900">Overrides ({firstFlagKey || 'none'})</h2>
          {overridesQuery.isLoading ? (
            <p className="mt-2 text-sm text-gray-500">Loading overrides...</p>
          ) : overridesQuery.isError ? (
            <p className="mt-2 text-sm text-danger">Failed to load overrides.</p>
          ) : (
            <p className="mt-2 text-sm text-gray-500 tabular-nums">{(overridesQuery.data ?? []).length} overrides</p>
          )}
        </section>
      </div>
    </div>
  )
}
