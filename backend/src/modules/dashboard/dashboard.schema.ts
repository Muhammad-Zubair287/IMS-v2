import { z } from 'zod'

export const dashboardStatsQuerySchema = z.object({
  period: z.enum(['7d', '30d', '90d']).optional(),
})

export type DashboardStatsQuery = z.infer<typeof dashboardStatsQuerySchema>
