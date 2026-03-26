export const PLATFORM_ENDPOINTS = {
  // Auth
  LOGIN: '/auth/login',
  LOGOUT: '/auth/logout',

  // Dashboard
  DASHBOARD: '/dashboard',

  // Tenants
  TENANTS: '/tenants',
  TENANTS_SEARCH: '/tenants/search',
  TENANTS_AT_RISK: '/tenants/at-risk',
  TENANTS_EXPORT: '/tenants/export',
  TENANT: (id: string) => `/tenants/${id}`,
  TENANT_USERS: (id: string) => `/tenants/${id}/users`,
  TENANT_USAGE: (id: string) => `/tenants/${id}/usage`,
  TENANT_HEALTH: (id: string) => `/tenants/${id}/health`,
  TENANT_ACTIVITY: (id: string) => `/tenants/${id}/activity`,
  TENANT_STATUS: (id: string) => `/tenants/${id}/status`,
  TENANT_SUSPEND: (id: string) => `/tenants/${id}/suspend`,
  TENANT_UNSUSPEND: (id: string) => `/tenants/${id}/unsuspend`,
  TENANT_RESET_DEMO: (id: string) => `/tenants/${id}/reset-demo`,
  TENANT_NOTES: (id: string) => `/tenants/${id}/notes`,
  TENANT_MESSAGE: (id: string) => `/tenants/${id}/message`,
  TENANT_EXTEND_TRIAL: (id: string) => `/tenants/${id}/extend-trial`,
  TENANT_PLAN: (id: string) => `/tenants/${id}/plan`,
  TENANT_IMPERSONATE: (id: string) => `/tenants/${id}/impersonate`,

  // Billing
  BILLING_SUBSCRIPTIONS: '/billing/subscriptions',
  BILLING_SUBSCRIPTION: (id: string) => `/billing/subscriptions/${id}`,
  BILLING_SUBSCRIPTION_PLAN: (id: string) => `/billing/subscriptions/${id}/plan`,
  BILLING_SUBSCRIPTION_CANCEL: (id: string) => `/billing/subscriptions/${id}/cancel`,
  BILLING_SUBSCRIPTION_PAUSE: (id: string) => `/billing/subscriptions/${id}/pause`,
  BILLING_SUBSCRIPTION_RESUME: (id: string) => `/billing/subscriptions/${id}/resume`,
  BILLING_MRR: '/billing/mrr',
  BILLING_ARR: '/billing/arr',
  BILLING_CHURN: '/billing/churn',
  BILLING_INVOICES: '/billing/invoices',
  BILLING_INVOICE: (id: string) => `/billing/invoices/${id}`,
  BILLING_INVOICE_VOID: (id: string) => `/billing/invoices/${id}/void`,
  BILLING_INVOICE_RESEND: (id: string) => `/billing/invoices/${id}/resend`,
  BILLING_CREDITS: '/billing/credits',
  BILLING_COUPONS: '/billing/coupons',
  BILLING_COUPON: (code: string) => `/billing/coupons/${code}`,

  // Impersonation
  IMPERSONATION_START: '/impersonation/start',
  IMPERSONATION_END: (sessionId: string) => `/impersonation/${sessionId}`,
  IMPERSONATION_SESSIONS: '/impersonation/sessions',
  IMPERSONATION_HISTORY: '/impersonation/history',

  // Feature flags
  FLAGS: '/flags',
  FLAG: (key: string) => `/flags/${key}`,
  FLAGS_BETA_PROGRAMME: '/flags/beta/programme',
  FLAG_OVERRIDES: (key: string) => `/flags/${key}/overrides`,
  FLAG_OVERRIDE: (key: string, tenantId: string) => `/flags/${key}/overrides/${tenantId}`,
  FLAG_ENROLL_BETA: '/flags/beta/enrol',
  FLAG_REMOVE_BETA: (tenantId: string, flagKey: string) => `/flags/beta/${tenantId}/${flagKey}`,

  // System
  SYSTEM_HEALTH: '/system/health',
  SYSTEM_QUEUES: '/system/queues',
  SYSTEM_QUEUE_DETAILS: (queueName: string) => `/system/queues/${queueName}`,
  SYSTEM_QUEUE_RETRY_FAILED: (queueName: string) => `/system/queues/${queueName}/retry-failed`,
  SYSTEM_QUEUE_CLEAR_FAILED: (queueName: string) => `/system/queues/${queueName}/failed`,
  SYSTEM_ERRORS: '/system/errors',
  SYSTEM_ERROR_UPDATE: (id: string) => `/system/errors/${id}`,
  SYSTEM_LOGS: '/system/logs',
  SYSTEM_METRICS: '/system/metrics',

  // Announcements
  ANNOUNCEMENTS: '/announcements',
  ANNOUNCEMENT: (id: string) => `/announcements/${id}`,
  ANNOUNCEMENT_STATS: (id: string) => `/announcements/${id}/stats`,

  // Platform users
  PLATFORM_USERS: '/users',
  PLATFORM_USERS_INVITE: '/users/invite',
  PLATFORM_USER: (id: string) => `/users/${id}`,
  PLATFORM_ME: '/users/me',

  // Audit
  AUDIT_LOGS: '/audit',
  AUDIT_EXPORT: '/audit/export',
} as const
