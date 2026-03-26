export type AuditAction = 'CREATE' | 'UPDATE' | 'DELETE' | 'LOGIN' | 'EXPORT' | 'OTHER'

export interface AuditLogResponse {
  id: string
  tenantId: string
  action: AuditAction
  entity?: string
  entityId?: string
  description: string
  performedBy: string
  userRole?: string
  method?: string
  url?: string
  statusCode?: number
  ipAddress?: string
  durationMs?: number
  changes?: {
    before?: Record<string, unknown>
    after?: Record<string, unknown>
  }
  timestamp: string
}

export interface ListAuditLogsParams {
  cursor?: string
  limit?: number
  entity?: string
  action?: string
  userId?: string
  from?: string
  to?: string
  search?: string
}

export interface PaginatedAuditLogs {
  logs: AuditLogResponse[]
  nextCursor?: string
  total: number
}

export interface AuditActionSummaryItem {
  action: string
  count: number
}

export interface CreateAuditExportPayload {
  format: 'csv' | 'json'
  filters?: Omit<ListAuditLogsParams, 'cursor' | 'limit'>
}

export interface AuditExportJobResponse {
  id: string
  tenantId: string
  requestedBy: string
  format: 'csv' | 'json'
  status: 'queued' | 'processing' | 'completed' | 'failed'
  queuedAt: string
  startedAt?: string
  completedAt?: string
  rowCount?: number
  downloadUrl?: string
  errorMessage?: string
}
