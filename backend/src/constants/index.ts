// All user roles — use these constants everywhere, never raw strings
export const ROLES = {
  OWNER: 'owner',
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

// Industry types — spec-defined enum values
export const INDUSTRIES = {
  RETAIL: 'retail',
  MANUFACTURING: 'manufacturing',
  WHOLESALE: 'wholesale',
  ECOMMERCE: 'ecommerce',
  HEALTHCARE: 'healthcare',
  DISTRIBUTION: 'distribution',
  OTHER: 'other',
} as const

export type Industry = (typeof INDUSTRIES)[keyof typeof INDUSTRIES]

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
  STOCK_TAKES: 'stockTakes',
  IOT: 'iot',
  PREDICTIVE_ANALYTICS: 'predictiveAnalytics',
  CUSTOM_WEBHOOKS: 'customWebhooks',
  SSO: 'sso',
  MFA_ENFORCEMENT: 'mfaEnforcement',
  CUSTOM_ROLES: 'customRoles',
  BATCH_TRACKING: 'batchTracking',
  SCHEDULED_REPORTS: 'scheduledReports',
  CUSTOM_REPORTS: 'customReports',
  CUSTOM_FIELDS: 'customFields',
  WHITE_LABEL: 'whiteLabel',
} as const

export type Feature = (typeof FEATURES)[keyof typeof FEATURES]

// Tier limit shape (used by TIER_LIMITS map and embedded in tenants)
export interface TierLimitEntry {
  maxUsers: number
  maxWarehouses: number
  maxSkus: number
  maxTransactionsPerMonth: number
}

// Authoritative tier limit values — single source of truth
export const TIER_LIMITS: Record<Tier, TierLimitEntry> = {
  [TIERS.STARTER]: { maxUsers: 5, maxWarehouses: 1, maxSkus: 500, maxTransactionsPerMonth: 10_000 },
  [TIERS.GROWTH]: { maxUsers: 20, maxWarehouses: 10, maxSkus: 5_000, maxTransactionsPerMonth: 100_000 },
  [TIERS.ENTERPRISE]: {
    maxUsers: 999_999,
    maxWarehouses: 999_999,
    maxSkus: 999_999,
    maxTransactionsPerMonth: 999_999,
  },
}

// Section 11 IoT enums (18 values total across device type/status/connection status)
export const IOT_DEVICE_TYPES = {
  TEMPERATURE: 'temperature',
  HUMIDITY: 'humidity',
  PRESSURE: 'pressure',
  LIGHT: 'light',
  MOTION: 'motion',
  RFID: 'rfid',
  BARCODE: 'barcode',
  SCALE: 'scale',
  CAMERA: 'camera',
  CUSTOM: 'custom',
} as const

export const IOT_DEVICE_STATUSES = {
  ACTIVE: 'active',
  OFFLINE: 'offline',
  PAUSED: 'paused',
  ERROR: 'error',
  DECOMMISSIONED: 'decommissioned',
} as const

export const IOT_CONNECTION_STATUSES = {
  ONLINE: 'online',
  OFFLINE: 'offline',
  ERROR: 'error',
} as const

// Section 12 AI forecasting enums (6 values)
export const FORECAST_JOB_STATUSES = {
  PENDING: 'pending',
  IN_PROGRESS: 'in_progress',
  COMPLETED: 'completed',
  FAILED: 'failed',
  CANCELLED: 'cancelled',
  PARTIAL: 'partial',
} as const

// Section 13 webhook/API enums (5 values)
export const WEBHOOK_DELIVERY_STATUSES = {
  PENDING: 'pending',
  PROCESSING: 'processing',
  DELIVERED: 'delivered',
  FAILED: 'failed',
  DEAD_LETTER: 'dead_letter',
} as const

// Feature-gate constants for sections 11-13
export const FEATURE_GATES = {
  IOT: FEATURES.IOT,
  PREDICTIVE_ANALYTICS: FEATURES.PREDICTIVE_ANALYTICS,
  CUSTOM_WEBHOOKS: FEATURES.CUSTOM_WEBHOOKS,
} as const

// Canonical webhook event catalogue (30 events)
export const WEBHOOK_EVENT_CATALOG = {
  PRODUCT_CREATED: 'product.created',
  PRODUCT_UPDATED: 'product.updated',
  PRODUCT_DELETED: 'product.deleted',
  PRODUCT_LOW_STOCK: 'product.low_stock',
  PRODUCT_OUT_OF_STOCK: 'product.out_of_stock',

  TRANSACTION_CREATED: 'transaction.created',
  TRANSACTION_COMPLETED: 'transaction.completed',
  TRANSACTION_REJECTED: 'transaction.rejected',

  STOCK_TAKE_STARTED: 'stock_take.started',
  STOCK_TAKE_COMPLETED: 'stock_take.completed',

  TRANSFER_INITIATED: 'transfer.initiated',
  TRANSFER_COMPLETED: 'transfer.completed',

  SUPPLIER_CREATED: 'supplier.created',
  SUPPLIER_UPDATED: 'supplier.updated',

  PURCHASE_ORDER_CREATED: 'purchase_order.created',
  PURCHASE_ORDER_UPDATED: 'purchase_order.updated',
  PURCHASE_ORDER_SENT: 'purchase_order.sent',
  PURCHASE_ORDER_RECEIVED: 'purchase_order.received',

  WAREHOUSE_CREATED: 'warehouse.created',
  WAREHOUSE_UPDATED: 'warehouse.updated',

  USER_CREATED: 'user.created',
  USER_UPDATED: 'user.updated',
  USER_INVITED: 'user.invited',
  USER_ACTIVATED: 'user.activated',
  USER_DEACTIVATED: 'user.deactivated',

  IOT_ALERT_TRIGGERED: 'iot.alert.triggered',
  IOT_ALERT_RESOLVED: 'iot.alert.resolved',

  FORECAST_GENERATED: 'forecast.generated',
  FORECAST_JOB_COMPLETED: 'forecast_job.completed',
  FORECAST_JOB_FAILED: 'forecast_job.failed',
} as const

// Public API key scopes (10 scopes)
export const API_KEY_SCOPES = {
  INVENTORY_READ: 'inventory:read',
  INVENTORY_WRITE: 'inventory:write',
  TRANSACTIONS_READ: 'transactions:read',
  TRANSACTIONS_WRITE: 'transactions:write',
  SUPPLIERS_READ: 'suppliers:read',
  REPORTS_READ: 'reports:read',
  WEBHOOKS_READ: 'webhooks:read',
  WEBHOOKS_WRITE: 'webhooks:write',
  API_KEYS_MANAGE: 'api_keys:manage',
  INTEGRATIONS_MANAGE: 'integrations:manage',
} as const

export {
  PLATFORM_ROLES,
  PLATFORM_PERMISSIONS,
  ROLE_PERMISSIONS,
} from './platform'

export type {
  PlatformRole,
  PlatformPermission,
} from './platform'
