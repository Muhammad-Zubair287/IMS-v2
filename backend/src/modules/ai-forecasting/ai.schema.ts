import { z } from 'zod'

export const forecastHorizonSchema = z.union([z.literal(30), z.literal(60), z.literal(90)])

export const productForecastParamsSchema = z.object({
  productId: z.string().min(1),
})

export const warehouseForecastParamsSchema = z.object({
  warehouseId: z.string().min(1),
})

export const forecastQuerySchema = z.object({
  horizonDays: z.coerce.number().optional(),
  status: z.enum(['valid', 'stale', 'error', 'insufficient_data']).optional(),
  limit: z.coerce.number().int().min(1).max(500).optional().default(100),
})

export const recomputeForecastSchema = z.object({
  horizonDays: forecastHorizonSchema,
  productIds: z.array(z.string().min(1)).optional(),
  warehouseId: z.string().min(1).optional(),
  forceRegenerate: z.boolean().optional().default(true),
})

export const forecastJobParamsSchema = z.object({
  jobId: z.string().min(1),
})

export const updateForecastSettingsSchema = z.object({
  autoRecomputeEnabled: z.boolean().optional(),
  recomputeHourUtc: z.number().int().min(0).max(23).optional(),
  defaultHorizonDays: forecastHorizonSchema.optional(),
  lowConfidenceThreshold: z.number().int().min(1).max(100).optional(),
})

export type ForecastQueryInput = z.infer<typeof forecastQuerySchema>
export type RecomputeForecastInputSchema = z.infer<typeof recomputeForecastSchema>
export type UpdateForecastSettingsInput = z.infer<typeof updateForecastSettingsSchema>
