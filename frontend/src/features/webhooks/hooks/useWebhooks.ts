import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  createWebhook,
  deleteWebhook,
  fetchWebhooks,
  testWebhook,
  updateWebhook,
} from '../api/webhooks.api'
import type {
  CreateWebhookRequest,
  UpdateWebhookRequest,
  WebhookListParams,
} from '../types/types'

export const WEBHOOKS_QUERY_KEY = 'webhooks'

export function useWebhooks(params: WebhookListParams = {}) {
  return useQuery({
    queryKey: [WEBHOOKS_QUERY_KEY, params],
    queryFn: () => fetchWebhooks(params),
    placeholderData: keepPreviousData,
    staleTime: 1000 * 60,
  })
}

export function useCreateWebhook() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: CreateWebhookRequest) => createWebhook(body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: [WEBHOOKS_QUERY_KEY] })
    },
  })
}

export function useUpdateWebhook() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: UpdateWebhookRequest }) => updateWebhook(id, body),
    onSuccess: (_data, { id }) => {
      qc.invalidateQueries({ queryKey: [WEBHOOKS_QUERY_KEY] })
      qc.invalidateQueries({ queryKey: [WEBHOOKS_QUERY_KEY, id] })
    },
  })
}

export function useDeleteWebhook() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => deleteWebhook(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: [WEBHOOKS_QUERY_KEY] })
    },
  })
}

export function useTestWebhook() {
  return useMutation({
    mutationFn: (id: string) => testWebhook(id),
  })
}