import { useQuery } from '@tanstack/react-query'
import { systemApi } from '../api/systemApi'

export function useSystemHealth() {
  return useQuery({
    queryKey: ['platform', 'system', 'health'],
    queryFn: systemApi.getHealth,
    refetchInterval: 30000,
  })
}

export function useSystemQueues() {
  return useQuery({
    queryKey: ['platform', 'system', 'queues'],
    queryFn: systemApi.getQueues,
    refetchInterval: 30000,
  })
}

export function useSystemErrors() {
  return useQuery({
    queryKey: ['platform', 'system', 'errors'],
    queryFn: systemApi.listErrors,
  })
}

export function useSystemLogs() {
  return useQuery({
    queryKey: ['platform', 'system', 'logs'],
    queryFn: systemApi.listLogs,
  })
}

export function useSystemMetrics() {
  return useQuery({
    queryKey: ['platform', 'system', 'metrics'],
    queryFn: systemApi.getMetrics,
    refetchInterval: 30000,
  })
}
