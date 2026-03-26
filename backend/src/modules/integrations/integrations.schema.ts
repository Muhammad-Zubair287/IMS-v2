import { z } from 'zod'

export const integrationIdParamsSchema = z.object({
  id: z.string().min(1),
})

export const integrationMappingIdParamsSchema = z.object({
  id: z.string().min(1),
  mappingId: z.string().min(1),
})

export const updateIntegrationSettingsSchema = z.object({
  warehouseMapping: z.record(z.string(), z.string()).optional(),
  syncFrequency: z.enum(['realtime', 'hourly', 'daily']).optional(),
  syncEnabled: z.boolean().optional(),
})

export const syncLogQuerySchema = z.object({
  cursor: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  status: z.enum(['queued', 'processing', 'success', 'failed', 'duplicate', 'skipped']).optional(),
})

export const createProductMappingSchema = z.object({
  imsProductId: z.string().min(1),
  imsVariantSku: z.string().min(1).optional(),
  externalProductId: z.string().min(1),
  externalVariantId: z.string().min(1).optional(),
  externalSku: z.string().min(1).optional(),
  syncEnabled: z.boolean().optional(),
  notes: z.string().max(500).optional(),
})

export const updateProductMappingSchema = z.object({
  imsProductId: z.string().min(1).optional(),
  imsVariantSku: z.string().min(1).optional(),
  externalProductId: z.string().min(1).optional(),
  externalVariantId: z.string().min(1).optional(),
  externalSku: z.string().min(1).optional(),
  syncEnabled: z.boolean().optional(),
  notes: z.string().max(500).optional(),
})

export const autoMatchMappingsSchema = z.object({
  candidates: z.array(
    z.object({
      externalProductId: z.string().min(1),
      externalVariantId: z.string().optional(),
      externalSku: z.string().min(1),
      notes: z.string().max(500).optional(),
    }),
  ).max(500).default([]),
})

export type IntegrationIdParamsInput = z.infer<typeof integrationIdParamsSchema>
export type IntegrationMappingIdParamsInput = z.infer<typeof integrationMappingIdParamsSchema>
export type UpdateIntegrationSettingsInput = z.infer<typeof updateIntegrationSettingsSchema>
export type SyncLogQueryInput = z.infer<typeof syncLogQuerySchema>
export type CreateProductMappingInput = z.infer<typeof createProductMappingSchema>
export type UpdateProductMappingInput = z.infer<typeof updateProductMappingSchema>
export type AutoMatchMappingsInput = z.infer<typeof autoMatchMappingsSchema>
