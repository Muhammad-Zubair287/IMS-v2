// All API endpoint constants — NEVER hard-code endpoint strings in service files

export const AUTH_ENDPOINTS = {
  LOGIN: '/auth/login',
  REFRESH: '/auth/refresh',
  LOGOUT: '/auth/logout',
  LOGOUT_ALL: '/auth/logout-all',
  FORGOT_PASSWORD: '/auth/forgot-password',
  RESET_PASSWORD: '/auth/reset-password',
  MFA_SETUP: '/auth/mfa/setup',
  MFA_VERIFY: '/auth/mfa/verify',
  MFA_DISABLE: '/auth/mfa/disable',
} as const

export const PRODUCT_ENDPOINTS = {
  LIST: '/products',
  CREATE: '/products',
  DETAIL: (id: string) => `/products/${id}`,
  UPDATE: (id: string) => `/products/${id}`,
  DELETE: (id: string) => `/products/${id}`,
  BULK_IMPORT: '/products/bulk-import',
  IMPORT_STATUS: (jobId: string) => `/products/bulk-import/${jobId}`,
  BULK_EXPORT: '/products/bulk-export',
  TRANSACTIONS: (id: string) => `/products/${id}/transactions`,
  FORECAST: (id: string) => `/products/${id}/forecast`,
  BARCODE: (id: string) => `/products/${id}/barcode`,
  REORDER: (id: string) => `/products/${id}/reorder`,
  LOW_STOCK: '/products/low-stock',
  OUT_OF_STOCK: '/products/out-of-stock',
  DEAD_STOCK: '/products/dead-stock',
  MERGE: '/products/merge',
} as const

export const TRANSACTION_ENDPOINTS = {
  LIST: '/transactions',
  DETAIL: (id: string) => `/transactions/${id}`,
  STOCK_IN: '/transactions/stock-in',
  STOCK_OUT: '/transactions/stock-out',
  TRANSFER: '/transactions/transfer',
  ADJUSTMENT: '/transactions/adjustment',
  RETURN_IN: '/transactions/return-in',
  RETURN_OUT: '/transactions/return-out',
  DAMAGED: '/transactions/damaged',
  APPROVE: (id: string) => `/transactions/${id}/approve`,
  REJECT: (id: string) => `/transactions/${id}/reject`,
  REVERSE: (id: string) => `/transactions/${id}/reverse`,
  PENDING_APPROVAL: '/transactions/pending-approval',
  EXPORT: '/transactions/export',
} as const

export const WAREHOUSE_ENDPOINTS = {
  LIST: '/warehouses',
  CREATE: '/warehouses',
  DETAIL: (id: string) => `/warehouses/${id}`,
  UPDATE: (id: string) => `/warehouses/${id}`,
  STOCK: (id: string) => `/warehouses/${id}/stock`,
} as const

export const SUPPLIER_ENDPOINTS = {
  LIST: '/suppliers',
  CREATE: '/suppliers',
  DETAIL: (id: string) => `/suppliers/${id}`,
  UPDATE: (id: string) => `/suppliers/${id}`,
} as const

export const USER_ENDPOINTS = {
  LIST: '/users',
  CREATE: '/users',
  DETAIL: (id: string) => `/users/${id}`,
  UPDATE: (id: string) => `/users/${id}`,
  RESEND_INVITE: (id: string) => `/users/${id}/resend-invite`,
} as const

export const REPORT_ENDPOINTS = {
  OVERVIEW: '/reports/overview',
  TRANSACTIONS: '/reports/transactions',
  STOCK_VALUE: '/reports/stock-value',
  SUPPLIER_SCORECARD: '/reports/supplier-scorecard',
  WAREHOUSE_EFFICIENCY: '/reports/warehouse-efficiency',
  DEAD_STOCK: '/reports/dead-stock',
} as const

export const ANALYTICS_ENDPOINTS = {
  FORECAST: '/analytics/forecast',
  DEMAND: '/analytics/demand',
} as const

export const INTEGRATION_ENDPOINTS = {
  LIST: '/integrations',
  AMAZON_CONNECT: '/integrations/amazon/connect',
  AMAZON_SYNC: '/integrations/amazon/sync',
  AMAZON_DISCONNECT: '/integrations/amazon',
  SHOPIFY_CONNECT: '/integrations/shopify/connect',
} as const

export const NOTIFICATION_ENDPOINTS = {
  LIST: '/notifications',
  READ_ALL: '/notifications/read-all',
} as const

export const AUDIT_ENDPOINTS = {
  LIST: '/audit-logs',
} as const

export const ACCOUNT_ENDPOINTS = {
  DETAIL: '/account',
  UPGRADE: '/account/upgrade',
  INVOICES: '/account/invoices',
  USAGE: '/account/usage',
} as const
