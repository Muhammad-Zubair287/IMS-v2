// All user roles — use these constants everywhere, never raw strings
export const ROLES = {
  ADMIN: 'admin',
  MANAGER: 'manager',
  STAFF: 'staff',
  VIEWER: 'viewer',
} as const

export type Role = (typeof ROLES)[keyof typeof ROLES]

// Transaction types
export const TRANSACTION_TYPES = {
  STOCK_IN: 'STOCK_IN',
  STOCK_OUT: 'STOCK_OUT',
  TRANSFER: 'TRANSFER',
  ADJUSTMENT: 'ADJUSTMENT',
  RETURN_IN: 'RETURN_IN',
  RETURN_OUT: 'RETURN_OUT',
  DAMAGED: 'DAMAGED',
  PRODUCTION: 'PRODUCTION',
  IOT_AUTO: 'IOT_AUTO',
} as const

export type TransactionType = (typeof TRANSACTION_TYPES)[keyof typeof TRANSACTION_TYPES]

// Transaction statuses
export const TRANSACTION_STATUSES = {
  COMPLETED: 'completed',
  PENDING_APPROVAL: 'pending_approval',
  APPROVED: 'approved',
  REJECTED: 'rejected',
  REVERSED: 'reversed',
} as const

// Tenant statuses
export const TENANT_STATUSES = {
  TRIAL: 'trial',
  ACTIVE: 'active',
  GRACE_PERIOD: 'grace_period',
  SUSPENDED: 'suspended',
  PENDING_DOWNGRADE: 'pending_downgrade',
  PENDING_TERMINATION: 'pending_termination',
  TERMINATED: 'terminated',
} as const

// Subscription tiers
export const TIERS = {
  STARTER: 'starter',
  GROWTH: 'growth',
  ENTERPRISE: 'enterprise',
} as const

export type Tier = (typeof TIERS)[keyof typeof TIERS]

// Feature names — kept in sync with frontend constants/features.ts
export const FEATURES = {
  MULTI_WAREHOUSE: 'multiWarehouse',
  SUPPLIER_MANAGEMENT: 'supplierManagement',
  ADVANCED_REPORTS: 'advancedReports',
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
} as const

export type Feature = (typeof FEATURES)[keyof typeof FEATURES]
