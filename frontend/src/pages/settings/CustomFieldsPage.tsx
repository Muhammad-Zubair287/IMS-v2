import LockedFeatureCard from '@/components/common/LockedFeatureCard/LockedFeatureCard'
import { FEATURES } from '@/constants/features'
import { useFeature } from '@/hooks/useFeature'
import { CustomFieldManager } from '@/features/custom-fields/components'

export default function CustomFieldsPage() {
  const canUseCustomFields = useFeature(FEATURES.CUSTOM_FIELDS)

  if (!canUseCustomFields) {
    return (
      <LockedFeatureCard
        feature="Custom Fields"
        requiredTier="enterprise"
        description="Define per-entity custom attributes for products, suppliers, and warehouses."
      />
    )
  }

  return (
    <div className="px-8 py-6 max-w-7xl mx-auto space-y-6">
      <div>
        <h1 className="text-display-sm font-bold text-gray-900">Custom Fields</h1>
        <p className="text-body-md text-gray-500 mt-0.5">
          Manage tenant-level custom field schemas for supported entities.
        </p>
      </div>

      <CustomFieldManager />
    </div>
  )
}
