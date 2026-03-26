import { AuditRepository } from './audit.repository'
import { AuditExportJobRepository } from './audit.repository'
import { promises as fs } from 'node:fs'
import * as path from 'node:path'
import crypto from 'node:crypto'
import type { IAuditLog } from '@/models/AuditLog'
import { NotFoundError } from '@/utils/errors'
import { TIERS } from '@/constants'
import type {
  AuditAction,
  AuditActionSummaryItem,
  AuditExportJobResponse,
  AuditLogResponse,
} from './audit.types'
import type { CreateAuditExportInput, ListAuditLogsInput } from './audit.schema'

const repo = new AuditRepository()
const exportRepo = new AuditExportJobRepository()

const AUDIT_EXPORT_DIR = path.resolve(process.cwd(), 'tmp', 'audit-exports')

const RETENTION_DAYS_BY_TIER: Record<string, number> = {
  [TIERS.STARTER]: 90,
  [TIERS.GROWTH]: 365 * 2,
  [TIERS.ENTERPRISE]: 365 * 7,
}

function toIsoOrUndefined(value?: Date): string | undefined {
  return value ? value.toISOString() : undefined
}

function toExportJobResponse(job: any): AuditExportJobResponse {
  return {
    id: String(job._id),
    tenantId: job.tenantId,
    requestedBy: job.requestedBy,
    format: job.format,
    status: job.status,
    queuedAt: new Date(job.queuedAt).toISOString(),
    startedAt: toIsoOrUndefined(job.startedAt),
    completedAt: toIsoOrUndefined(job.completedAt),
    rowCount: job.rowCount,
    downloadUrl: job.downloadUrl,
    errorMessage: job.errorMessage,
  }
}

function toSerializableAuditRecord(log: IAuditLog): Record<string, unknown> {
  return {
    id: String(log._id),
    tenantId: log.tenantId,
    userId: log.userId,
    userEmail: log.userEmail,
    userRole: log.userRole,
    method: log.method,
    url: log.url,
    statusCode: log.statusCode,
    action: log.action,
    entity: log.entity,
    entityId: log.entityId,
    ipAddress: log.ipAddress,
    userAgent: log.userAgent,
    requestId: log.requestId,
    durationMs: log.durationMs,
    createdAt: log.createdAt.toISOString(),
  }
}

function toCsv(rows: Record<string, unknown>[]): string {
  if (rows.length === 0) {
    return 'id,tenantId,userId,userEmail,userRole,method,url,statusCode,action,entity,entityId,ipAddress,userAgent,requestId,durationMs,createdAt\n'
  }

  const headers = Object.keys(rows[0])
  const lines = [headers.join(',')]

  for (const row of rows) {
    const values = headers.map((header) => {
      const value = row[header]
      const text = value === undefined || value === null ? '' : String(value)
      const escaped = text.replace(/"/g, '""')
      return `"${escaped}"`
    })
    lines.push(values.join(','))
  }

  return `${lines.join('\n')}\n`
}

async function processAuditExportJob(tenantId: string, jobId: string): Promise<void> {
  const job = await exportRepo.markProcessing(tenantId, jobId)
  if (!job) return

  try {
    const logs = await repo.listByFiltersForExport(tenantId, (job.filters ?? {}) as Partial<ListAuditLogsInput>)
    const records = logs.map(toSerializableAuditRecord)

    await fs.mkdir(AUDIT_EXPORT_DIR, { recursive: true })

    const extension = job.format === 'json' ? 'json' : 'csv'
    const fileName = `audit-export-${tenantId}-${jobId}.${extension}`
    const storagePath = path.join(AUDIT_EXPORT_DIR, fileName)
    const content = job.format === 'json'
      ? JSON.stringify(records, null, 2)
      : toCsv(records)

    await fs.writeFile(storagePath, content, 'utf-8')

    const downloadUrl = `/api/v2/audit-logs/export/jobs/${jobId}/download`
    await exportRepo.markCompleted(tenantId, jobId, {
      rowCount: records.length,
      fileName,
      mimeType: job.format === 'json' ? 'application/json' : 'text/csv',
      storagePath,
      downloadUrl,
    })
  } catch (error) {
    await exportRepo.markFailed(
      tenantId,
      jobId,
      error instanceof Error ? error.message : 'Unknown audit export job failure',
    )
  }
}

// Map HTTP method → UI action category
function deriveAction(method: string, action: string): AuditAction {
  const upper = method.toUpperCase()
  if (action.includes('login')) return 'LOGIN'
  if (action.includes('export')) return 'EXPORT'
  if (upper === 'POST') return 'CREATE'
  if (upper === 'PUT' || upper === 'PATCH') return 'UPDATE'
  if (upper === 'DELETE') return 'DELETE'
  return 'OTHER'
}

// Convert "products.create" → "Created product"
function deriveDescription(action: string): string {
  const [entity, verb] = action.split('.')
  const entityLabel = entity ? entity.charAt(0).toUpperCase() + entity.slice(1).replace(/_/g, ' ') : 'Record'
  if (!verb) return action
  const verbMap: Record<string, string> = {
    create: 'Created',
    update: 'Updated',
    delete: 'Deleted',
    login: 'Logged in',
    logout: 'Logged out',
    export: 'Exported',
    import: 'Imported',
    approve: 'Approved',
    reject: 'Rejected',
    transfer: 'Transferred',
  }
  return `${verbMap[verb] ?? verb} ${entityLabel.toLowerCase()}`
}

function toAuditLogResponse(log: IAuditLog): AuditLogResponse {
  return {
    id: String(log._id),
    tenantId: log.tenantId,
    action: deriveAction(log.method, log.action),
    entity: log.entity,
    entityId: log.entityId,
    description: deriveDescription(log.action),
    performedBy: log.userEmail ?? log.userId ?? 'System',
    userRole: log.userRole,
    ipAddress: log.ipAddress,
    durationMs: log.durationMs,
    timestamp: log.createdAt.toISOString(),
  }
}

export const auditService = {
  async list(
    tenantId: string,
    query: ListAuditLogsInput,
  ): Promise<{ logs: AuditLogResponse[]; nextCursor: string | undefined; total: number }> {
    const { logs, nextCursor, total } = await repo.listWithCursor(tenantId, query)
    return {
      logs: logs.map(toAuditLogResponse),
      nextCursor,
      total,
    }
  },

  async getById(tenantId: string, entryId: string): Promise<AuditLogResponse> {
    const log = await repo.getById(tenantId, entryId)
    if (!log) throw new NotFoundError('Audit log entry')
    return toAuditLogResponse(log)
  },

  async listByEntity(
    tenantId: string,
    entityType: string,
    entityId: string,
  ): Promise<AuditLogResponse[]> {
    const logs = await repo.listByEntity(tenantId, entityType, entityId)
    return logs.map(toAuditLogResponse)
  },

  async listByUser(tenantId: string, userId: string): Promise<AuditLogResponse[]> {
    const logs = await repo.listByUser(tenantId, userId)
    return logs.map(toAuditLogResponse)
  },

  async listActions(tenantId: string): Promise<AuditActionSummaryItem[]> {
    return repo.listActionSummary(tenantId)
  },

  async createExportJob(
    tenantId: string,
    requestedBy: string,
    payload: CreateAuditExportInput,
  ): Promise<AuditExportJobResponse> {
    const job = await exportRepo.createQueued(tenantId, requestedBy, payload.format, payload.filters ?? {})

    setImmediate(() => {
      void processAuditExportJob(tenantId, String(job._id))
    })

    return toExportJobResponse(job)
  },

  async getExportJob(tenantId: string, jobId: string): Promise<AuditExportJobResponse> {
    const job = await exportRepo.findById(tenantId, jobId)
    if (!job) throw new NotFoundError('Audit export job')
    return toExportJobResponse(job)
  },

  async getExportDownload(tenantId: string, jobId: string): Promise<{
    fileName: string
    mimeType: string
    storagePath: string
    downloadUrl: string
  }> {
    const job = await exportRepo.findById(tenantId, jobId)
    if (!job) throw new NotFoundError('Audit export job')
    if (job.status !== 'completed' || !job.storagePath || !job.fileName || !job.mimeType || !job.downloadUrl) {
      throw new NotFoundError('Audit export file')
    }
    return {
      fileName: job.fileName,
      mimeType: job.mimeType,
      storagePath: job.storagePath,
      downloadUrl: job.downloadUrl,
    }
  },

  async gdprEraseUser(tenantId: string, userId: string): Promise<{ pseudonym: string; updated: number }> {
    const hash = crypto.createHash('sha256').update(`${tenantId}:${userId}`).digest('hex').slice(0, 16)
    const pseudonym = `redacted_${hash}`
    const updated = await repo.pseudonymizeUser(tenantId, userId, pseudonym)
    return { pseudonym, updated }
  },

  async gdprExportUser(tenantId: string, userId: string): Promise<Record<string, unknown>[]> {
    const logs = await repo.listByUser(tenantId, userId)
    return logs.map(toSerializableAuditRecord)
  },

  async gdprFullExport(tenantId: string, requestedBy: string): Promise<AuditExportJobResponse> {
    return this.createExportJob(tenantId, requestedBy, {
      format: 'json',
      filters: {},
    })
  },

  async purgeByTierRetention(tenantId: string, tier: string): Promise<{ cutoff: string; deleted: number }> {
    const retentionDays = RETENTION_DAYS_BY_TIER[tier] ?? RETENTION_DAYS_BY_TIER[TIERS.ENTERPRISE]
    const cutoff = new Date(Date.now() - retentionDays * 24 * 60 * 60 * 1000)
    const deleted = await repo.purgeOlderThan(tenantId, cutoff)
    return { cutoff: cutoff.toISOString(), deleted }
  },
}
