import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  createApiKey,
  fetchApiKeys,
  revokeApiKey,
  rotateApiKey,
} from '../api/apiKeys.api'
import type { ApiKeyListParams, CreateApiKeyRequest } from '../types/types'

export const API_KEYS_QUERY_KEY = 'api-keys'

export function useApiKeys(params: ApiKeyListParams = {}, enabled = true) {
  return useQuery({
    queryKey: [API_KEYS_QUERY_KEY, params],
    queryFn: () => fetchApiKeys(params),
    enabled,
    staleTime: 60 * 1000,
  })
}

export function useCreateApiKey() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: CreateApiKeyRequest) => createApiKey(body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: [API_KEYS_QUERY_KEY] })
    },
  })
}

export function useRevokeApiKey() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => revokeApiKey(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: [API_KEYS_QUERY_KEY] })
    },
  })
}

export function useRotateApiKey() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => rotateApiKey(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: [API_KEYS_QUERY_KEY] })
    },
  })
}