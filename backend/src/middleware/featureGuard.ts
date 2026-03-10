import type { Request, Response, NextFunction } from 'express'
import { sendError } from '@/utils/apiResponse'
import type { Feature } from '@/constants'

const FEATURE_TIER_MAP: Record<Feature, string> = {
  multiWarehouse: 'growth',
  supplierManagement: 'growth',
  advancedReports: 'growth',
  bulkImport: 'growth',
  amazonSync: 'growth',
  shopifySync: 'enterprise',
  erpIntegration: 'enterprise',
  iot: 'enterprise',
  predictiveAnalytics: 'enterprise',
  customWebhooks: 'enterprise',
  sso: 'enterprise',
  mfaEnforcement: 'enterprise',
  customRoles: 'enterprise',
  batchTracking: 'enterprise',
}

/**
 * Middleware that enforces subscription tier feature access.
 * Must run after authenticate() so req.user is available.
 */
export const featureGuard =
  (feature: Feature) =>
  (req: Request, res: Response, next: NextFunction): void => {
    const flags: Partial<Record<Feature, boolean>> = req.user?.features ?? {}
    if (!flags[feature]) {
      const requiredTier = FEATURE_TIER_MAP[feature] ?? 'enterprise'
      sendError(res, 403, 'FEATURE_LOCKED', 'This feature requires a higher subscription tier.', {
        feature,
        currentTier: req.user?.tier,
        requiredTier,
        upgradeUrl: `/account/upgrade?from=${req.user?.tier}&feature=${feature}`,
      })
      return
    }
    next()
  }
