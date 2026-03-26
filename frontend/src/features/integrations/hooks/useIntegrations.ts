import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { integrationsApi } from '../api/integrationsApi'
import { integrationsQueryKeys } from '../utils/queryKeys'
import type {
  AutoMatchMappingsInput,
  CreateProductMappingInput,
  IntegrationSettingsInput,
  IntegrationSyncLogParams,
  UpdateProductMappingInput,
} from '../types'

export function useIntegrations() {
  return useQuery({
    queryKey: integrationsQueryKeys.management(),
    queryFn: () => integrationsApi.list(),
    staleTime: 60 * 1000,
    retry: 1,
  })
}

export function useIntegrationDetail(integrationId: string) {
  return useQuery({
    queryKey: integrationsQueryKeys.detail(integrationId),
    queryFn: () => integrationsApi.getById(integrationId),
    enabled: !!integrationId,
    staleTime: 60 * 1000,
    retry: 1,
  })
}

export function useIntegrationSyncLog(integrationId: string, params: IntegrationSyncLogParams = {}) {
  return useQuery({
    queryKey: integrationsQueryKeys.syncLog(integrationId, { ...params }),
    queryFn: () => integrationsApi.getSyncLog(integrationId, params),
    enabled: !!integrationId,
    staleTime: 30 * 1000,
    retry: 1,
  })
}

export function useIntegrationErrors(integrationId: string) {
  return useQuery({
    queryKey: integrationsQueryKeys.errors(integrationId),
    queryFn: () => integrationsApi.getErrors(integrationId),
    enabled: !!integrationId,
    staleTime: 30 * 1000,
    retry: 1,
  })
}

export function useProductMappings(integrationId: string) {
  return useQuery({
    queryKey: integrationsQueryKeys.mappings(integrationId),
    queryFn: () => integrationsApi.listMappings(integrationId),
    enabled: !!integrationId,
    staleTime: 60 * 1000,
    retry: 1,
  })
}

export function useUpdateIntegrationSettings() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ integrationId, payload }: { integrationId: string; payload: IntegrationSettingsInput }) =>
      integrationsApi.updateSettings(integrationId, payload),
    onSuccess: (_, { integrationId }) => {
      void queryClient.invalidateQueries({ queryKey: integrationsQueryKeys.management() })
      void queryClient.invalidateQueries({ queryKey: integrationsQueryKeys.detail(integrationId) })
    },
  })
}

export function useTriggerIntegrationSync() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (integrationId: string) => integrationsApi.triggerSync(integrationId),
    onSuccess: (_, integrationId) => {
      void queryClient.invalidateQueries({ queryKey: integrationsQueryKeys.detail(integrationId) })
      void queryClient.invalidateQueries({ queryKey: integrationsQueryKeys.syncLog(integrationId) })
    },
  })
}

export function useReconnectIntegration() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (integrationId: string) => integrationsApi.reconnect(integrationId),
    onSuccess: (_, integrationId) => {
      void queryClient.invalidateQueries({ queryKey: integrationsQueryKeys.management() })
      void queryClient.invalidateQueries({ queryKey: integrationsQueryKeys.detail(integrationId) })
    },
  })
}

export function useDisconnectIntegration() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (integrationId: string) => integrationsApi.disconnect(integrationId),
    onSuccess: (_, integrationId) => {
      void queryClient.invalidateQueries({ queryKey: integrationsQueryKeys.management() })
      void queryClient.invalidateQueries({ queryKey: integrationsQueryKeys.detail(integrationId) })
      void queryClient.invalidateQueries({ queryKey: integrationsQueryKeys.syncLog(integrationId) })
    },
  })
}

export function useClearIntegrationErrors() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (integrationId: string) => integrationsApi.clearErrors(integrationId),
    onSuccess: (_, integrationId) => {
      void queryClient.invalidateQueries({ queryKey: integrationsQueryKeys.errors(integrationId) })
      void queryClient.invalidateQueries({ queryKey: integrationsQueryKeys.detail(integrationId) })
    },
  })
}

export function useCreateProductMapping() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ integrationId, payload }: { integrationId: string; payload: CreateProductMappingInput }) =>
      integrationsApi.createMapping(integrationId, payload),
    onSuccess: (_, { integrationId }) => {
      void queryClient.invalidateQueries({ queryKey: integrationsQueryKeys.mappings(integrationId) })
      void queryClient.invalidateQueries({ queryKey: integrationsQueryKeys.detail(integrationId) })
    },
  })
}

export function useUpdateProductMapping() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({
      integrationId,
      mappingId,
      payload,
    }: {
      integrationId: string
      mappingId: string
      payload: UpdateProductMappingInput
    }) => integrationsApi.updateMapping(integrationId, mappingId, payload),
    onSuccess: (_, { integrationId }) => {
      void queryClient.invalidateQueries({ queryKey: integrationsQueryKeys.mappings(integrationId) })
      void queryClient.invalidateQueries({ queryKey: integrationsQueryKeys.detail(integrationId) })
    },
  })
}

export function useDeleteProductMapping() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ integrationId, mappingId }: { integrationId: string; mappingId: string }) =>
      integrationsApi.deleteMapping(integrationId, mappingId),
    onSuccess: (_, { integrationId }) => {
      void queryClient.invalidateQueries({ queryKey: integrationsQueryKeys.mappings(integrationId) })
      void queryClient.invalidateQueries({ queryKey: integrationsQueryKeys.detail(integrationId) })
    },
  })
}

export function useAutoMatchMappings() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({
      integrationId,
      payload,
    }: {
      integrationId: string
      payload?: AutoMatchMappingsInput
    }) => integrationsApi.autoMatchMappings(integrationId, payload),
    onSuccess: (_, { integrationId }) => {
      void queryClient.invalidateQueries({ queryKey: integrationsQueryKeys.mappings(integrationId) })
      void queryClient.invalidateQueries({ queryKey: integrationsQueryKeys.detail(integrationId) })
    },
  })
}
