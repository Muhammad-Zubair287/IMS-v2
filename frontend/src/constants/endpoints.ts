// All API endpoint constants — NEVER hard-code endpoint strings in service files

export const DASHBOARD_ENDPOINTS = {
  STATS: '/dashboard/stats',
  STOCK_ALERTS: '/dashboard/stock-alerts',
  RECENT_TRANSACTIONS: '/dashboard/recent-transactions',
  WAREHOUSE_UTILIZATION: '/dashboard/warehouse-utilization',
  CHART_DATA: '/dashboard/chart-data',
} as const

export const AUTH_ENDPOINTS = {
  REGISTER: '/auth/register',
  LOGIN: '/auth/login',
  REFRESH: '/auth/refresh',
  LOGOUT: '/auth/logout',
  LOGOUT_ALL: '/auth/logout-all',
  ME: '/auth/me',
  FORGOT_PASSWORD: '/auth/forgot-password',
  RESET_PASSWORD: '/auth/reset-password',
  VERIFY_EMAIL: '/auth/verify-email',
  RESEND_VERIFY_EMAIL: '/auth/verify-email/resend',
  ACCEPT_INVITE_VERIFY: '/auth/accept-invite',
  ACCEPT_INVITE: '/auth/accept-invite',
  SSO_METADATA: (tenantSlug: string) => `/auth/sso/metadata/${tenantSlug}`,
  SSO_INITIATE: '/auth/sso/initiate',
  SSO_CALLBACK: '/auth/sso/callback',
  MFA_SETUP: '/auth/mfa/setup',
  MFA_ENABLE: '/auth/mfa/enable',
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
  STATS: '/transactions/stats',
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
  SIMPLE: '/warehouses/simple',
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
  APPROVE: (id: string) => `/suppliers/${id}/approve`,
  BLACKLIST: (id: string) => `/suppliers/${id}/blacklist`,
  UNBLACKLIST: (id: string) => `/suppliers/${id}/unblacklist`,
  SCORECARD: (id: string) => `/suppliers/${id}/scorecard`,
} as const

export const STOCK_TAKE_ENDPOINTS = {
  LIST: '/stock-takes',
  CREATE: '/stock-takes',
  DETAIL: (id: string) => `/stock-takes/${id}`,
  UPDATE: (id: string) => `/stock-takes/${id}`,
  DELETE: (id: string) => `/stock-takes/${id}`,
  START: (id: string) => `/stock-takes/${id}/start`,
  FREEZE: (id: string) => `/stock-takes/${id}/freeze`,
  UNFREEZE: (id: string) => `/stock-takes/${id}/unfreeze`,
  SUBMIT_FOR_REVIEW: (id: string) => `/stock-takes/${id}/submit-for-review`,
  COMPLETE: (id: string) => `/stock-takes/${id}/complete`,
  REVEAL: (id: string) => `/stock-takes/${id}/reveal`,
  REOPEN: (id: string) => `/stock-takes/${id}/reopen`,
  UPDATE_LINE: (id: string, lineIndex: number) => `/stock-takes/${id}/lines/${lineIndex}`,
  APPROVE_DISCREPANCIES: (id: string) => `/stock-takes/${id}/approve`,
  IGNORE_LINE: (id: string) => `/stock-takes/${id}/lines/ignore`,
  ASSIGN: (id: string) => `/stock-takes/${id}/assign`,
  UNASSIGN: (id: string) => `/stock-takes/${id}/unassign`,
  DISCREPANCIES: (id: string) => `/stock-takes/${id}/discrepancies`,
  PROGRESS: (id: string) => `/stock-takes/${id}/progress`,
  ACCURACY: (id: string) => `/stock-takes/${id}/accuracy`,
  EXPORT: (id: string) => `/stock-takes/${id}/export`,
  HISTORY: (id: string) => `/stock-takes/${id}/history`,
} as const

export const PURCHASE_ORDER_ENDPOINTS = {
  LIST: '/purchase-orders',
  CREATE: '/purchase-orders',
  DETAIL: (poId: string) => `/purchase-orders/${poId}`,
  UPDATE: (poId: string) => `/purchase-orders/${poId}`,
  DELETE: (poId: string) => `/purchase-orders/${poId}`,
  OVERDUE: '/purchase-orders/overdue',
  SUBMIT: (poId: string) => `/purchase-orders/${poId}/submit`,
  APPROVE: (poId: string) => `/purchase-orders/${poId}/approve`,
  REJECT: (poId: string) => `/purchase-orders/${poId}/reject`,
  SEND: (poId: string) => `/purchase-orders/${poId}/send`,
  ACKNOWLEDGE: (poId: string) => `/purchase-orders/${poId}/acknowledge`,
  RECEIVE: (poId: string) => `/purchase-orders/${poId}/receive`,
  DUPLICATE: (poId: string) => `/purchase-orders/${poId}/duplicate`,
  MARK_INVOICED: (poId: string) => `/purchase-orders/${poId}/mark-invoiced`,
  MARK_PAID: (poId: string) => `/purchase-orders/${poId}/mark-paid`,
  CANCEL: (poId: string) => `/purchase-orders/${poId}/cancel`,
  PDF: (poId: string) => `/purchase-orders/${poId}/pdf`,
} as const

export const GRN_ENDPOINTS = {
  LIST: '/goods-receipt-notes',
  DETAIL: (grnId: string) => `/goods-receipt-notes/${grnId}`,
  LIST_BY_PO: (poId: string) => `/goods-receipt-notes/purchase-order/${poId}`,
  VERIFY: (grnId: string) => `/goods-receipt-notes/${grnId}/verify`,
  REJECT: (grnId: string) => `/goods-receipt-notes/${grnId}/reject`,
  ARCHIVE: (grnId: string) => `/goods-receipt-notes/${grnId}/archive`,
  DELETE: (grnId: string) => `/goods-receipt-notes/${grnId}`,
  PDF: (grnId: string) => `/goods-receipt-notes/${grnId}/pdf`,
} as const

export const USER_ENDPOINTS = {
  LIST: '/users',
  CREATE: '/users',
  INVITE: '/users/invite',
  DETAIL: (id: string) => `/users/${id}`,
  UPDATE: (id: string) => `/users/${id}`,
  DEACTIVATE: (id: string) => `/users/${id}`,
  REINVITE: (id: string) => `/users/${id}/reinvite`,
  SUSPEND: (id: string) => `/users/${id}/suspend`,
  UNSUSPEND: (id: string) => `/users/${id}/unsuspend`,
  REVOKE_SESSIONS: (id: string) => `/users/${id}/revoke-sessions`,
  ME: '/users/me',
  UPDATE_ME: '/users/me',
  CHANGE_PASSWORD: '/users/me/change-password',
  MY_SESSIONS: '/users/me/sessions',
  REVOKE_MY_SESSION: (sessionId: string) => `/users/me/sessions/${sessionId}`,
  REVOKE_ALL_MY_SESSIONS: '/users/me/sessions',
  MFA_SETUP: '/users/me/mfa/setup',
  MFA_VERIFY: '/users/me/mfa/verify',
  MFA_DISABLE: '/users/me/mfa',
  TRANSFER_OWNERSHIP: (id: string) => `/users/${id}/transfer-ownership`,
  ENFORCE_MFA: (id: string) => `/users/${id}/enforce-mfa`,
} as const

export const REPORT_ENDPOINTS = {
  LIST: '/reports',
  GENERATE: '/reports/generate',
  JOB_DETAIL: (jobId: string) => `/reports/jobs/${jobId}`,
  JOB_DOWNLOAD: (jobId: string) => `/reports/jobs/${jobId}/download`,
  JOB_CANCEL: (jobId: string) => `/reports/jobs/${jobId}`,
  HISTORY: '/reports/history',
  OVERVIEW: '/reports/overview',
  TRANSACTIONS: '/reports/transactions',
  STOCK_VALUE: '/reports/stock-value',
  SUPPLIER_SCORECARD: '/reports/supplier-scorecard',
  WAREHOUSE_EFFICIENCY: '/reports/warehouse-efficiency',
  DEAD_STOCK: '/reports/dead-stock',
  SCHEDULED_LIST: '/reports/scheduled',
  SCHEDULED_CREATE: '/reports/scheduled',
  SCHEDULED_DETAIL: (id: string) => `/reports/scheduled/${id}`,
  SCHEDULED_UPDATE: (id: string) => `/reports/scheduled/${id}`,
  SCHEDULED_PAUSE: (id: string) => `/reports/scheduled/${id}/pause`,
  SCHEDULED_RESUME: (id: string) => `/reports/scheduled/${id}/resume`,
  SCHEDULED_RUN_NOW: (id: string) => `/reports/scheduled/${id}/run-now`,
  SCHEDULED_DELETE: (id: string) => `/reports/scheduled/${id}`,
  CUSTOM_SCHEMA: '/reports/custom/schema',
  CUSTOM_PREVIEW: '/reports/custom/preview',
  CUSTOM_BUILDER: '/reports/custom/builder',
  CUSTOM_SAVED_LIST: '/reports/custom/saved',
  CUSTOM_SAVE: '/reports/custom/save',
  CUSTOM_SAVED_DELETE: (id: string) => `/reports/custom/saved/${id}`,
} as const

export const SETTINGS_ENDPOINTS = {
  SSO_GET: '/settings/sso',
  SSO_PUT: '/settings/sso',
  SSO_DELETE: '/settings/sso',
  SSO_TEST: '/settings/sso/test',
} as const

export const WHITE_LABEL_ENDPOINTS = {
  DETAIL: '/settings/white-label',
  UPDATE: '/settings/white-label',
  UPLOAD_LOGO: '/settings/white-label/logo',
  UPLOAD_FAVICON: '/settings/white-label/favicon',
  UPLOAD_LOGIN_BG: '/settings/white-label/login-bg',
  DELETE_LOGO: '/settings/white-label/logo',
  ACTIVATE: '/settings/white-label/activate',
  DEACTIVATE: '/settings/white-label/deactivate',
  DOMAIN_STATUS: '/settings/white-label/domain-status',
  VERIFY_EMAIL_DOMAIN: '/settings/white-label/email/verify-domain',
  PREVIEW: '/settings/white-label/preview',
  THEME_CSS: '/app/theme.css',
} as const

export const MOBILE_ENDPOINTS = {
  SYNC_PULL: '/mobile/sync',
  SYNC_PUSH: '/mobile/sync/push',
  CATALOG_DELTA: '/mobile/catalog/delta',
  SCAN_SINGLE: (barcode: string) => `/mobile/products/scan/${barcode}`,
  SCAN_BATCH: '/mobile/products/scan-batch',
  DASHBOARD: '/mobile/dashboard',
  TRANSACTIONS_BATCH: '/mobile/transactions/batch',
  STOCK_TAKE_COUNT: (id: string) => `/mobile/stock-take/${id}/count`,
  STOCK_TAKE_PROGRESS: (id: string) => `/mobile/stock-take/${id}/progress`,
  WAREHOUSES_MINE: '/mobile/warehouses/mine',
  NOTIFICATIONS: '/mobile/notifications',
  AUTH_REFRESH: '/mobile/auth/refresh',
  DEVICE_TOKEN_REGISTER: '/mobile/notifications/device-token',
  DEVICE_TOKEN_DELETE: '/mobile/notifications/device-token',
  META: '/mobile/meta',
} as const

export const ANALYTICS_ENDPOINTS = {
  DASHBOARD_KPIS: '/analytics/dashboard/kpis',
  DASHBOARD_ACTIVITY: '/analytics/dashboard/activity',
  DASHBOARD_ALERTS: '/analytics/dashboard/alerts',
  STOCK_MOVEMENT: '/analytics/stock-movement',
  STOCK_VALUE_TREND: '/analytics/stock-value-trend',
  TOP_PRODUCTS: '/analytics/top-products',
  TRANSACTION_BREAKDOWN: '/analytics/transaction-breakdown',
  CATEGORY_DISTRIBUTION: '/analytics/category-distribution',
  DEAD_STOCK_SUMMARY: '/analytics/dead-stock-summary',
  WAREHOUSE_UTILISATION: '/analytics/warehouses/utilisation',
  WAREHOUSE_ACTIVITY: '/analytics/warehouses/activity',
  TRANSFER_VOLUME: '/analytics/warehouses/transfers',
  SUPPLIER_DELIVERY: '/analytics/suppliers/delivery',
  PO_SPEND_TREND: '/analytics/suppliers/po-spend-trend',
  STOCK_TAKE_ACCURACY: '/analytics/stock-takes/accuracy',
  AI_INSIGHTS_SUMMARY: '/analytics/ai/insights-summary',
  AI_STOCKOUT_RISK: '/analytics/ai/stockout-risk',
  AI_SEASONAL_HEATMAP: '/analytics/ai/seasonal-heatmap',
  AI_REORDER_CALENDAR: '/analytics/ai/reorder-calendar',
  FORECAST: '/analytics/forecast',
  DEMAND: '/analytics/demand',
} as const

export const INTEGRATION_ENDPOINTS = {
  LIST: '/integrations',
  MANAGEMENT_LIST: '/integrations/management',
  DETAIL: (id: string) => `/integrations/${id}`,
  SETTINGS: (id: string) => `/integrations/${id}/settings`,
  TRIGGER_SYNC: (id: string) => `/integrations/${id}/sync`,
  SYNC_LOG: (id: string) => `/integrations/${id}/sync-log`,
  ERRORS: (id: string) => `/integrations/${id}/errors`,
  CLEAR_ERRORS: (id: string) => `/integrations/${id}/clear-errors`,
  RECONNECT: (id: string) => `/integrations/${id}/reconnect`,
  DISCONNECT: (id: string) => `/integrations/${id}`,
  MAPPINGS_LIST: (id: string) => `/integrations/${id}/mappings`,
  MAPPINGS_CREATE: (id: string) => `/integrations/${id}/mappings`,
  MAPPINGS_UPDATE: (id: string, mappingId: string) => `/integrations/${id}/mappings/${mappingId}`,
  MAPPINGS_DELETE: (id: string, mappingId: string) => `/integrations/${id}/mappings/${mappingId}`,
  MAPPINGS_AUTO_MATCH: (id: string) => `/integrations/${id}/mappings/auto-match`,
  AMAZON_CONNECT: '/integrations/amazon/connect',
  AMAZON_SYNC: '/integrations/amazon/sync',
  AMAZON_DISCONNECT: '/integrations/amazon',
  SHOPIFY_CONNECT: '/integrations/shopify/connect',
} as const

export const WEBHOOK_ENDPOINTS = {
  LIST: '/webhooks',
  CREATE: '/webhooks',
  DETAIL: (id: string) => `/webhooks/${id}`,
  UPDATE: (id: string) => `/webhooks/${id}`,
  DELETE: (id: string) => `/webhooks/${id}`,
  TEST: (id: string) => `/webhooks/${id}/test`,
} as const

export const API_KEY_ENDPOINTS = {
  LIST: '/api-keys',
  CREATE: '/api-keys',
  DETAIL: (id: string) => `/api-keys/${id}`,
  UPDATE: (id: string) => `/api-keys/${id}`,
  REVOKE: (id: string) => `/api-keys/${id}/revoke`,
  ROTATE: (id: string) => `/api-keys/${id}/rotate`,
} as const

export const IOT_ENDPOINTS = {
  DEVICES: '/iot/devices',
  DEVICE_DETAIL: (id: string) => `/iot/devices/${id}`,
  DEVICE_READINGS: (id: string) => `/iot/devices/${id}/readings`,
  ALERTS: '/iot/alerts',
  RFID_MAPPINGS: '/iot/rfid/mappings',
} as const

export const FORECAST_ENDPOINTS = {
  LIST: '/forecasts',
  DETAIL: (productId: string) => `/forecasts/${productId}`,
  RECOMPUTE: '/forecasts/recompute',
  RECOMPUTE_ALL: '/forecasts/recompute-all',
  JOBS: '/forecasts/jobs',
  JOB_DETAIL: (jobId: string) => `/forecasts/jobs/${jobId}`,
} as const

export const NOTIFICATION_ENDPOINTS = {
  LIST: '/notifications',
  UNREAD_COUNT: '/notifications/unread-count',
  DETAIL: (id: string) => `/notifications/${id}`,
  READ: (id: string) => `/notifications/${id}/read`,
  MARK_READ: (id: string) => `/notifications/${id}/read`,
  DISMISS: (id: string) => `/notifications/${id}/dismiss`,
  DELETE: (id: string) => `/notifications/${id}`,
  READ_ALL: '/notifications/read-all',
  DEVICE_TOKEN: '/notifications/device-token',
  PREFERENCES: '/notifications/preferences',
  BROADCAST: '/notifications/broadcast',
  DELIVERY_STATS: '/notifications/admin/delivery-stats',
} as const

export const AUDIT_ENDPOINTS = {
  LIST: '/audit-logs',
  DETAIL: (entryId: string) => `/audit-logs/${entryId}`,
  ENTITY_HISTORY: (entityType: string, entityId: string) => `/audit-logs/entity/${entityType}/${entityId}`,
  USER_HISTORY: (userId: string) => `/audit-logs/users/${userId}`,
  ACTIONS: '/audit-logs/actions',
  EXPORT: '/audit-logs/export',
  EXPORT_JOB: (jobId: string) => `/audit-logs/export/jobs/${jobId}`,
  EXPORT_DOWNLOAD: (jobId: string) => `/audit-logs/export/jobs/${jobId}/download`,
  GDPR_ERASE: (userId: string) => `/audit-logs/gdpr/erase/${userId}`,
  GDPR_EXPORT: (userId: string) => `/audit-logs/gdpr/export/${userId}`,
  GDPR_FULL_EXPORT: '/audit-logs/gdpr/full-export',
} as const

export const CUSTOM_FIELD_ENDPOINTS = {
  LIST: '/settings/custom-fields',
  CREATE: '/settings/custom-fields',
  DETAIL: (id: string) => `/settings/custom-fields/${id}`,
  UPDATE: (id: string) => `/settings/custom-fields/${id}`,
  DELETE: (id: string) => `/settings/custom-fields/${id}`,
  REORDER: (id: string) => `/settings/custom-fields/${id}/reorder`,
  REACTIVATE: (id: string) => `/settings/custom-fields/${id}/reactivate`,
} as const

export const ACCOUNT_ENDPOINTS = {
  DETAIL: '/account',
  UPGRADE: '/account/upgrade',
  INVOICES: '/account/invoices',
  USAGE: '/account/usage',
} as const
