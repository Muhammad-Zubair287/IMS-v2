import { Lock } from 'lucide-react'
import { Link } from '@tanstack/react-router'
import { useWhiteLabelUiPreferences } from '@/features/white-label/hooks/useWhiteLabel'

interface LockedFeatureCardProps {
  feature: string
  requiredTier: 'growth' | 'enterprise'
  description?: string
}

const TIER_LABEL: Record<'growth' | 'enterprise', string> = {
  growth: 'Growth',
  enterprise: 'Enterprise',
}

// Use design-token tier colours (see tailwind.config.js → tier.growth / tier.enterprise)
const TIER_BADGE_CLASS: Record<'growth' | 'enterprise', string> = {
  growth: 'bg-blue-100 text-[#1D4ED8]',       // tier.growth = #1D4ED8
  enterprise: 'bg-purple-100 text-[#7C3AED]', // tier.enterprise = #7C3AED
}

// Full-page locked feature card (shown when useFeature() returns false for a page-level feature).
// For inline card overlays within the dashboard, use the overlay pattern defined in the design spec.
export default function LockedFeatureCard({
  feature,
  requiredTier,
  description,
}: LockedFeatureCardProps) {
  const { hideUpgradePrompts } = useWhiteLabelUiPreferences()

  return (
    <div className="flex flex-1 items-center justify-center p-12">
      <div className="bg-white rounded-card shadow-level-1 p-10 max-w-[400px] w-full text-center">
        {/* Lock icon */}
        <div className="w-14 h-14 rounded-full bg-gray-100 flex items-center justify-center mx-auto mb-4">
          <Lock className="w-7 h-7 text-gray-400" />
        </div>

        {/* Title */}
        <h2 className="text-heading-lg font-semibold text-gray-900 mb-2">
          {feature} is locked
        </h2>

        {/* Optional description */}
        {description && (
          <p className="text-body-md text-gray-500 mb-3">{description}</p>
        )}

        {/* Tier requirement */}
        <p className="text-body-md text-gray-500 mb-6">
          Upgrade to{' '}
          <span
            className={`inline-block px-2 py-0.5 rounded-chip text-label-sm font-semibold ${TIER_BADGE_CLASS[requiredTier]}`}
          >
            {TIER_LABEL[requiredTier]}
          </span>{' '}
          to unlock this feature.
        </p>

        {!hideUpgradePrompts && (
          <Link
            to="/account"
            className="inline-flex items-center justify-center h-10 px-6 rounded-btn bg-accent text-white text-label-lg font-semibold hover:bg-accent-hover transition-colors"
          >
            View Upgrade Options →
          </Link>
        )}
      </div>
    </div>
  )
}
