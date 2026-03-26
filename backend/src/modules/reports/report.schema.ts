import { z } from 'zod'
import { REPORT_FORMATS, REPORT_TYPE_CODES } from './report.types'

export const reportFiltersSchema = z.object({
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
  warehouseId: z.string().trim().min(1).optional(),
  productId: z.string().trim().min(1).optional(),
})

export const deadStockFiltersSchema = reportFiltersSchema.extend({
  days: z.coerce.number().int().min(1).max(365).default(90),
})

export const supplierScorecardFiltersSchema = reportFiltersSchema.extend({
  supplierId: z.string().trim().min(1).optional(),
})

const reportJobFiltersSchema = z.object({
  dateFrom: z.coerce.date().optional(),
  dateTo: z.coerce.date().optional(),
  warehouseIds: z.array(z.string().trim().min(1)).optional(),
  productIds: z.array(z.string().trim().min(1)).optional(),
  categoryIds: z.array(z.string().trim().min(1)).optional(),
  supplierIds: z.array(z.string().trim().min(1)).optional(),
})

export const generateReportSchema = z.object({
  type: z.enum(REPORT_TYPE_CODES),
  format: z.enum(REPORT_FORMATS),
  filters: reportJobFiltersSchema.optional(),
  groupBy: z.enum(['product', 'warehouse', 'category', 'supplier', 'date', 'none']).optional(),
  sortBy: z.string().trim().min(1).optional(),
  sortOrder: z.enum(['asc', 'desc']).optional(),
  includeArchived: z.boolean().optional(),
})

export const reportJobParamsSchema = z.object({
  jobId: z.string().trim().min(1),
})

export const reportHistoryQuerySchema = z.object({
  cursor: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  type: z.enum(REPORT_TYPE_CODES).optional(),
})

const scheduleConfigSchema = z.object({
  frequency: z.enum(['daily', 'weekly', 'monthly']),
  dayOfWeek: z.coerce.number().int().min(0).max(6).optional(),
  dayOfMonth: z.coerce.number().int().min(1).max(28).optional(),
  time: z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/),
  deliverTo: z.array(z.string().email()).min(1),
  emailSubject: z.string().max(200).optional(),
  emailMessage: z.string().max(2000).optional(),
})

export const scheduledReportCreateSchema = z.object({
  type: z.enum(REPORT_TYPE_CODES),
  format: z.enum(REPORT_FORMATS),
  filters: reportJobFiltersSchema.optional(),
  schedule: scheduleConfigSchema,
})

export const scheduledReportUpdateSchema = z.object({
  filters: reportJobFiltersSchema.optional(),
  format: z.enum(REPORT_FORMATS).optional(),
  schedule: scheduleConfigSchema.optional(),
  isActive: z.boolean().optional(),
})

export const scheduledReportParamsSchema = z.object({
  id: z.string().trim().min(1),
})

const customQuerySpecSchema = z.object({
  collection: z.string().trim().min(1),
  fields: z.array(z.string().trim().min(1)).min(1),
  filters: z.record(z.unknown()).optional(),
  groupBy: z.string().trim().min(1).optional(),
  sortBy: z.string().trim().min(1).optional(),
  sortOrder: z.enum(['asc', 'desc']).optional(),
})

export const customPreviewSchema = z.object({
  querySpec: customQuerySpecSchema,
})

export const customBuilderSchema = z.object({
  querySpec: customQuerySpecSchema,
  format: z.enum(REPORT_FORMATS),
})

export const customSaveSchema = z.object({
  name: z.string().trim().min(1).max(120),
  querySpec: customQuerySpecSchema,
  format: z.enum(REPORT_FORMATS).optional(),
})

export const customSavedParamsSchema = z.object({
  id: z.string().trim().min(1),
})

export type ReportFiltersInput = z.infer<typeof reportFiltersSchema>
export type DeadStockFiltersInput = z.infer<typeof deadStockFiltersSchema>
export type SupplierScorecardFiltersInput = z.infer<typeof supplierScorecardFiltersSchema>
export type GenerateReportInputSchema = z.infer<typeof generateReportSchema>
export type ReportJobParamsInput = z.infer<typeof reportJobParamsSchema>
export type ReportHistoryQueryInput = z.infer<typeof reportHistoryQuerySchema>
export type ScheduledReportCreateInput = z.infer<typeof scheduledReportCreateSchema>
export type ScheduledReportUpdateInput = z.infer<typeof scheduledReportUpdateSchema>
export type ScheduledReportParamsInput = z.infer<typeof scheduledReportParamsSchema>
export type CustomPreviewInput = z.infer<typeof customPreviewSchema>
export type CustomBuilderInput = z.infer<typeof customBuilderSchema>
export type CustomSaveInput = z.infer<typeof customSaveSchema>
export type CustomSavedParamsInput = z.infer<typeof customSavedParamsSchema>
