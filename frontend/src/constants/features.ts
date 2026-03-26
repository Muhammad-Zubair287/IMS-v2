// Subscription tier definitions
export const TIERS = {
  STARTER: 'starter',
  GROWTH: 'growth',
  ENTERPRISE: 'enterprise',
} as const

export type Tier = (typeof TIERS)[keyof typeof TIERS]

// Feature names — kept in sync with backend featureGuard names
export const FEATURES = {
  MULTI_WAREHOUSE: 'multiWarehouse',
  SUPPLIER_MANAGEMENT: 'supplierManagement',
  ADVANCED_REPORTS: 'advancedReports',
  SCHEDULED_REPORTS: 'scheduledReports',
  CUSTOM_REPORTS: 'customReports',
  BULK_IMPORT: 'bulkImport',
  AMAZON_SYNC: 'amazonSync',
  SHOPIFY_SYNC: 'shopifySync',
  ERP_INTEGRATION: 'erpIntegration',
  IOT: 'iot',
  PREDICTIVE_ANALYTICS: 'predictiveAnalytics',
  CUSTOM_WEBHOOKS: 'customWebhooks',
  SSO: 'sso',
  MFA_ENFORCEMENT: 'mfaEnforcement',
  CUSTOM_ROLES: 'customRoles',
  BATCH_TRACKING: 'batchTracking',
  STOCK_TAKES: 'stockTakes',
  CUSTOM_FIELDS: 'customFields',
  WHITE_LABEL: 'whiteLabel',
} as const

export type Feature = (typeof FEATURES)[keyof typeof FEATURES]

// Map each feature to the minimum tier required — used in LockedFeatureCard
export const FEATURE_TIER_MAP: Record<Feature, Tier> = {
  [FEATURES.MULTI_WAREHOUSE]: TIERS.GROWTH,
  [FEATURES.SUPPLIER_MANAGEMENT]: TIERS.GROWTH,
  [FEATURES.ADVANCED_REPORTS]: TIERS.GROWTH,
  [FEATURES.SCHEDULED_REPORTS]: TIERS.ENTERPRISE,
  [FEATURES.CUSTOM_REPORTS]: TIERS.ENTERPRISE,
  [FEATURES.BULK_IMPORT]: TIERS.GROWTH,
  [FEATURES.AMAZON_SYNC]: TIERS.GROWTH,
  [FEATURES.SHOPIFY_SYNC]: TIERS.GROWTH,
  [FEATURES.ERP_INTEGRATION]: TIERS.ENTERPRISE,
  [FEATURES.IOT]: TIERS.ENTERPRISE,
  [FEATURES.PREDICTIVE_ANALYTICS]: TIERS.ENTERPRISE,
  [FEATURES.CUSTOM_WEBHOOKS]: TIERS.ENTERPRISE,
  [FEATURES.SSO]: TIERS.ENTERPRISE,
  [FEATURES.MFA_ENFORCEMENT]: TIERS.ENTERPRISE,
  [FEATURES.CUSTOM_ROLES]: TIERS.ENTERPRISE,
  [FEATURES.BATCH_TRACKING]: TIERS.ENTERPRISE,
  [FEATURES.STOCK_TAKES]: TIERS.GROWTH,
  [FEATURES.CUSTOM_FIELDS]: TIERS.ENTERPRISE,
  [FEATURES.WHITE_LABEL]: TIERS.ENTERPRISE,
}
