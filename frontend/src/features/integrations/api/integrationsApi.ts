import apiClient from '@/lib/axios'
import { INTEGRATION_ENDPOINTS } from '@/constants/endpoints'
import type { ApiSuccess } from '@/types/api.types'
import type {
  AutoMatchMappingsInput,
  AutoMatchMappingsResult,
  CreateProductMappingInput,
  IntegrationDetail,
  IntegrationErrorItem,
  IntegrationSettingsInput,
  IntegrationSyncLogParams,
  IntegrationSyncLogResponse,
  ProductMappingItem,
  UpdateProductMappingInput,
} from '../types'

export const integrationsApi = {
  list: async (): Promise<IntegrationDetail[]> => {
    const { data } = await apiClient.get<ApiSuccess<IntegrationDetail[]>>(
      INTEGRATION_ENDPOINTS.MANAGEMENT_LIST,
    )
    return data.data
  },

  getById: async (id: string): Promise<IntegrationDetail> => {
    const { data } = await apiClient.get<ApiSuccess<IntegrationDetail>>(
      INTEGRATION_ENDPOINTS.DETAIL(id),
    )
    return data.data
  },

  updateSettings: async (id: string, payload: IntegrationSettingsInput): Promise<IntegrationDetail> => {
    const { data } = await apiClient.patch<ApiSuccess<IntegrationDetail>>(
      INTEGRATION_ENDPOINTS.SETTINGS(id),
      payload,
    )
    return data.data
  },

  triggerSync: async (id: string): Promise<{ accepted: boolean }> => {
    const { data } = await apiClient.post<ApiSuccess<{ accepted: boolean }>>(
      INTEGRATION_ENDPOINTS.TRIGGER_SYNC(id),
      {},
    )
    return data.data
  },

  getSyncLog: async (id: string, params: IntegrationSyncLogParams = {}): Promise<IntegrationSyncLogResponse> => {
    const { data } = await apiClient.get<ApiSuccess<IntegrationSyncLogResponse['rows']>>(
      INTEGRATION_ENDPOINTS.SYNC_LOG(id),
      { params },
    )
    return {
      rows: data.data,
      nextCursor: data.meta?.cursor,
      total: data.meta?.total ?? data.data.length,
    }
  },

  getErrors: async (id: string): Promise<IntegrationErrorItem[]> => {
    const { data } = await apiClient.get<ApiSuccess<IntegrationErrorItem[]>>(
      INTEGRATION_ENDPOINTS.ERRORS(id),
    )
    return data.data
  },

  clearErrors: async (id: string): Promise<{ cleared: number }> => {
    const { data } = await apiClient.post<ApiSuccess<{ cleared: number }>>(
      INTEGRATION_ENDPOINTS.CLEAR_ERRORS(id),
      {},
    )
    return data.data
  },

  reconnect: async (id: string): Promise<IntegrationDetail> => {
    const { data } = await apiClient.post<ApiSuccess<IntegrationDetail>>(
      INTEGRATION_ENDPOINTS.RECONNECT(id),
      {},
    )
    return data.data
  },

  disconnect: async (id: string): Promise<{ disconnected: true }> => {
    const { data } = await apiClient.delete<ApiSuccess<{ disconnected: true }>>(
      INTEGRATION_ENDPOINTS.DISCONNECT(id),
    )
    return data.data
  },

  listMappings: async (id: string): Promise<ProductMappingItem[]> => {
    const { data } = await apiClient.get<ApiSuccess<ProductMappingItem[]>>(
      INTEGRATION_ENDPOINTS.MAPPINGS_LIST(id),
    )
    return data.data
  },

  createMapping: async (id: string, payload: CreateProductMappingInput): Promise<ProductMappingItem> => {
    const { data } = await apiClient.post<ApiSuccess<ProductMappingItem>>(
      INTEGRATION_ENDPOINTS.MAPPINGS_CREATE(id),
      payload,
    )
    return data.data
  },

  updateMapping: async (
    id: string,
    mappingId: string,
    payload: UpdateProductMappingInput,
  ): Promise<ProductMappingItem> => {
    const { data } = await apiClient.patch<ApiSuccess<ProductMappingItem>>(
      INTEGRATION_ENDPOINTS.MAPPINGS_UPDATE(id, mappingId),
      payload,
    )
    return data.data
  },

  deleteMapping: async (id: string, mappingId: string): Promise<{ deleted: true }> => {
    const { data } = await apiClient.delete<ApiSuccess<{ deleted: true }>>(
      INTEGRATION_ENDPOINTS.MAPPINGS_DELETE(id, mappingId),
    )
    return data.data
  },

  autoMatchMappings: async (id: string, payload: AutoMatchMappingsInput = {}): Promise<AutoMatchMappingsResult> => {
    const { data } = await apiClient.post<ApiSuccess<AutoMatchMappingsResult>>(
      INTEGRATION_ENDPOINTS.MAPPINGS_AUTO_MATCH(id),
      payload,
    )
    return data.data
  },
}
