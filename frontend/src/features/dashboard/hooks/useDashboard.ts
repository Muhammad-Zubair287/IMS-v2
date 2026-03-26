import { useQuery } from '@tanstack/react-query'
import { dashboardApi } from '../api/dashboardApi'
import type { DashboardData } from '../types'

export function useDashboardData(period: '7d' | '30d' | '90d' = '30d') {
  return useQuery<DashboardData>({
    queryKey: ['dashboard', 'stats', period],
    queryFn: () => dashboardApi.getStats(period),
    staleTime: 2 * 60 * 1_000,   // 2 minutes — dashboard data is near-realtime
    retry: 1,
  })
}
