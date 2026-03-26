/// <reference path="../types/express.d.ts" />
import type { Request, Response, NextFunction } from 'express'
import { sendError } from '@/utils/apiResponse'
import type { Feature } from '@/constants'
import { FEATURE_TIER_MAP, hasFeatureAccess } from '@/utils/featureAccess'

/**
 * Middleware that enforces subscription tier feature access.
 * Must run after authenticate() so req.user is available.
 */
export const featureGuard =
  (feature: Feature) =>
  (req: Request, res: Response, next: NextFunction): void => {
    const flags: Partial<Record<Feature, boolean>> = req.user?.features ?? {}
    if (!hasFeatureAccess(flags, feature)) {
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
