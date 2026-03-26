import api from '@/lib/axios'
import { PLATFORM_ENDPOINTS } from '@/constants/endpoints'
import type { ApiSuccess, DashboardData } from '@/types'

export const dashboardApi = {
  getDashboard: async (): Promise<DashboardData> => {
    const { data } = await api.get<ApiSuccess<DashboardData>>(PLATFORM_ENDPOINTS.DASHBOARD)
    return data.data
  },
}
