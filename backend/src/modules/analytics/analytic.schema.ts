import { z } from 'zod'

export const analyticsFiltersSchema = z.object({
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
  warehouseId: z.string().trim().min(1).optional(),
})

export const demandFiltersSchema = analyticsFiltersSchema.extend({
  groupBy: z.enum(['day', 'week', 'month']).default('day'),
})

export const dashboardActivityFiltersSchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(20),
})

export const dashboardAlertsFiltersSchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(20),
})

export const stockAnalyticsFiltersSchema = z.object({
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
  warehouseId: z.string().trim().min(1).optional(),
  granularity: z.enum(['day', 'week', 'month']).default('day'),
})

export const topProductsFiltersSchema = z.object({
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
  warehouseId: z.string().trim().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(50).default(10),
})

export const aiForecastParamsSchema = z.object({
  productId: z.string().trim().min(1),
})

export const aiFiltersSchema = z.object({
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
  warehouseId: z.string().trim().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(20),
})

export type AnalyticsFiltersInput = z.infer<typeof analyticsFiltersSchema>
export type DemandFiltersInput = z.infer<typeof demandFiltersSchema>
export type DashboardActivityFiltersInput = z.infer<typeof dashboardActivityFiltersSchema>
export type DashboardAlertsFiltersInput = z.infer<typeof dashboardAlertsFiltersSchema>
export type StockAnalyticsFiltersInput = z.infer<typeof stockAnalyticsFiltersSchema>
export type TopProductsFiltersInput = z.infer<typeof topProductsFiltersSchema>
export type AiForecastParamsInput = z.infer<typeof aiForecastParamsSchema>
export type AiFiltersInput = z.infer<typeof aiFiltersSchema>
