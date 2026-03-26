export type ReportTier = 'starter' | 'growth' | 'enterprise'
export type ReportFormat = 'pdf' | 'excel' | 'csv' | 'json'
export type ReportJobStatus = 'queued' | 'processing' | 'complete' | 'failed' | 'cancelled'
export type ReportFrequency = 'daily' | 'weekly' | 'monthly'
export type DayOfWeek = 'monday' | 'tuesday' | 'wednesday' | 'thursday' | 'friday' | 'saturday' | 'sunday'

export interface ReportTypeCatalogItem {
  code: string
  name: string
  category: string
  requiredTier: ReportTier
  formats: ReportFormat[]
  canGenerate: boolean
}

export interface ReportFilters {
  dateFrom?: string
  dateTo?: string
  warehouseIds?: string[]
  productIds?: string[]
  categoryIds?: string[]
  supplierIds?: string[]
}

export interface GenerateReportInput {
  type: string
  format: ReportFormat
  filters?: ReportFilters
  groupBy?: 'product' | 'warehouse' | 'category' | 'supplier' | 'date' | 'none'
  sortBy?: string
  sortOrder?: 'asc' | 'desc'
  includeArchived?: boolean
}

export interface QueuedReportResponse {
  jobId: string
  status: ReportJobStatus
  estimatedSeconds: number
}

export interface ReportJob {
  id: string
  tenantId: string
  requestedBy: string
  type: string
  format: ReportFormat
  status: ReportJobStatus
  progress: number
  rowCount?: number
  queuedAt: string
  startedAt?: string
  completedAt?: string
  durationMs?: number
  downloadUrl?: string
  errorCode?: string
  errorMessage?: string
}

export interface ReportHistoryParams {
  cursor?: string
  limit?: number
  type?: string
}

export interface ReportHistoryResponse {
  jobs: ReportJob[]
  nextCursor?: string
  total: number
}

// ── Scheduled Reports ──
export interface ScheduledReportRecipient {
  email: string
  name?: string
}

export interface ScheduledReportSchedule {
  frequency: ReportFrequency
  timeOfDay: string // HH:MM format
  dayOfMonth?: number // for monthly
  dayOfWeek?: DayOfWeek[] // for weekly
  timezone: string
}

export interface ScheduledReport {
  id: string
  tenantId: string
  createdBy: string
  name: string
  description?: string
  type: string
  format: ReportFormat
  filters?: ReportFilters
  schedule: ScheduledReportSchedule
  recipients: ScheduledReportRecipient[]
  active: boolean
  nextRunAt?: string
  lastRunAt?: string
  lastJobId?: string
  createdAt: string
  updatedAt: string
}

export interface ScheduledReportCreateInput {
  name: string
  description?: string
  type: string
  format: ReportFormat
  filters?: ReportFilters
  schedule: ScheduledReportSchedule
  recipients: ScheduledReportRecipient[]
}

export interface ScheduledReportUpdateInput {
  name?: string
  description?: string
  type?: string
  format?: ReportFormat
  filters?: ReportFilters
  schedule?: ScheduledReportSchedule
  recipients?: ScheduledReportRecipient[]
}

export interface ScheduledReportListResponse {
  reports: ScheduledReport[]
  total: number
  cursor?: string
}

// ── Custom Reports ──
export interface CustomReportField {
  name: string
  label: string
  type: 'string' | 'number' | 'date' | 'boolean'
  aggregation?: 'sum' | 'count' | 'avg' | 'min' | 'max'
}

export interface CustomReportFilterCondition {
  field: string
  operator: 'equals' | 'contains' | 'gte' | 'lte' | 'between' | 'in'
  value: string | number | boolean | string[]
}

export interface CustomReportFilterGroup {
  condition: 'and' | 'or'
  filters: CustomReportFilterCondition[]
}

export interface CustomReportDefinition {
  id: string
  tenantId: string
  createdBy: string
  name: string
  description?: string
  collection: string // e.g., 'products', 'transactions'
  fields: CustomReportField[]
  filters?: CustomReportFilterGroup
  groupBy?: string[]
  sortBy?: { field: string; order: 'asc' | 'desc' }[]
  createdAt: string
  updatedAt: string
  isPublic?: boolean
}

export interface CustomReportPreviewRequest {
  collection: string
  fields: CustomReportField[]
  filters?: CustomReportFilterGroup
  limit?: number
}

export interface CustomReportPreviewRow {
  [key: string]: string | number | boolean | null
}

export interface CustomReportPreviewResponse {
  rows: CustomReportPreviewRow[]
  total: number
  fields: CustomReportField[]
}

export interface CustomReportSchemaItem {
  name: string
  fields: CustomReportField[]
  description?: string
}

export interface CustomReportSaveInput {
  name: string
  description?: string
  collection: string
  fields: CustomReportField[]
  filters?: CustomReportFilterGroup
  groupBy?: string[]
  sortBy?: { field: string; order: 'asc' | 'desc' }[]
  isPublic?: boolean
}

export interface CustomReportListResponse {
  reports: CustomReportDefinition[]
  total: number
  cursor?: string
}
