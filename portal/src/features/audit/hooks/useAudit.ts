import { useQuery } from '@tanstack/react-query'
import { auditApi } from '../api/auditApi'

export function useAuditLogs() {
  return useQuery({
    queryKey: ['platform', 'audit', 'logs'],
    queryFn: auditApi.listAuditLogs,
  })
}
