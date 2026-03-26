import api from '@/lib/axios'
import { PLATFORM_ENDPOINTS } from '@/constants/endpoints'
import type { ApiSuccess } from '@/types'
import type { BetaProgrammeItem, FeatureFlag } from '../types'

export const flagsApi = {
  listFlags: async () => {
    const { data } = await api.get<ApiSuccess<{ flags: FeatureFlag[] }>>(PLATFORM_ENDPOINTS.FLAGS)
    return data.data.flags
  },

  listBetaProgramme: async () => {
    const { data } = await api.get<ApiSuccess<{ flags: BetaProgrammeItem[] }>>(PLATFORM_ENDPOINTS.FLAGS_BETA_PROGRAMME)
    return data.data.flags
  },

  listOverrides: async (key: string) => {
    const { data } = await api.get<ApiSuccess<{ overrides: Array<{ tenantId: string; enabled: boolean }> }>>(PLATFORM_ENDPOINTS.FLAG_OVERRIDES(key))
    return data.data.overrides
  },
}
