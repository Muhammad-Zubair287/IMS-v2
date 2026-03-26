export interface ReportFilters {
  from?: Date
  to?: Date
  warehouseId?: string
  productId?: string
}

export const REPORT_FORMATS = ['pdf', 'excel', 'csv', 'json'] as const
export type ReportFormat = (typeof REPORT_FORMATS)[number]

export const REPORT_JOB_STATUSES = ['queued', 'processing', 'complete', 'failed', 'cancelled'] as const
export type ReportJobStatus = (typeof REPORT_JOB_STATUSES)[number]

export const REPORT_TYPE_CODES = [
  'stock_summary',
  'stock_movement',
  'low_stock',
  'stock_valuation',
  'transaction_history',
  'audit_trail',
  'stock_take',
  'discrepancy',
  'supplier_performance',
  'purchase_orders',
  'warehouse_utilisation',
  'transfers',
  'dead_stock',
  'goods_receipts',
  'user_activity',
  'integration_sync',
  'cogs',
  'abc_analysis',
  'demand_forecast',
  'custom',
] as const

export type ReportTypeCode = (typeof REPORT_TYPE_CODES)[number]

export interface ReportTypeCatalogItem {
  code: ReportTypeCode
  name: string
  category: string
  requiredTier: 'starter' | 'growth' | 'enterprise'
  formats: ReportFormat[]
  canGenerate: boolean
}

export interface ReportJobFilters {
  dateFrom?: Date
  dateTo?: Date
  warehouseIds?: string[]
  productIds?: string[]
  categoryIds?: string[]
  supplierIds?: string[]
}

export interface GenerateReportInput {
  type: ReportTypeCode
  format: ReportFormat
  filters?: ReportJobFilters
  groupBy?: 'product' | 'warehouse' | 'category' | 'supplier' | 'date' | 'none'
  sortBy?: string
  sortOrder?: 'asc' | 'desc'
  includeArchived?: boolean
}

export interface ScheduleConfig {
  frequency: 'daily' | 'weekly' | 'monthly'
  dayOfWeek?: number
  dayOfMonth?: number
  time: string
  deliverTo: string[]
  emailSubject?: string
  emailMessage?: string
}

export interface ScheduledReportInput {
  type: ReportTypeCode
  format: ReportFormat
  filters?: ReportJobFilters
  schedule: ScheduleConfig
}

export interface UpdateScheduledReportInput {
  filters?: ReportJobFilters
  schedule?: ScheduleConfig
  isActive?: boolean
  format?: ReportFormat
}

export interface ScheduledReportResponse {
  id: string
  tenantId: string
  requestedBy: string
  type: ReportTypeCode
  format: ReportFormat
  filters: ReportJobFilters
  schedule: ScheduleConfig
  isActive: boolean
  lastRunAt?: string
  nextRunAt?: string
  createdAt: string
  updatedAt: string
}

export interface CustomReportQuerySpec {
  collection: string
  fields: string[]
  filters?: Record<string, unknown>
  groupBy?: string
  sortBy?: string
  sortOrder?: 'asc' | 'desc'
}

export interface CustomReportPreviewInput {
  querySpec: CustomReportQuerySpec
}

export interface CustomReportSaveInput {
  name: string
  querySpec: CustomReportQuerySpec
  format?: ReportFormat
}

export interface CustomReportBuilderInput {
  querySpec: CustomReportQuerySpec
  format: ReportFormat
}

export interface CustomReportConfigResponse {
  id: string
  tenantId: string
  requestedBy: string
  name: string
  querySpec: CustomReportQuerySpec
  format: ReportFormat
  createdAt: string
  updatedAt: string
}

export interface ReportJobResponse {
  id: string
  tenantId: string
  requestedBy: string
  type: ReportTypeCode
  format: ReportFormat
  status: ReportJobStatus
  progress: number
  rowCount?: number
  fileName?: string
  mimeType?: string
  queuedAt: string
  startedAt?: string
  completedAt?: string
  durationMs?: number
  downloadUrl?: string
  errorCode?: string
  errorMessage?: string
}

export interface QueuedReportResponse {
  jobId: string
  status: ReportJobStatus
  estimatedSeconds: number
}

export interface OverviewReport {
  totalProducts: number
  totalWarehouses: number
  totalTransactions: number
  lowStockCount: number
}

export interface TransactionsReport {
  total: number
  byType: Array<{ type: string; count: number }>
}

export interface StockValueReport {
  currency: string
  totalValueCents: number
}

export interface SupplierScorecardReport {
  supplierCount: number
  averageScore: number
}

export interface WarehouseEfficiencyReport {
  totalWarehouses: number
  averageUtilizationPct: number
}

export interface DeadStockReport {
  days: number
  totalDeadStockProducts: number
}
