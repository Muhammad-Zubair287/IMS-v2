export const integrationsQueryKeys = {
  all: ['integrations'] as const,
  list: (params?: Record<string, unknown>) => ['integrations', 'list', params ?? {}] as const,
  management: (params?: Record<string, unknown>) => ['integrations', 'management', params ?? {}] as const,
  detail: (integrationId: string) => ['integrations', 'detail', integrationId] as const,
  syncLog: (integrationId: string, params?: Record<string, unknown>) => ['integrations', 'sync-log', integrationId, params ?? {}] as const,
  errors: (integrationId: string, params?: Record<string, unknown>) => ['integrations', 'errors', integrationId, params ?? {}] as const,
  mappings: (integrationId: string, params?: Record<string, unknown>) => ['integrations', 'mappings', integrationId, params ?? {}] as const,
} as const
