export type IntegrationType = 'amazon' | 'shopify' | 'erp'

export type IntegrationStatus =
  | 'connected'
  | 'disconnected'
  | 'error'
  | 'rate_limited'

export interface IntegrationDetail {
  id: string
  type: IntegrationType
  status: IntegrationStatus
  lastSyncAt?: string
  errorCount: number
  rateLimitedUntil?: string
}

export interface IntegrationSettingsInput {
  warehouseMapping?: Record<string, string>
  syncFrequency?: 'realtime' | 'hourly' | 'daily'
  syncEnabled?: boolean
}

export type SyncLogStatus =
  | 'queued'
  | 'processing'
  | 'success'
  | 'failed'
  | 'duplicate'
  | 'skipped'

export interface IntegrationSyncLogItem {
  id: string
  status: SyncLogStatus
  eventType: string
  createdAt: string
  errorCode?: string
  errorMessage?: string
  externalId?: string
  nextRetryAt?: string
}

export interface IntegrationErrorItem {
  id: string
  status: SyncLogStatus
  eventType: string
  createdAt: string
  errorCode?: string
  errorMessage?: string
  externalId?: string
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

export interface CreateProductMappingInput {
  imsProductId: string
  imsVariantSku?: string
  externalProductId: string
  externalVariantId?: string
  externalSku?: string
  syncEnabled?: boolean
  notes?: string
}

export interface UpdateProductMappingInput {
  syncEnabled?: boolean
  notes?: string
}

export interface AutoMatchMappingsInput {
  dryRun?: boolean
}

export interface AutoMatchMappingsResult {
  created: number
  skipped: number
}

export interface IntegrationSyncLogParams {
  status?: SyncLogStatus
  cursor?: string
  limit?: number
}

export interface IntegrationSyncLogResponse {
  rows: IntegrationSyncLogItem[]
  nextCursor?: string
  total: number
}
