import apiClient from '@/lib/axios'
import { API_KEY_ENDPOINTS } from '@/constants/endpoints'
import type { ApiSuccess } from '@/types'
import type {
  ApiKeyItem,
  ApiKeyListParams,
  CreateApiKeyRequest,
  CreateApiKeyResponse,
} from '../types/types'

export async function fetchApiKeys(params: ApiKeyListParams = {}): Promise<ApiKeyItem[]> {
  const res = await apiClient.get<ApiSuccess<ApiKeyItem[]>>(API_KEY_ENDPOINTS.LIST, { params })
  return res.data.data
}

export async function createApiKey(body: CreateApiKeyRequest): Promise<CreateApiKeyResponse> {
  const res = await apiClient.post<ApiSuccess<CreateApiKeyResponse>>(API_KEY_ENDPOINTS.CREATE, body)
  return res.data.data
}

export async function revokeApiKey(id: string): Promise<void> {
  await apiClient.post(API_KEY_ENDPOINTS.REVOKE(id))
}

export async function rotateApiKey(id: string): Promise<CreateApiKeyResponse> {
  const res = await apiClient.post<ApiSuccess<CreateApiKeyResponse>>(API_KEY_ENDPOINTS.ROTATE(id))
  return res.data.data
}