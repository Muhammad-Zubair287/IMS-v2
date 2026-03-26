import { z } from 'zod'

export const createStockTakeSchema = z.object({
  name: z.string().min(1).max(100),
  type: z.enum(['full', 'partial', 'spot_check', 'cycle_count', 'blind']),
  warehouseId: z.string().min(1),
  zoneIds: z.array(z.string()).optional(),
  categoryIds: z.array(z.string()).optional(),
  productIds: z.array(z.string()).optional(),
  isBlind: z.boolean().default(false),
  scheduledAt: z.string().datetime().optional(),
  assignedTo: z.array(z.string()).optional(),
})

export const updateCountLineSchema = z.object({
  countedQty: z.number().int().min(0),
  recount: z.boolean().optional(),
  notes: z.string().max(500).optional(),
})

export const assignUsersSchema = z.object({
  userIds: z.array(z.string()).min(1),
})

export type CreateStockTakeInput = z.infer<typeof createStockTakeSchema>
export type UpdateCountLineInput = z.infer<typeof updateCountLineSchema>
export type AssignUsersInput = z.infer<typeof assignUsersSchema>
