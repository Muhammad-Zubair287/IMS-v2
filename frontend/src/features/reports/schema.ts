import { z } from 'zod'

// ── Scheduled Report Schemas ──
export const scheduledReportRecipientSchema = z.object({
  email: z.string().email(),
  name: z.string().optional(),
})

export const scheduledReportScheduleSchema = z.object({
  frequency: z.enum(['daily', 'weekly', 'monthly']),
  timeOfDay: z.string().regex(/^([01]?[0-9]|2[0-3]):[0-5][0-9]$/, 'Invalid time format (HH:MM)'),
  dayOfMonth: z.number().int().min(1).max(31).optional(),
  dayOfWeek: z.array(z.enum(['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'])).optional(),
  timezone: z.string().min(1),
})

export const createScheduledReportSchema = z.object({
  name: z.string().min(1).max(255),
  description: z.string().max(1000).optional(),
  type: z.string().min(1),
  format: z.enum(['pdf', 'excel', 'csv', 'json']),
  schedule: scheduledReportScheduleSchema,
  recipients: z.array(scheduledReportRecipientSchema).min(1),
})

export const updateScheduledReportSchema = createScheduledReportSchema.partial()

// ── Custom Report Schemas ──
export const customReportFieldSchema = z.object({
  name: z.string().min(1).max(255),
  label: z.string().min(1).max(255),
  type: z.enum(['string', 'number', 'date', 'boolean']),
  aggregation: z.enum(['sum', 'count', 'avg', 'min', 'max']).optional(),
})

export const customReportFilterConditionSchema = z.object({
  field: z.string().min(1),
  operator: z.enum(['equals', 'contains', 'gte', 'lte', 'between', 'in']),
  value: z.union([z.string(), z.number(), z.boolean(), z.array(z.string())]),
})

export const customReportFilterGroupSchema = z.object({
  condition: z.enum(['and', 'or']),
  filters: z.array(customReportFilterConditionSchema),
})

export const customReportSortSchema = z.object({
  field: z.string().min(1),
  order: z.enum(['asc', 'desc']),
})

export const saveCustomReportSchema = z.object({
  name: z.string().min(1).max(255),
  description: z.string().max(1000).optional(),
  collection: z.string().min(1),
  fields: z.array(customReportFieldSchema).min(1),
  filters: customReportFilterGroupSchema.optional(),
  groupBy: z.array(z.string()).optional(),
  sortBy: z.array(customReportSortSchema).optional(),
  isPublic: z.boolean().optional(),
})

export const customReportPreviewRequestSchema = z.object({
  collection: z.string().min(1),
  fields: z.array(customReportFieldSchema).min(1),
  filters: customReportFilterGroupSchema.optional(),
  limit: z.number().int().min(1).max(1000).optional(),
})

export type CreateScheduledReportInput = z.input<typeof createScheduledReportSchema>
export type UpdateScheduledReportInput = z.input<typeof updateScheduledReportSchema>
export type SaveCustomReportInput = z.input<typeof saveCustomReportSchema>
export type CustomReportPreviewRequest = z.input<typeof customReportPreviewRequestSchema>
