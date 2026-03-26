import { promises as fs } from 'node:fs'
import * as path from 'node:path'
import { Product } from '@/models/Product'
import { Transaction } from '@/models/Transaction'
import { Supplier } from '@/models/Supplier'
import { Warehouse } from '@/models/Warehouse'
import { ReportJob } from '@/models/ReportJob'
import { ScheduledReport } from '@/models/ScheduledReport'
import { CustomReportConfig } from '@/models/CustomReportConfig'
import { reportQueue } from '@/queues'
import { getSocketServer } from '@/socket/socketServer'
import { AppError, NotFoundError } from '@/utils/errors'
import { ROLES } from '@/constants'
import type {
  ReportFilters,
  OverviewReport,
  TransactionsReport,
  StockValueReport,
  SupplierScorecardReport,
  WarehouseEfficiencyReport,
  DeadStockReport,
  ReportTypeCatalogItem,
  GenerateReportInput,
  QueuedReportResponse,
  ReportJobResponse,
  ReportTypeCode,
  ScheduledReportInput,
  ScheduledReportResponse,
  UpdateScheduledReportInput,
  CustomReportPreviewInput,
  CustomReportBuilderInput,
  CustomReportSaveInput,
  CustomReportConfigResponse,
  ReportFormat,
} from './report.types'

const TIER_RANK: Record<string, number> = {
  starter: 1,
  growth: 2,
  enterprise: 3,
}

const REPORT_EXPORT_DIR = path.resolve(process.cwd(), 'tmp', 'reports')

const CUSTOM_COLLECTION_ALLOWLIST: Record<string, any> = {
  products: Product,
  transactions: Transaction,
  suppliers: Supplier,
  warehouses: Warehouse,
}

const CUSTOM_FIELD_WHITELIST: Record<string, string[]> = {
  products: ['_id', 'sku', 'name', 'categoryId', 'status', 'purchasePrice', 'createdAt', 'updatedAt'],
  transactions: ['_id', 'type', 'status', 'productId', 'warehouseId', 'quantity', 'unitCost', 'totalCost', 'createdAt'],
  suppliers: ['_id', 'name', 'email', 'status', 'score', 'createdAt'],
  warehouses: ['_id', 'name', 'code', 'status', 'createdAt'],
}
const REPORT_CATALOG: Array<{
  code: ReportTypeCode
  name: string
  category: string
  requiredTier: 'starter' | 'growth' | 'enterprise'
  formats: Array<'pdf' | 'excel' | 'csv' | 'json'>
}> = [
  { code: 'stock_summary', name: 'Stock Summary', category: 'Inventory', requiredTier: 'starter', formats: ['pdf', 'excel', 'csv'] },
  { code: 'stock_movement', name: 'Stock Movement', category: 'Inventory', requiredTier: 'starter', formats: ['pdf', 'excel', 'csv'] },
  { code: 'low_stock', name: 'Low Stock & Reorder', category: 'Inventory', requiredTier: 'starter', formats: ['pdf', 'excel', 'csv'] },
  { code: 'stock_valuation', name: 'Stock Valuation', category: 'Financial', requiredTier: 'starter', formats: ['pdf', 'excel'] },
  { code: 'transaction_history', name: 'Transaction History', category: 'Operations', requiredTier: 'starter', formats: ['pdf', 'excel', 'csv'] },
  { code: 'audit_trail', name: 'Audit Trail', category: 'Compliance', requiredTier: 'starter', formats: ['pdf', 'csv'] },
  { code: 'stock_take', name: 'Stock Take Summary', category: 'Operations', requiredTier: 'growth', formats: ['pdf', 'excel'] },
  { code: 'discrepancy', name: 'Discrepancy Report', category: 'Operations', requiredTier: 'growth', formats: ['pdf', 'excel'] },
  { code: 'supplier_performance', name: 'Supplier Performance', category: 'Procurement', requiredTier: 'growth', formats: ['pdf', 'excel'] },
  { code: 'purchase_orders', name: 'Purchase Orders', category: 'Procurement', requiredTier: 'growth', formats: ['pdf', 'excel', 'csv'] },
  { code: 'warehouse_utilisation', name: 'Warehouse Utilisation', category: 'Operations', requiredTier: 'growth', formats: ['pdf', 'excel'] },
  { code: 'transfers', name: 'Transfer Report', category: 'Operations', requiredTier: 'growth', formats: ['pdf', 'excel', 'csv'] },
  { code: 'dead_stock', name: 'Dead Stock', category: 'Inventory', requiredTier: 'growth', formats: ['pdf', 'excel'] },
  { code: 'goods_receipts', name: 'Goods Receipts', category: 'Procurement', requiredTier: 'growth', formats: ['pdf', 'excel', 'csv'] },
  { code: 'user_activity', name: 'User Activity', category: 'Administration', requiredTier: 'growth', formats: ['pdf', 'excel'] },
  { code: 'integration_sync', name: 'Integration Sync Log', category: 'Technical', requiredTier: 'growth', formats: ['csv', 'json'] },
  { code: 'cogs', name: 'Cost of Goods Sold', category: 'Financial', requiredTier: 'enterprise', formats: ['pdf', 'excel'] },
  { code: 'abc_analysis', name: 'ABC Analysis', category: 'Inventory', requiredTier: 'enterprise', formats: ['pdf', 'excel'] },
  { code: 'demand_forecast', name: 'Demand Forecast', category: 'Forecasting', requiredTier: 'enterprise', formats: ['pdf', 'excel'] },
  { code: 'custom', name: 'Custom Report Builder', category: 'Custom', requiredTier: 'enterprise', formats: ['pdf', 'excel', 'csv', 'json'] },
]

function canAccessTier(userTier: string, requiredTier: string): boolean {
  return (TIER_RANK[userTier] ?? 0) >= (TIER_RANK[requiredTier] ?? 99)
}

function buildDownloadUrl(jobId: string): string {
  const publicBase = process.env.API_PUBLIC_BASE_URL ?? ''
  return `${publicBase}/api/v2/reports/jobs/${jobId}/file`
}

function toReportJobResponse(job: any): ReportJobResponse {
  return {
    id: String(job._id),
    tenantId: String(job.tenantId),
    requestedBy: String(job.requestedBy),
    type: job.type,
    format: job.format,
    status: job.status,
    progress: job.progress ?? 0,
    rowCount: job.rowCount,
    fileName: job.fileName,
    mimeType: job.mimeType,
    queuedAt: new Date(job.queuedAt).toISOString(),
    startedAt: job.startedAt ? new Date(job.startedAt).toISOString() : undefined,
    completedAt: job.completedAt ? new Date(job.completedAt).toISOString() : undefined,
    durationMs: job.durationMs,
    downloadUrl: job.downloadUrl,
    errorCode: job.errorCode,
    errorMessage: job.errorMessage,
  }
}

function buildTransactionMatch(tenantId: string, filters: ReportFilters): Record<string, unknown> {
  const match: Record<string, unknown> = { tenantId }

  if (filters.productId) match.productId = filters.productId
  if (filters.warehouseId) match.warehouseId = filters.warehouseId

  if (filters.from || filters.to) {
    const createdAt: Record<string, Date> = {}
    if (filters.from) createdAt.$gte = filters.from
    if (filters.to) createdAt.$lte = filters.to
    match.createdAt = createdAt
  }

  return match
}

function buildReportFiltersFromJobFilters(filters: GenerateReportInput['filters'] | undefined): ReportFilters {
  return {
    from: filters?.dateFrom,
    to: filters?.dateTo,
    warehouseId: filters?.warehouseIds?.[0],
    productId: filters?.productIds?.[0],
  }
}

function normalizeRow(row: Record<string, unknown>): Record<string, string | number | boolean> {
  const normalized: Record<string, string | number | boolean> = {}

  for (const [key, value] of Object.entries(row)) {
    if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
      normalized[key] = value
      continue
    }

    if (value === null || value === undefined) {
      normalized[key] = ''
      continue
    }

    normalized[key] = JSON.stringify(value)
  }

  return normalized
}

function toTabularRows(payload: unknown): Array<Record<string, string | number | boolean>> {
  if (Array.isArray(payload)) {
    return payload
      .filter((item): item is Record<string, unknown> => typeof item === 'object' && item !== null)
      .map((item) => normalizeRow(item))
  }

  if (typeof payload === 'object' && payload !== null) {
    return [normalizeRow(payload as Record<string, unknown>)]
  }

  return [{ value: String(payload) }]
}

function escapeCsv(value: string | number | boolean): string {
  const stringValue = String(value)
  if (stringValue.includes(',') || stringValue.includes('"') || stringValue.includes('\n')) {
    return `"${stringValue.replace(/"/g, '""')}"`
  }

  return stringValue
}

function serializePayload(
  format: GenerateReportInput['format'],
  payload: unknown,
): { buffer: Buffer; extension: string; mimeType: string; rowCount: number } {
  const rows = toTabularRows(payload)
  const rowCount = rows.length

  if (format === 'json') {
    const jsonBody = JSON.stringify(payload, null, 2)
    return {
      buffer: Buffer.from(jsonBody, 'utf-8'),
      extension: 'json',
      mimeType: 'application/json',
      rowCount,
    }
  }

  const headers = Array.from(new Set(rows.flatMap((row) => Object.keys(row))))
  const csvHeader = headers.join(',')
  const csvRows = rows.map((row) => headers.map((header) => escapeCsv(row[header] ?? '')).join(','))
  const csvBody = [csvHeader, ...csvRows].join('\n')

  if (format === 'excel') {
    return {
      buffer: Buffer.from(csvBody, 'utf-8'),
      extension: 'csv',
      mimeType: 'text/csv',
      rowCount,
    }
  }

  if (format === 'pdf') {
    const textBody = `Report Export\n\n${JSON.stringify(payload, null, 2)}`
    return {
      buffer: Buffer.from(textBody, 'utf-8'),
      extension: 'txt',
      mimeType: 'text/plain',
      rowCount,
    }
  }

  return {
    buffer: Buffer.from(csvBody, 'utf-8'),
    extension: 'csv',
    mimeType: 'text/csv',
    rowCount,
  }
}

function formatScheduledReport(doc: any): ScheduledReportResponse {
  return {
    id: String(doc._id),
    tenantId: String(doc.tenantId),
    requestedBy: String(doc.requestedBy),
    type: doc.type,
    format: doc.format,
    filters: doc.filters ?? {},
    schedule: doc.schedule,
    isActive: Boolean(doc.isActive),
    lastRunAt: doc.lastRunAt ? new Date(doc.lastRunAt).toISOString() : undefined,
    nextRunAt: doc.nextRunAt ? new Date(doc.nextRunAt).toISOString() : undefined,
    createdAt: new Date(doc.createdAt).toISOString(),
    updatedAt: new Date(doc.updatedAt).toISOString(),
  }
}

function formatCustomConfig(doc: any): CustomReportConfigResponse {
  return {
    id: String(doc._id),
    tenantId: String(doc.tenantId),
    requestedBy: String(doc.requestedBy),
    name: doc.name,
    querySpec: doc.querySpec,
    format: doc.format,
    createdAt: new Date(doc.createdAt).toISOString(),
    updatedAt: new Date(doc.updatedAt).toISOString(),
  }
}

function getModelForCustomCollection(collection: string): any {
  const model = CUSTOM_COLLECTION_ALLOWLIST[collection]
  if (!model) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Collection is not allowed for custom reports.')
  }
  return model
}

function validateCustomFields(collection: string, fields: string[]): void {
  const allowed = CUSTOM_FIELD_WHITELIST[collection] ?? []
  const invalid = fields.filter((field) => !allowed.includes(field))
  if (invalid.length > 0) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Custom report contains non-whitelisted fields.', {
      invalidFields: invalid,
    })
  }
}

function computeNextRunAt(schedule: ScheduledReportInput['schedule']): Date {
  const now = new Date()
  const [hours, minutes] = schedule.time.split(':').map((part) => Number(part))
  const next = new Date(now)
  next.setUTCHours(hours, minutes, 0, 0)
  if (next <= now) {
    next.setUTCDate(next.getUTCDate() + 1)
  }
  return next
}

export const reportService = {
  async buildReportPayload(
    tenantId: string,
    type: ReportTypeCode,
    filters: GenerateReportInput['filters'] | undefined,
  ): Promise<unknown> {
    const normalizedFilters = buildReportFiltersFromJobFilters(filters)

    switch (type) {
      case 'stock_summary':
      case 'low_stock':
        return this.getOverview(tenantId, normalizedFilters)
      case 'stock_movement':
      case 'transaction_history':
      case 'audit_trail':
      case 'stock_take':
      case 'discrepancy':
      case 'transfers':
      case 'user_activity':
      case 'integration_sync':
        return this.getTransactions(tenantId, normalizedFilters)
      case 'stock_valuation':
      case 'cogs':
      case 'abc_analysis':
      case 'demand_forecast':
        return this.getStockValue(tenantId, normalizedFilters)
      case 'custom': {
        const customQuerySpec = (filters as Record<string, unknown> | undefined)?.customQuerySpec
        if (customQuerySpec) {
          return this.runCustomQuerySpec(tenantId, customQuerySpec as any, 0)
        }
        return this.getStockValue(tenantId, normalizedFilters)
      }
      case 'supplier_performance':
      case 'purchase_orders':
      case 'goods_receipts':
        return this.getSupplierScorecard(tenantId, normalizedFilters)
      case 'warehouse_utilisation':
        return this.getWarehouseEfficiency(tenantId, normalizedFilters)
      case 'dead_stock':
        return this.getDeadStock(tenantId, 90, normalizedFilters)
      default:
        return this.getOverview(tenantId, normalizedFilters)
    }
  },

  async runCustomQuerySpec(
    tenantId: string,
    querySpec: {
      collection: string
      fields: string[]
      filters?: Record<string, unknown>
      sortBy?: string
      sortOrder?: 'asc' | 'desc'
    },
    limit = 50,
  ): Promise<Array<Record<string, unknown>>> {
    const { collection, fields, filters, sortBy, sortOrder } = querySpec
    const model = getModelForCustomCollection(collection)
    validateCustomFields(collection, fields)

    const projection = fields.reduce<Record<string, 1>>((acc, field) => {
      acc[field] = 1
      return acc
    }, {})

    const query = model
      .find({ tenantId, ...(filters ?? {}) }, projection)
      .sort(sortBy ? { [sortBy]: sortOrder === 'desc' ? -1 : 1 } : { _id: -1 })

    if (limit > 0) {
      query.limit(limit)
    }

    return query.lean()
  },
  async generateReportExport(jobId: string): Promise<{
    rowCount: number
    fileSizeBytes: number
    fileName: string
    mimeType: string
    storagePath: string
  }> {
    const job = await ReportJob.findById(jobId).lean()
    if (!job) throw new NotFoundError('Report job')
    if (job.status === 'cancelled') {
      throw new AppError(409, 'REPORT_CANCELLED', 'Report job has been cancelled.')
    }

    const payload = await this.buildReportPayload(
      String(job.tenantId),
      job.type,
      (job.filters ?? {}) as GenerateReportInput['filters'],
    )

    const serialized = serializePayload(job.format, payload)
    await fs.mkdir(REPORT_EXPORT_DIR, { recursive: true })

    const fileName = `${job.type}-${jobId}.${serialized.extension}`
    const storagePath = path.join(REPORT_EXPORT_DIR, fileName)
    await fs.writeFile(storagePath, serialized.buffer)

    return {
      rowCount: serialized.rowCount,
      fileSizeBytes: serialized.buffer.byteLength,
      fileName,
      mimeType: serialized.mimeType,
      storagePath,
    }
  },

  async getCatalog(userTier: string): Promise<ReportTypeCatalogItem[]> {
    return REPORT_CATALOG.map((item) => ({
      ...item,
      canGenerate: canAccessTier(userTier, item.requiredTier),
    }))
  },

  async generateReportJob(
    tenantId: string,
    userId: string,
    userRole: string,
    userTier: string,
    payload: GenerateReportInput,
  ): Promise<QueuedReportResponse> {
    if (userRole === ROLES.VIEWER) {
      throw new AppError(403, 'INSUFFICIENT_ROLE', 'Viewers can view reports but cannot export files.')
    }

    const catalogItem = REPORT_CATALOG.find((item) => item.code === payload.type)
    if (!catalogItem) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Unsupported report type.')
    }

    if (!catalogItem.formats.includes(payload.format)) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Unsupported format for report type.')
    }

    if (!canAccessTier(userTier, catalogItem.requiredTier)) {
      throw new AppError(403, 'FEATURE_LOCKED', 'This report type is not available on your plan.', {
        requiredTier: catalogItem.requiredTier,
        currentTier: userTier,
      })
    }

    const queuedAt = new Date()
    const job = await ReportJob.create({
      tenantId,
      requestedBy: userId,
      type: payload.type,
      format: payload.format,
      filters: payload.filters ?? {},
      groupBy: payload.groupBy,
      sortBy: payload.sortBy,
      sortOrder: payload.sortOrder,
      includeArchived: payload.includeArchived ?? false,
      status: 'queued',
      progress: 0,
      queuedAt,
    })

    if (reportQueue) {
      await reportQueue.add(
        'generate-report',
        {
          reportJobId: String(job._id),
          tenantId,
          requestedBy: userId,
        },
        {
          attempts: 3,
          backoff: { type: 'exponential', delay: 5000 },
          removeOnComplete: true,
          removeOnFail: false,
        },
      )
    }

    return {
      jobId: String(job._id),
      status: 'queued',
      estimatedSeconds: 20,
    }
  },

  async getReportJob(tenantId: string, jobId: string): Promise<ReportJobResponse> {
    const job = await ReportJob.findOne({ tenantId, _id: jobId }).lean()
    if (!job) throw new NotFoundError('Report job')
    return toReportJobResponse(job)
  },

  async cancelReportJob(tenantId: string, jobId: string): Promise<void> {
    const job = await ReportJob.findOne({ tenantId, _id: jobId }).lean()
    if (!job) throw new NotFoundError('Report job')
    if (job.status === 'complete' || job.status === 'failed' || job.status === 'cancelled') {
      return
    }

    await ReportJob.updateOne(
      { tenantId, _id: jobId },
      {
        $set: {
          status: 'cancelled',
          completedAt: new Date(),
          progress: 0,
        },
      },
    )
  },

  async listScheduledReports(tenantId: string): Promise<ScheduledReportResponse[]> {
      const rows = await ScheduledReport.find({ tenantId }).sort({ createdAt: -1 }).lean()
      return rows.map((row) => formatScheduledReport(row))
  },

    async createScheduledReport(
      tenantId: string,
      requestedBy: string,
      payload: ScheduledReportInput,
    ): Promise<ScheduledReportResponse> {
      const doc = await ScheduledReport.create({
        tenantId,
        requestedBy,
        type: payload.type,
        format: payload.format,
        filters: payload.filters ?? {},
        schedule: payload.schedule,
        isActive: true,
        nextRunAt: computeNextRunAt(payload.schedule),
      })

      return formatScheduledReport(doc.toObject())
    },

    async getScheduledReport(tenantId: string, id: string): Promise<ScheduledReportResponse> {
      const doc = await ScheduledReport.findOne({ tenantId, _id: id }).lean()
      if (!doc) throw new NotFoundError('Scheduled report')
      return formatScheduledReport(doc)
    },

    async updateScheduledReport(
      tenantId: string,
      id: string,
      payload: UpdateScheduledReportInput,
    ): Promise<ScheduledReportResponse> {
      const setBody: Record<string, unknown> = {}
      if (payload.filters) setBody.filters = payload.filters
      if (payload.schedule) {
        setBody.schedule = payload.schedule
        setBody.nextRunAt = computeNextRunAt(payload.schedule as ScheduledReportInput['schedule'])
      }
      if (payload.isActive !== undefined) setBody.isActive = payload.isActive
      if (payload.format) setBody.format = payload.format

      const doc = await ScheduledReport.findOneAndUpdate(
        { tenantId, _id: id },
        { $set: setBody },
        { new: true },
      ).lean()

      if (!doc) throw new NotFoundError('Scheduled report')
      return formatScheduledReport(doc)
    },

    async runScheduledReportNow(
      tenantId: string,
      requestedBy: string,
      role: string,
      tier: string,
      scheduledReportId: string,
    ): Promise<QueuedReportResponse> {
      const doc = await ScheduledReport.findOne({ tenantId, _id: scheduledReportId }).lean()
      if (!doc) throw new NotFoundError('Scheduled report')

      const queued = await this.generateReportJob(tenantId, requestedBy, role, tier, {
        type: doc.type,
        format: doc.format,
        filters: (doc.filters ?? {}) as any,
      })

      await ScheduledReport.updateOne({ tenantId, _id: scheduledReportId }, { $set: { lastRunAt: new Date() } })
      return queued
    },

    async deleteScheduledReport(tenantId: string, id: string): Promise<void> {
      const result = await ScheduledReport.deleteOne({ tenantId, _id: id })
      if (result.deletedCount !== 1) throw new NotFoundError('Scheduled report')
    },

    async getCustomReportSchema(): Promise<{
      collections: Array<{ name: string; fields: string[] }>
    }> {
      return {
        collections: Object.keys(CUSTOM_FIELD_WHITELIST).map((collection) => ({
          name: collection,
          fields: CUSTOM_FIELD_WHITELIST[collection],
        })),
      }
    },

    async previewCustomReport(
      tenantId: string,
      payload: CustomReportPreviewInput,
    ): Promise<Array<Record<string, unknown>>> {
      const { collection, fields, filters, sortBy, sortOrder } = payload.querySpec
      const model = getModelForCustomCollection(collection)
      validateCustomFields(collection, fields)

      const projection = fields.reduce<Record<string, 1>>((acc, field) => {
        acc[field] = 1
        return acc
      }, {})

      const rows = await model
        .find({ tenantId, ...(filters ?? {}) }, projection)
        .sort(sortBy ? { [sortBy]: sortOrder === 'desc' ? -1 : 1 } : { _id: -1 })
        .limit(50)
        .lean()

      return rows
    },

    async generateCustomReport(
      tenantId: string,
      requestedBy: string,
      role: string,
      tier: string,
      payload: CustomReportBuilderInput,
    ): Promise<QueuedReportResponse> {
      const { collection, fields } = payload.querySpec
      getModelForCustomCollection(collection)
      validateCustomFields(collection, fields)

      return this.generateReportJob(tenantId, requestedBy, role, tier, {
        type: 'custom',
        format: payload.format as ReportFormat,
        filters: {
          customQuerySpec: payload.querySpec,
        } as any,
      })
    },

    async listSavedCustomReports(tenantId: string, requestedBy: string): Promise<CustomReportConfigResponse[]> {
      const rows = await CustomReportConfig.find({ tenantId, requestedBy }).sort({ createdAt: -1 }).lean()
      return rows.map((row) => formatCustomConfig(row))
    },

    async saveCustomReport(
      tenantId: string,
      requestedBy: string,
      payload: CustomReportSaveInput,
    ): Promise<CustomReportConfigResponse> {
      getModelForCustomCollection(payload.querySpec.collection)
      validateCustomFields(payload.querySpec.collection, payload.querySpec.fields)

      const doc = await CustomReportConfig.create({
        tenantId,
        requestedBy,
        name: payload.name,
        querySpec: payload.querySpec,
        format: payload.format ?? 'csv',
      })

      return formatCustomConfig(doc.toObject())
    },

    async deleteSavedCustomReport(tenantId: string, requestedBy: string, id: string): Promise<void> {
      const result = await CustomReportConfig.deleteOne({ tenantId, requestedBy, _id: id })
      if (result.deletedCount !== 1) throw new NotFoundError('Saved custom report')
    },

  async refreshDownloadUrl(tenantId: string, jobId: string): Promise<string> {
    const job = await ReportJob.findOne({ tenantId, _id: jobId }).lean()
    if (!job) throw new NotFoundError('Report job')
    if (job.status !== 'complete') {
      throw new AppError(409, 'REPORT_NOT_READY', 'Report is not ready yet.')
    }
    if (!job.storagePath) {
      throw new AppError(409, 'REPORT_FILE_MISSING', 'Generated report file is not available.')
    }

    const downloadUrl = buildDownloadUrl(jobId)
    await ReportJob.updateOne({ tenantId, _id: jobId }, { $set: { downloadUrl } })
    return downloadUrl
  },

  async getDownloadableFile(
    tenantId: string,
    jobId: string,
  ): Promise<{ storagePath: string; fileName: string; mimeType: string }> {
    const job = await ReportJob.findOne({ tenantId, _id: jobId }).lean()
    if (!job) throw new NotFoundError('Report job')
    if (job.status !== 'complete') {
      throw new AppError(409, 'REPORT_NOT_READY', 'Report is not ready yet.')
    }
    if (!job.storagePath || !job.fileName || !job.mimeType) {
      throw new AppError(409, 'REPORT_FILE_MISSING', 'Generated report file is not available.')
    }

    await fs.access(job.storagePath)

    return {
      storagePath: job.storagePath,
      fileName: job.fileName,
      mimeType: job.mimeType,
    }
  },

  async listHistory(
    tenantId: string,
    requestedBy: string,
    role: string,
    query: { cursor?: string; limit?: number; type?: ReportTypeCode },
  ): Promise<{ jobs: ReportJobResponse[]; nextCursor?: string; total: number }> {
    const limit = query.limit ?? 20
    const match: Record<string, unknown> = {
      tenantId,
      status: 'complete',
    }

    if (query.type) match.type = query.type
    if (role !== ROLES.ADMIN && role !== ROLES.MANAGER) {
      match.requestedBy = requestedBy
    }

    if (query.cursor) {
      match._id = { $lt: query.cursor }
    }

    const countMatch: Record<string, unknown> = { ...match }
    delete countMatch._id

    const [items, total] = await Promise.all([
      ReportJob.find(match).sort({ _id: -1 }).limit(limit + 1).lean(),
      ReportJob.countDocuments(countMatch),
    ])

    const hasMore = items.length > limit
    const pageItems = hasMore ? items.slice(0, limit) : items
    return {
      jobs: pageItems.map((item) => toReportJobResponse(item)),
      nextCursor: hasMore ? String(pageItems[pageItems.length - 1]._id) : undefined,
      total,
    }
  },

  async markJobProcessing(jobId: string): Promise<void> {
    await ReportJob.updateOne(
      { _id: jobId, status: 'queued' },
      { $set: { status: 'processing', startedAt: new Date(), progress: 30 } },
    )
  },

  async markJobComplete(
    jobId: string,
    exportData?: {
      rowCount: number
      fileSizeBytes: number
      fileName: string
      mimeType: string
      storagePath: string
    },
  ): Promise<void> {
    const now = new Date()
    const job = await ReportJob.findById(jobId).lean()
    if (!job) return

    const startedAt = job.startedAt ? new Date(job.startedAt) : now
    const downloadUrl = buildDownloadUrl(jobId)

    await ReportJob.updateOne(
      { _id: jobId },
      {
        $set: {
          status: 'complete',
          progress: 100,
          completedAt: now,
          rowCount: exportData?.rowCount ?? 1,
          fileSizeBytes: exportData?.fileSizeBytes ?? 1024,
          fileName: exportData?.fileName,
          mimeType: exportData?.mimeType,
          storagePath: exportData?.storagePath,
          durationMs: Math.max(0, now.getTime() - startedAt.getTime()),
          downloadUrl,
        },
      },
    )

    try {
      const io = getSocketServer()
      io.to(`tenant:${job.tenantId}:user:${job.requestedBy}`).emit('report:status', {
        jobId,
        status: 'complete',
        progress: 100,
        downloadUrl,
      })
    } catch {
      // Socket server may be unavailable in tests or non-server contexts.
    }
  },

  async markJobFailed(jobId: string, error: unknown): Promise<void> {
    const err = error as Error
    await ReportJob.updateOne(
      { _id: jobId },
      {
        $set: {
          status: 'failed',
          progress: 100,
          completedAt: new Date(),
          errorCode: 'REPORT_RENDER_FAILED',
          errorMessage: err.message,
        },
      },
    )
  },

  async getOverview(tenantId: string, filters: ReportFilters): Promise<OverviewReport> {
    const txMatch = buildTransactionMatch(tenantId, filters)

    const [totalProducts, totalWarehouses, totalTransactions, lowStockAgg] = await Promise.all([
      Product.countDocuments({ tenantId, deletedAt: null }),
      Warehouse.countDocuments({ tenantId, deletedAt: null, status: 'active' }),
      Transaction.countDocuments(txMatch),
      Product.aggregate([
        { $match: { tenantId, deletedAt: null, status: 'active' } },
        { $addFields: { totalQty: { $sum: '$warehouseStock.quantity' } } },
        {
          $group: {
            _id: null,
            lowStockCount: {
              $sum: {
                $cond: [
                  {
                    $and: [
                      { $gt: ['$totalQty', 0] },
                      { $lte: ['$totalQty', '$reorderPoint'] },
                    ],
                  },
                  1,
                  0,
                ],
              },
            },
          },
        },
      ]),
    ])

    return {
      totalProducts,
      totalWarehouses,
      totalTransactions,
      lowStockCount: lowStockAgg[0]?.lowStockCount ?? 0,
    }
  },

  async getTransactions(tenantId: string, filters: ReportFilters): Promise<TransactionsReport> {
    const match = buildTransactionMatch(tenantId, filters)

    const [total, byType] = await Promise.all([
      Transaction.countDocuments(match),
      Transaction.aggregate([
        { $match: match },
        { $group: { _id: '$type', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),
    ])

    return {
      total,
      byType: byType.map((row) => ({ type: String(row._id), count: Number(row.count ?? 0) })),
    }
  },

  async getStockValue(tenantId: string, filters: ReportFilters): Promise<StockValueReport> {
    const pipeline: any[] = [
      { $match: { tenantId, deletedAt: null } },
      { $unwind: { path: '$warehouseStock', preserveNullAndEmptyArrays: false } },
    ]

    if (filters.productId) {
      pipeline.push({ $match: { _id: filters.productId } })
    }

    if (filters.warehouseId) {
      pipeline.push({ $match: { 'warehouseStock.warehouseId': filters.warehouseId } })
    }

    pipeline.push({
      $group: {
        _id: null,
        totalValueCents: {
          $sum: { $multiply: ['$warehouseStock.quantity', '$costPrice'] },
        },
      },
    })

    const agg = await Product.aggregate(pipeline)

    return {
      currency: 'USD',
      totalValueCents: agg[0]?.totalValueCents ?? 0,
    }
  },

  async getSupplierScorecard(
    tenantId: string,
    filters: ReportFilters & { supplierId?: string },
  ): Promise<SupplierScorecardReport> {
    const supplierMatch: Record<string, unknown> = {
      tenantId,
      deletedAt: { $exists: false },
      status: 'active',
    }
    if (filters.supplierId) supplierMatch._id = filters.supplierId

    const suppliers = await Supplier.find(supplierMatch).select('_id').lean()
    const supplierIds = suppliers.map((s) => String(s._id))

    if (supplierIds.length === 0) {
      return {
        supplierCount: 0,
        averageScore: 0,
      }
    }

    const txMatch = buildTransactionMatch(tenantId, filters)
    ;(txMatch as Record<string, unknown>).supplierId = { $in: supplierIds }

    const txBySupplier = await Transaction.aggregate([
      { $match: txMatch },
      { $group: { _id: '$supplierId', orderCount: { $sum: 1 } } },
    ])

    const countMap = new Map<string, number>(
      txBySupplier.map((row) => [String(row._id), Number(row.orderCount ?? 0)]),
    )

    const scores = supplierIds.map((id) => {
      const orders = countMap.get(id) ?? 0
      if (orders >= 25) return 95
      if (orders >= 10) return 85
      if (orders >= 1) return 75
      return 60
    })

    const averageScore = scores.length > 0
      ? Math.round(scores.reduce((sum, score) => sum + score, 0) / scores.length)
      : 0

    return {
      supplierCount: supplierIds.length,
      averageScore,
    }
  },

  async getWarehouseEfficiency(
    tenantId: string,
    filters: ReportFilters,
  ): Promise<WarehouseEfficiencyReport> {
    const whMatch: Record<string, unknown> = { tenantId, deletedAt: null, status: 'active' }
    if (filters.warehouseId) whMatch._id = filters.warehouseId

    const warehouses = await Warehouse.find(whMatch).select('_id capacityUnits').lean()
    if (warehouses.length === 0) {
      return {
        totalWarehouses: 0,
        averageUtilizationPct: 0,
      }
    }

    const warehouseIds = warehouses.map((w) => String(w._id))
    const qtyAgg = await Product.aggregate([
      { $match: { tenantId, deletedAt: null } },
      { $unwind: '$warehouseStock' },
      { $match: { 'warehouseStock.warehouseId': { $in: warehouseIds } } },
      {
        $group: {
          _id: '$warehouseStock.warehouseId',
          totalQty: { $sum: '$warehouseStock.quantity' },
        },
      },
    ])

    const qtyMap = new Map<string, number>(
      qtyAgg.map((row) => [String(row._id), Number(row.totalQty ?? 0)]),
    )

    const utilization = warehouses.map((wh) => {
      const qty = qtyMap.get(String(wh._id)) ?? 0
      const capacity = (wh as { capacityUnits?: number }).capacityUnits ?? 0
      if (!capacity || capacity <= 0) return 0
      return Math.min(100, Math.round((qty / capacity) * 100))
    })

    const averageUtilizationPct = utilization.length > 0
      ? Math.round(utilization.reduce((sum, pct) => sum + pct, 0) / utilization.length)
      : 0

    return {
      totalWarehouses: warehouses.length,
      averageUtilizationPct,
    }
  },

  async getDeadStock(
    tenantId: string,
    days: number,
    filters: ReportFilters,
  ): Promise<DeadStockReport> {
    const cutoff = new Date(Date.now() - days * 24 * 60 * 60 * 1000)

    const txMatch = buildTransactionMatch(tenantId, filters)
    ;(txMatch as Record<string, unknown>).createdAt = { $gte: cutoff }

    const recentProductIdsRaw = await Transaction.distinct('productId', txMatch)
    const recentProductIds = recentProductIdsRaw.map((id) => String(id))

    const productMatch: Record<string, unknown> = { tenantId, deletedAt: null }
    if (filters.productId) {
      productMatch._id = filters.productId
    } else if (recentProductIds.length > 0) {
      productMatch._id = { $nin: recentProductIds }
    }

    if (filters.warehouseId) {
      productMatch.warehouseStock = { $elemMatch: { warehouseId: filters.warehouseId } }
    }

    const totalDeadStockProducts = await Product.countDocuments(productMatch)

    return {
      days,
      totalDeadStockProducts,
    }
  },
}
