import { z } from 'zod'

// --- Forecast Schemas ---

export const ProductForecastCreateSchema = z.object({
  productId: z.string().min(1),
  horizonDays: z.enum(['30', '60', '90']).transform((v) => parseInt(v, 10)),
  modelType: z.enum(['ARIMA', 'SARIMA', 'SIMPLE']).default('ARIMA'),
  forecast: z
    .array(
      z.object({
        day: z.number().int().min(0),
        date: z.date(),
        point: z.number().min(0),
        lowerBound: z.number().min(0),
        upperBound: z.number().min(0),
      }),
    )
    .min(1),
  mape: z.number().min(0).max(100),
  rmse: z.number().min(0),
  mae: z.number().min(0),
  trainingDataPoints: z.number().int().min(1),
  forecastStartDate: z.date(),
  trainingStartDate: z.date(),
  trainingEndDate: z.date(),
  modelParams: z
    .object({
      p: z.number().int().optional(),
      d: z.number().int().optional(),
      q: z.number().int().optional(),
      m: z.number().int().optional(),
      P: z.number().int().optional(),
      D: z.number().int().optional(),
      Q: z.number().int().optional(),
    })
    .optional(),
})

export const ProductForecastUpdateSchema = ProductForecastCreateSchema.partial()

export const ProductForecastErrorSchema = z.object({
  productId: z.string().min(1),
  horizonDays: z.enum(['30', '60', '90']).transform((v) => parseInt(v, 10)),
  status: z.enum(['error', 'insufficient_data']),
  errorCode: z.string().min(1),
  errorMessage: z.string().min(1),
})

// --- Forecast Job Schemas ---

export const ForecastJobCreateSchema = z.object({
  horizonDays: z.enum(['30', '60', '90']).transform((v) => parseInt(v, 10)),
  triggerType: z.enum(['scheduled', 'manual', 'on_demand']).default('manual'),
  productIds: z.array(z.string()).optional(), // if not provided, forecast all products
  warehouseId: z.string().optional(),
  forceRegenerate: z.boolean().optional().default(false),
})

export const ForecastJobProgressSchema = z.object({
  status:
    z.enum(['pending', 'in_progress', 'completed', 'failed', 'cancelled', 'partial']),
  processedCount: z.number().int().min(0),
  failedCount: z.number().int().min(0),
  skippedCount: z.number().int().min(0),
  totalMape: z.number().optional(),
  totalTrainingPoints: z.number().optional(),
})

export const ForecastJobErrorRecordSchema = z.object({
  productId: z.string(),
  errorCode: z.string(),
  errorMessage: z.string(),
})

// --- Forecast Query Schemas ---

export const ForecastQuerySchema = z.object({
  productId: z.string().optional(),
  status: z.enum(['valid', 'stale', 'error', 'insufficient_data']).optional(),
  horizonDays: z
    .enum(['30', '60', '90'])
    .transform((v) => parseInt(v, 10))
    .optional(),
  limit: z.coerce.number().int().min(1).max(1000).default(50),
  skip: z.coerce.number().int().min(0).default(0),
})

export const ForecastJobQuerySchema = z.object({
  status: z
    .enum(['pending', 'in_progress', 'completed', 'failed', 'cancelled', 'partial'])
    .optional(),
  horizonDays: z
    .enum(['30', '60', '90'])
    .transform((v) => parseInt(v, 10))
    .optional(),
  triggerType: z.enum(['scheduled', 'manual', 'on_demand']).optional(),
  startDate: z.coerce.date().optional(),
  endDate: z.coerce.date().optional(),
  limit: z.coerce.number().int().min(1).max(500).default(50),
  skip: z.coerce.number().int().min(0).default(0),
})

// --- Bulk Forecast Regeneration ---

export const BulkForecastRegenerationSchema = z.object({
  horizonDays: z.enum(['30', '60', '90']).transform((v) => parseInt(v, 10)),
  productIds: z.array(z.string()).optional(), // all if not provided
  warehouseId: z.string().optional(),
  forceRegenerate: z.boolean().optional().default(false),
})

// --- Forecast Comparison (for A/B testing models) ---

export const ForecastComparisonSchema = z.object({
  productId: z.string(),
  horizonDays: z.enum(['30', '60', '90']).transform((v) => parseInt(v, 10)),
  models: z.array(z.enum(['ARIMA', 'SARIMA', 'SIMPLE'])),
})

// --- Alert Threshold for Forecast Quality ---

export const ForecastQualityAlertSchema = z.object({
  maxAcceptableMape: z.number().min(0).max(100).default(20),
  minRequiredDataPoints: z.number().int().min(30).default(60),
  enableAnomalyDetection: z.boolean().default(false),
})

// Types for TypeScript
export type ProductForecastCreate = z.infer<typeof ProductForecastCreateSchema>
export type ProductForecastUpdate = z.infer<typeof ProductForecastUpdateSchema>
export type ProductForecastError = z.infer<typeof ProductForecastErrorSchema>
export type ForecastJobCreate = z.infer<typeof ForecastJobCreateSchema>
export type ForecastJobProgress = z.infer<typeof ForecastJobProgressSchema>
export type ForecastJobErrorRecord = z.infer<typeof ForecastJobErrorRecordSchema>
export type ForecastQuery = z.infer<typeof ForecastQuerySchema>
export type ForecastJobQuery = z.infer<typeof ForecastJobQuerySchema>
export type BulkForecastRegeneration = z.infer<typeof BulkForecastRegenerationSchema>
export type ForecastComparison = z.infer<typeof ForecastComparisonSchema>
export type ForecastQualityAlert = z.infer<typeof ForecastQualityAlertSchema>
