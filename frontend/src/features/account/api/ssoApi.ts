import apiClient from '@/lib/axios'
import { SETTINGS_ENDPOINTS } from '@/constants/endpoints'
import type { SsoConfigResponse, SsoConfigUpdateInput, SsoTestInput, SsoTestResponse } from '../types/sso.types'

export const ssoApi = {
  getConfig: async (): Promise<SsoConfigResponse | null> => {
    const { data } = await apiClient.get<{ success: true; data: SsoConfigResponse | null }>(SETTINGS_ENDPOINTS.SSO_GET)
    return data.data
  },

  updateConfig: async (payload: SsoConfigUpdateInput): Promise<SsoConfigResponse> => {
    const { data } = await apiClient.put<{ success: true; data: SsoConfigResponse }>(SETTINGS_ENDPOINTS.SSO_PUT, payload)
    return data.data
  },

  testConfig: async (payload: SsoTestInput): Promise<SsoTestResponse> => {
    const { data } = await apiClient.post<{ success: true; data: SsoTestResponse }>(SETTINGS_ENDPOINTS.SSO_TEST, payload)
    return data.data
  },
}
