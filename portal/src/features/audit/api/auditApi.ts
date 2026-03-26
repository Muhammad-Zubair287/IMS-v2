import api from '@/lib/axios'
import { PLATFORM_ENDPOINTS } from '@/constants/endpoints'
import type { ApiSuccess } from '@/types'
import type { AuditLogItem } from '../types'

export const auditApi = {
  listAuditLogs: async () => {
    const { data } = await api.get<ApiSuccess<{ logs: AuditLogItem[] }>>(PLATFORM_ENDPOINTS.AUDIT_LOGS)
    return data.data.logs
  },
}
