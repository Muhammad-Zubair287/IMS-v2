import apiClient from '@/lib/axios'
import { WEBHOOK_ENDPOINTS } from '@/constants/endpoints'
import type { ApiSuccess } from '@/types'
import type {
  CreateWebhookRequest,
  TestWebhookResponse,
  UpdateWebhookRequest,
  WebhookEndpoint,
  WebhookListParams,
  WebhookListResponse,
} from '../types/types'

export async function fetchWebhooks(params: WebhookListParams = {}): Promise<WebhookListResponse> {
  const res = await apiClient.get<ApiSuccess<WebhookEndpoint[]>>(WEBHOOK_ENDPOINTS.LIST, { params })
  return {
    webhooks: res.data.data,
    meta: res.data.meta ?? {},
  }
}

export async function createWebhook(body: CreateWebhookRequest): Promise<WebhookEndpoint> {
  const res = await apiClient.post<ApiSuccess<WebhookEndpoint>>(WEBHOOK_ENDPOINTS.CREATE, body)
  return res.data.data
}

export async function updateWebhook(id: string, body: UpdateWebhookRequest): Promise<WebhookEndpoint> {
  const res = await apiClient.put<ApiSuccess<WebhookEndpoint>>(WEBHOOK_ENDPOINTS.UPDATE(id), body)
  return res.data.data
}

export async function deleteWebhook(id: string): Promise<void> {
  await apiClient.delete(WEBHOOK_ENDPOINTS.DELETE(id))
}

export async function testWebhook(id: string): Promise<TestWebhookResponse> {
  const res = await apiClient.post<ApiSuccess<TestWebhookResponse>>(WEBHOOK_ENDPOINTS.TEST(id))
  return res.data.data
}