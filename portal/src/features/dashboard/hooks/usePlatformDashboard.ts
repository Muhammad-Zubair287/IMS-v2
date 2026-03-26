import { useQuery } from '@tanstack/react-query'
import { dashboardApi } from '../api/dashboardApi'

export function usePlatformDashboard() {
  return useQuery({
    queryKey: ['platform', 'dashboard'],
    queryFn: dashboardApi.getDashboard,
    refetchInterval: 60_000, // refresh every minute
  })
}
