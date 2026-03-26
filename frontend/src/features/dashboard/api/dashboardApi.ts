import apiClient from '@/lib/axios'
import { DASHBOARD_ENDPOINTS } from '@/constants/endpoints'
import type { DashboardData } from '../types'

export const dashboardApi = {
  getStats: async (period: '7d' | '30d' | '90d' = '30d'): Promise<DashboardData> => {
    const { data } = await apiClient.get<{ success: true; data: DashboardData }>(
      DASHBOARD_ENDPOINTS.STATS,
      { params: { period } },
    )
    return data.data
  },
}
