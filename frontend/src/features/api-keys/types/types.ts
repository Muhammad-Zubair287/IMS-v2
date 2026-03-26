import type { PaginationParams } from '@/types'

export type ApiKeyStatus = 'active' | 'revoked' | 'expired'

export interface ApiKeyItem {
  id: string
  name: string
  status: ApiKeyStatus
  scopes: string[]
  lastUsedAt?: string
  expiresAt?: string
  createdAt: string
  updatedAt: string
}

export interface ApiKeyListParams extends PaginationParams {
  search?: string
  status?: ApiKeyStatus
}

export interface CreateApiKeyRequest {
  name: string
  scopes: string[]
  expiresAt?: string
  allowedIps?: string[]
}

export interface CreateApiKeyResponse {
  key: ApiKeyItem
  plainTextKey: string
}