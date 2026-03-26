export interface IntegrationSummary {
  type: 'amazon' | 'shopify' | 'erp'
  status: 'connected' | 'disconnected' | 'error'
  lastSyncAt?: string
}

export interface ErpConnector {
  key: string
  name: string
}

export interface ProviderAuthStartResponse {
  provider: 'amazon' | 'shopify' | 'erp'
  authUrl: string
  state: string
}

export interface ProviderCallbackResponse {
  connected: boolean
  provider: 'amazon' | 'shopify' | 'erp'
}

export interface ShopifyLocation {
  id: string
  name: string
}

export interface AmazonMarketplace {
  id: string
  name: string
  region: string
}

export interface AmazonInventoryItem {
  mappingId: string
  imsProductId: string
  externalProductId: string
  externalSku?: string
  warehouseId: string
  quantity: number
}

export interface AmazonInventorySetResult {
  queued: boolean
  submitted: number
}

export interface ShopifyWebhookLifecycleResult {
  updated: boolean
  registeredTopics: string[]
}
