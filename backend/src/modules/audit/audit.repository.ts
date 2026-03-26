import type { FilterQuery, QueryOptions } from 'mongoose'
import { BaseRepository } from '@/repositories/BaseRepository'
import { AuditExportJob, AuditLog } from '@/models'
import type { IAuditLog } from '@/models/AuditLog'
import type { IAuditExportJob } from '@/models/AuditExportJob'
import { AppError } from '@/utils/errors'
import type { ListAuditLogsInput } from './audit.schema'

export class AuditRepository extends BaseRepository<IAuditLog> {
  constructor() {
    super(AuditLog as any)
  }

  // Audit entries are immutable: updates are not allowed.
  async updateById(): Promise<never> {
    throw new AppError(403, 'FORBIDDEN', 'Audit log entries are immutable')
  }

  // Audit entries are immutable: soft delete is not allowed.
  async softDelete(): Promise<never> {
    throw new AppError(403, 'FORBIDDEN', 'Audit log entries are immutable')
  }

  // Audit entries are immutable: hard delete is not allowed.
  async hardDelete(): Promise<never> {
    throw new AppError(403, 'FORBIDDEN', 'Audit log entries are immutable')
  }

  async listWithCursor(
    tenantId: string,
    filters: ListAuditLogsInput,
  ): Promise<{ logs: IAuditLog[]; nextCursor: string | undefined; total: number }> {
    const { cursor, limit = 50, entity, action, userId, from, to, search } = filters

    const baseFilter: FilterQuery<IAuditLog> = {}
    if (entity) baseFilter.entity = entity
    if (action) (baseFilter as Record<string, unknown>).action = action
    if (userId) baseFilter.userId = userId
    if (from || to) {
      const createdAtFilter: Record<string, Date> = {}
      if (from) createdAtFilter.$gte = new Date(from)
      if (to) createdAtFilter.$lte = new Date(to)
      ;(baseFilter as Record<string, unknown>).createdAt = createdAtFilter
    }
    if (search) {
      const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
      ;(baseFilter as Record<string, unknown>).$or = [
        { action: new RegExp(escaped, 'i') },
        { userEmail: new RegExp(escaped, 'i') },
        { entity: new RegExp(escaped, 'i') },
      ]
    }

    const paginatedFilter: FilterQuery<IAuditLog> = { ...baseFilter }
    if (cursor) {
      paginatedFilter._id = { $lt: cursor } as FilterQuery<IAuditLog>['_id']
    }

    const options: QueryOptions = { sort: { _id: -1 }, limit: limit + 1 }

    const [logs, total] = await Promise.all([
      this.find(tenantId, paginatedFilter, options),
      this.count(tenantId, baseFilter),
    ])

    const hasMore = logs.length > limit
    const items = hasMore ? logs.slice(0, limit) : logs

    return {
      logs: items,
      nextCursor: hasMore ? String(items[items.length - 1]._id) : undefined,
      total,
    }
  }

  async getById(tenantId: string, entryId: string): Promise<IAuditLog | null> {
    return this.findById(tenantId, entryId)
  }

  async listByEntity(
    tenantId: string,
    entityType: string,
    entityId: string,
    limit = 100,
  ): Promise<IAuditLog[]> {
    return this.find(
      tenantId,
      { entity: entityType, entityId } as FilterQuery<IAuditLog>,
      { sort: { _id: -1 }, limit },
    )
  }

  async listByUser(tenantId: string, userId: string, limit = 100): Promise<IAuditLog[]> {
    return this.find(tenantId, { userId } as FilterQuery<IAuditLog>, { sort: { _id: -1 }, limit })
  }

  async listActionSummary(tenantId: string, limit = 100): Promise<Array<{ action: string; count: number }>> {
    const rows = await (AuditLog as any).aggregate([
      { $match: { tenantId } },
      { $group: { _id: '$action', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: limit },
    ])

    return rows.map((row: any) => ({ action: String(row._id), count: Number(row.count) }))
  }

  async listByFiltersForExport(tenantId: string, filters: Partial<ListAuditLogsInput>): Promise<IAuditLog[]> {
    const baseFilter: FilterQuery<IAuditLog> = {}
    if (filters.entity) baseFilter.entity = filters.entity
    if (filters.action) (baseFilter as Record<string, unknown>).action = filters.action
    if (filters.userId) baseFilter.userId = filters.userId
    if (filters.from || filters.to) {
      const createdAtFilter: Record<string, Date> = {}
      if (filters.from) createdAtFilter.$gte = new Date(filters.from)
      if (filters.to) createdAtFilter.$lte = new Date(filters.to)
      ;(baseFilter as Record<string, unknown>).createdAt = createdAtFilter
    }
    if (filters.search) {
      const escaped = filters.search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
      ;(baseFilter as Record<string, unknown>).$or = [
        { action: new RegExp(escaped, 'i') },
        { userEmail: new RegExp(escaped, 'i') },
        { entity: new RegExp(escaped, 'i') },
      ]
    }

    return this.find(tenantId, baseFilter, { sort: { _id: -1 }, limit: 5000 })
  }

  async pseudonymizeUser(tenantId: string, userId: string, pseudonym: string): Promise<number> {
    const result = await (AuditLog as any).updateMany(
      { tenantId, userId },
      {
        $set: {
          userId: pseudonym,
          userEmail: `${pseudonym}@redacted.local`,
          impersonatedBy: undefined,
          impersonationSessionId: undefined,
        },
      },
    )
    return Number(result.modifiedCount ?? 0)
  }

  async purgeOlderThan(tenantId: string, cutoff: Date): Promise<number> {
    const result = await (AuditLog as any).deleteMany({ tenantId, createdAt: { $lt: cutoff } })
    return Number(result.deletedCount ?? 0)
  }
}

export class AuditExportJobRepository extends BaseRepository<IAuditExportJob> {
  constructor() {
    super(AuditExportJob as any)
  }

  async createQueued(
    tenantId: string,
    requestedBy: string,
    format: 'csv' | 'json',
    filters: Record<string, unknown>,
  ): Promise<IAuditExportJob> {
    return this.create({
      tenantId,
      requestedBy,
      format,
      status: 'queued',
      filters,
      queuedAt: new Date(),
    } as any)
  }

  async markProcessing(tenantId: string, jobId: string): Promise<IAuditExportJob | null> {
    return this.updateById(tenantId, jobId, {
      $set: {
        status: 'processing',
        startedAt: new Date(),
      },
    })
  }

  async markCompleted(
    tenantId: string,
    jobId: string,
    payload: {
      rowCount: number
      fileName: string
      mimeType: string
      storagePath: string
      downloadUrl: string
    },
  ): Promise<IAuditExportJob | null> {
    return this.updateById(tenantId, jobId, {
      $set: {
        status: 'completed',
        completedAt: new Date(),
        rowCount: payload.rowCount,
        fileName: payload.fileName,
        mimeType: payload.mimeType,
        storagePath: payload.storagePath,
        downloadUrl: payload.downloadUrl,
      },
    })
  }

  async markFailed(tenantId: string, jobId: string, errorMessage: string): Promise<IAuditExportJob | null> {
    return this.updateById(tenantId, jobId, {
      $set: {
        status: 'failed',
        completedAt: new Date(),
        errorMessage,
      },
    })
  }
}
