import { z } from 'zod'

export const listAuditLogsSchema = z.object({
  cursor: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50),
  entity: z.string().optional(),
  action: z.string().optional(),
  userId: z.string().optional(),
  from: z.string().optional(),
  to: z.string().optional(),
  search: z.string().optional(),
})

export const auditEntryIdParamsSchema = z.object({
  entryId: z.string().min(1),
})

export const auditEntityParamsSchema = z.object({
  entityType: z.string().min(1).max(100),
  entityId: z.string().min(1).max(100),
})

export const auditUserParamsSchema = z.object({
  userId: z.string().min(1).max(100),
})

export const createAuditExportSchema = z.object({
  format: z.enum(['csv', 'json']).default('csv'),
  filters: listAuditLogsSchema.partial().optional().default({}),
})

export const auditExportJobParamsSchema = z.object({
  jobId: z.string().min(1),
})

export type ListAuditLogsInput = z.infer<typeof listAuditLogsSchema>
export type CreateAuditExportInput = z.infer<typeof createAuditExportSchema>
