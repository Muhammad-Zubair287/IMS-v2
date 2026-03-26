import type { ApiMeta, PaginationParams } from '@/types'

export type WebhookStatus = 'active' | 'inactive' | 'error' | 'paused' | 'failed'

export interface WebhookEndpoint {
  id: string
  tenantId: string
  name: string
  description?: string
  status: WebhookStatus
  url: string
  events: string[]
  customHeaders?: Record<string, string>
  maxRetries: number
  retryBackoffMultiplier: number
  totalDeliveries: number
  successfulDeliveries: number
  failedDeliveries: number
  lastDeliveredAt?: string
  lastFailedAt?: string
  lastErrorMessage?: string
  createdAt: string
  updatedAt: string
}

export interface WebhookListParams extends PaginationParams {
  status?: WebhookStatus
  search?: string
}

export interface WebhookListResponse {
  webhooks: WebhookEndpoint[]
  meta: ApiMeta
}

export interface CreateWebhookRequest {
  name: string
  description?: string
  url: string
  secret: string
  events: string[]
  customHeaders?: Record<string, string>
  maxRetries?: number
  retryBackoffMultiplier?: number
}

export interface UpdateWebhookRequest {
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

export interface TestWebhookResponse {
  success: boolean
  payload: {
    id: string
    type: string
    timestamp: string
    tenantId: string
    data: Record<string, unknown>
  }
}