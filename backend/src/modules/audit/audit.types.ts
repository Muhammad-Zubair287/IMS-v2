export type AuditAction = 'CREATE' | 'UPDATE' | 'DELETE' | 'LOGIN' | 'EXPORT' | 'OTHER'

export interface AuditLogResponse {
  id: string
  tenantId: string
  action: AuditAction            // derived from HTTP method
  entity?: string
  entityId?: string
  description: string            // human-readable: e.g. "Created product"
  performedBy: string            // userEmail
  userRole?: string
  ipAddress?: string
  durationMs?: number
  timestamp: string              // ISO 8601
}

export interface AuditActionSummaryItem {
  action: string
  count: number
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
