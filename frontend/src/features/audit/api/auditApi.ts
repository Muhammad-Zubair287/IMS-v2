import apiClient from '@/lib/axios'
import { AUDIT_ENDPOINTS } from '@/constants/endpoints'
import type {
  AuditActionSummaryItem,
  AuditExportJobResponse,
  AuditLogResponse,
  CreateAuditExportPayload,
  ListAuditLogsParams,
  PaginatedAuditLogs,
} from '../types'

export const auditApi = {
  list: async (params?: ListAuditLogsParams): Promise<PaginatedAuditLogs> => {
    const { data } = await apiClient.get<{
      success: true
      data: AuditLogResponse[]
      meta: { cursor?: string; total: number }
    }>(AUDIT_ENDPOINTS.LIST, { params })
    return { logs: data.data, nextCursor: data.meta?.cursor, total: data.meta?.total ?? 0 }
  },

  getById: async (entryId: string): Promise<AuditLogResponse> => {
    const { data } = await apiClient.get<{ success: true; data: AuditLogResponse }>(
      AUDIT_ENDPOINTS.DETAIL(entryId),
    )
    return data.data
  },

  listByEntity: async (entityType: string, entityId: string): Promise<AuditLogResponse[]> => {
    const { data } = await apiClient.get<{ success: true; data: AuditLogResponse[] }>(
      AUDIT_ENDPOINTS.ENTITY_HISTORY(entityType, entityId),
    )
    return data.data
  },

  listByUser: async (userId: string): Promise<AuditLogResponse[]> => {
    const { data } = await apiClient.get<{ success: true; data: AuditLogResponse[] }>(
      AUDIT_ENDPOINTS.USER_HISTORY(userId),
    )
    return data.data
  },

  listActions: async (): Promise<AuditActionSummaryItem[]> => {
    const { data } = await apiClient.get<{ success: true; data: AuditActionSummaryItem[] }>(AUDIT_ENDPOINTS.ACTIONS)
    return data.data
  },

  createExportJob: async (payload: CreateAuditExportPayload): Promise<AuditExportJobResponse> => {
    const { data } = await apiClient.post<{ success: true; data: AuditExportJobResponse }>(
      AUDIT_ENDPOINTS.EXPORT,
      payload,
    )
    return data.data
  },

  getExportJob: async (jobId: string): Promise<AuditExportJobResponse> => {
    const { data } = await apiClient.get<{ success: true; data: AuditExportJobResponse }>(
      AUDIT_ENDPOINTS.EXPORT_JOB(jobId),
    )
    return data.data
  },

  gdprEraseUser: async (userId: string): Promise<{ erasedCount: number }> => {
    const { data } = await apiClient.post<{ success: true; data: { erasedCount: number } }>(
      AUDIT_ENDPOINTS.GDPR_ERASE(userId),
    )
    return data.data
  },

  gdprExportUser: async (userId: string): Promise<AuditLogResponse[]> => {
    const { data } = await apiClient.get<{ success: true; data: AuditLogResponse[] }>(
      AUDIT_ENDPOINTS.GDPR_EXPORT(userId),
    )
    return data.data
  },

  gdprFullExport: async (): Promise<AuditExportJobResponse> => {
    const { data } = await apiClient.post<{ success: true; data: AuditExportJobResponse }>(
      AUDIT_ENDPOINTS.GDPR_FULL_EXPORT,
    )
    return data.data
  },
}
