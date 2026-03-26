/**
 * Input types for webhook operations
 */
export interface CreateWebhookInputType {
  name: string
  description?: string
  url: string
  secret: string
  events: string[]
  customHeaders?: Record<string, string>
  maxRetries?: number
  retryBackoffMultiplier?: number
}

export interface UpdateWebhookInputType {
  name?: string
  description?: string
  url?: string
  secret?: string
  events?: string[]
  customHeaders?: Record<string, string>
  status?: 'active' | 'inactive'
  maxRetries?: number
  retryBackoffMultiplier?: number
}

/**
 * Webhook API response (outbound to REST clients)
 */
export interface WebhookResponse {
  id: string
  tenantId: string
  name: string
  description?: string
  status: string
  url: string
  events: string[]
  customHeaders?: Record<string, string>
  maxRetries: number
  retryBackoffMultiplier: number
  totalDeliveries: number
  successfulDeliveries: number
  failedDeliveries: number
  lastDeliveredAt?: string  // ISO 8601
  lastFailedAt?: string
  lastErrorMessage?: string
  createdAt: string
  updatedAt: string
}

/**
 * Webhook delivery payload (sent to external endpoints)
 */
export interface WebhookDeliveryPayload {
  id: string
  type: string
  timestamp: string  // ISO 8601
  tenantId: string
  data: Record<string, unknown>
}

/**
 * Webhook event data — discriminated by event type
 */
export interface WebhookEventData {
  'product.created': {
    id: string
    sku: string
    name: string
  }
  'product.updated': {
    id: string
    sku: string
    name: string
  }
  'product.deleted': {
    id: string
    sku: string
  }
  'product.low_stock': {
    id: string
    sku: string
    name: string
    currentQty: number
    reorderPoint: number
  }
  'product.out_of_stock': {
    id: string
    sku: string
    name: string
  }
  'transaction.created': {
    id: string
    type: string
    productId: string
    productSku: string
    quantity: number
    totalCost: number
  }
  'transaction.completed': {
    id: string
    type: string
    productId: string
  }
  'transaction.rejected': {
    id: string
    type: string
    productId: string
    rejectionReason?: string
  }
  'webhook.test': {
    message: string
    timestamp: string
  }
}

/**
 * Inbound list params
 */
export interface ListWebhooksParams {
  cursor?: string
  limit?: number
  status?: 'active' | 'inactive' | 'failed'
  search?: string
}

export interface PaginatedWebhooks {
  webhooks: WebhookResponse[]
  nextCursor?: string
  total: number
}

/**
 * Delivery log entry (stored for audit + debugging)
 */
export interface WebhookDeliveryLog {
  id: string
  tenantId: string
  webhookId: string
  eventType: string
  payload: WebhookDeliveryPayload
  statusCode?: number
  responseBody?: string
  retryAttempt: number
  maxRetries: number
  nextRetryAt?: Date
  completedAt?: Date
  success: boolean
  errorMessage?: string
  createdAt: Date
}

export interface CreateApiKeyInputType {
  name: string
  description?: string
  scopes: string[]
  restrictedIps?: string[]
  rateLimitPerMinute?: number
  rateLimitPerDay?: number
  maxMonthlyRequests?: number
  expiryDate?: string
}

export interface UpdateApiKeyInputType {
  name?: string
  description?: string
  scopes?: string[]
  restrictedIps?: string[]
  rateLimitPerMinute?: number
  rateLimitPerDay?: number
  maxMonthlyRequests?: number
  expiryDate?: string
  status?: 'active' | 'inactive'
}

export interface ListApiKeysParams {
  status?: 'active' | 'inactive' | 'revoked' | 'expired'
  limit?: number
  cursor?: string
}

export interface ApiKeyResponse {
  id: string
  tenantId: string
  name: string
  description?: string
  status: string
  scopes: string[]
  restrictedIps?: string[]
  rateLimitPerMinute?: number
  rateLimitPerDay?: number
  maxMonthlyRequests?: number
  expiryDate?: string
  lastUsedAt?: string
  lastUsedIp?: string
  totalRequests: number
  failedAuthAttempts: number
  createdAt: string
  updatedAt: string
}
