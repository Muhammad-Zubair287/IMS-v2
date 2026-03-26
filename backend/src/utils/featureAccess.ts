import type { Feature } from '@/constants'
import { FeatureLockedError } from '@/utils/errors'

export const FEATURE_TIER_MAP: Record<Feature, string> = {
  multiWarehouse: 'growth',
  supplierManagement: 'growth',
  advancedReports: 'growth',
  bulkImport: 'growth',
  amazonSync: 'growth',
  shopifySync: 'growth',
  erpIntegration: 'enterprise',
  stockTakes: 'growth',
  iot: 'enterprise',
  predictiveAnalytics: 'enterprise',
  customWebhooks: 'enterprise',
  sso: 'enterprise',
  mfaEnforcement: 'enterprise',
  customRoles: 'enterprise',
  batchTracking: 'enterprise',
  scheduledReports: 'enterprise',
  customReports: 'enterprise',
  customFields: 'enterprise',
  whiteLabel: 'enterprise',
}

export function hasFeatureAccess(
  flags: Partial<Record<Feature, boolean>>,
  feature: Feature,
): boolean {
  return flags[feature] === true
}

export function assertFeatureEnabled(
  flags: Partial<Record<Feature, boolean>>,
  feature: Feature,
  currentTier: string,
): void {
  if (!hasFeatureAccess(flags, feature)) {
    const requiredTier = FEATURE_TIER_MAP[feature] ?? 'enterprise'
    throw new FeatureLockedError(feature, currentTier, requiredTier)
  }
}