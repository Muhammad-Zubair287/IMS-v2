import apiClient from '@/lib/axios'
import { CUSTOM_FIELD_ENDPOINTS } from '@/constants/endpoints'
import type {
  CreateCustomFieldPayload,
  CustomFieldSchemaItem,
  ListCustomFieldsParams,
  ReorderCustomFieldsPayload,
  UpdateCustomFieldPayload,
} from '../types'

export const customFieldApi = {
  list: async (params: ListCustomFieldsParams): Promise<CustomFieldSchemaItem[]> => {
    const { data } = await apiClient.get<{ success: true; data: CustomFieldSchemaItem[] }>(
      CUSTOM_FIELD_ENDPOINTS.LIST,
      { params },
    )
    return data.data
  },

  create: async (payload: CreateCustomFieldPayload): Promise<CustomFieldSchemaItem> => {
    const { data } = await apiClient.post<{ success: true; data: CustomFieldSchemaItem }>(
      CUSTOM_FIELD_ENDPOINTS.CREATE,
      payload,
    )
    return data.data
  },

  update: async (id: string, payload: UpdateCustomFieldPayload): Promise<CustomFieldSchemaItem> => {
    const { data } = await apiClient.patch<{ success: true; data: CustomFieldSchemaItem }>(
      CUSTOM_FIELD_ENDPOINTS.UPDATE(id),
      payload,
    )
    return data.data
  },

  remove: async (id: string): Promise<void> => {
    await apiClient.delete(CUSTOM_FIELD_ENDPOINTS.DELETE(id))
  },

  reactivate: async (id: string): Promise<CustomFieldSchemaItem> => {
    const { data } = await apiClient.post<{ success: true; data: CustomFieldSchemaItem }>(
      CUSTOM_FIELD_ENDPOINTS.REACTIVATE(id),
    )
    return data.data
  },

  reorder: async (id: string, params: ListCustomFieldsParams, payload: ReorderCustomFieldsPayload): Promise<void> => {
    await apiClient.patch(CUSTOM_FIELD_ENDPOINTS.REORDER(id), payload, { params })
  },
}
