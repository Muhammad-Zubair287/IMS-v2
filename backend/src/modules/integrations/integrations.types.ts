export interface IntegrationDetail {
  id: string
  type: 'amazon' | 'shopify' | 'erp'
  status: 'connected' | 'disconnected' | 'error' | 'rate_limited'
  lastSyncAt?: string
  errorCount: number
  rateLimitedUntil?: string
}

export interface IntegrationSettingsInput {
  warehouseMapping?: Record<string, string>
  syncFrequency?: 'realtime' | 'hourly' | 'daily'
  syncEnabled?: boolean
}

export interface IntegrationSyncLogItem {
  id: string
  status: 'queued' | 'processing' | 'success' | 'failed' | 'duplicate' | 'skipped'
  eventType: string
  createdAt: string
  errorCode?: string
  errorMessage?: string
  externalId?: string
  nextRetryAt?: string
}

export interface ReceiveWebhookResult {
  received: boolean
  duplicate: boolean
  queued: boolean
  rateLimited: boolean
  retryAt?: string
}

export interface ProductMappingItem {
  id: string
  imsProductId: string
  imsVariantSku?: string
  externalProductId: string
  externalVariantId?: string
  externalSku?: string
  syncEnabled: boolean
  lastSyncedAt?: string
  lastSyncedQty?: number
  notes?: string
  createdAt: string
  updatedAt: string
}

export interface AutoMatchMappingsResult {
  created: number
  skipped: number
}
