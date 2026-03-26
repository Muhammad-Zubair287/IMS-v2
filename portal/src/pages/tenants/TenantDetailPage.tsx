import { useParams, Link } from '@tanstack/react-router'
import { ArrowLeft } from 'lucide-react'
import { useTenantDetail } from '@/features/tenants/hooks/useTenants'
import { TenantDetailTabs } from '@/features/tenants/components/TenantDetailTabs'
import { TenantStatusChip, TenantTierChip } from '@/features/tenants/components/TenantStatusChip'
import { ErrorState, LoadingState } from '@/components/common'

export default function TenantDetailPage() {
  const { tenantId } = useParams({ strict: false })
  const { data, isLoading, isError } = useTenantDetail(tenantId ?? '')

  if (isLoading) {
    return <LoadingState message="Loading tenant..." />
  }

  if (isError || !data) {
    return (
      <div className="max-w-screen-xl mx-auto space-y-4">
        <Link to="/tenants" className="flex items-center gap-1.5 text-sm text-accent hover:underline">
          <ArrowLeft className="h-4 w-4" />
          Back to Tenants
        </Link>
        <ErrorState message="Tenant not found or failed to load." />
      </div>
    )
  }

  const { tenant, usage } = data

  return (
    <div className="max-w-screen-xl mx-auto space-y-5">
      {/* Back link */}
      <Link to="/tenants" className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-accent transition-colors">
        <ArrowLeft className="h-4 w-4" />
        Back to Tenants
      </Link>

      {/* Tenant header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-gray-900">{tenant.name}</h1>
          <p className="text-sm text-gray-500">{tenant.ownerEmail}</p>
        </div>
        <div className="flex items-center gap-2">
          <TenantTierChip tier={tenant.tier} />
          <TenantStatusChip status={tenant.status} />
        </div>
      </div>

      {/* Tabs */}
      <TenantDetailTabs tenant={tenant} usage={usage} />
    </div>
  )
}
