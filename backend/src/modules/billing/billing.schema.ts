import { z } from 'zod'

export const upgradePlanSchema = z.object({
  targetPlan: z.enum(['starter', 'growth', 'enterprise']),
})

export type UpgradePlanInput = z.infer<typeof upgradePlanSchema>
