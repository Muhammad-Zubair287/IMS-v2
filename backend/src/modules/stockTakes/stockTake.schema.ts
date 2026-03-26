import { z } from 'zod'
import { Types } from 'mongoose'

/**
 * Stock Take validation schemas
 */

export const createStockTakeSchema = z.object({
  name: z.string().min(1).max(100),
  type: z.enum(['full', 'partial', 'spot_check', 'cycle_count', 'blind']),
  warehouseId: z.string().refine((val) => Types.ObjectId.isValid(val), 'Invalid warehouse ID'),
  zoneIds: z.array(z.string().refine((val) => Types.ObjectId.isValid(val))).optional(),
  categoryIds: z.array(z.string().refine((val) => Types.ObjectId.isValid(val))).optional(),
  productIds: z.array(z.string().refine((val) => Types.ObjectId.isValid(val))).optional(),
  isBlind: z.boolean().default(false),
  scheduledAt: z.string().datetime().optional(),
  recurrence: z
    .object({
      frequency: z.enum(['daily', 'weekly', 'monthly', 'quarterly']),
      dayOfWeek: z.number().min(0).max(6).optional(),
      dayOfMonth: z.number().min(1).max(31).optional(),
    })
    .optional(),
  assignedTo: z.array(z.string().refine((val) => Types.ObjectId.isValid(val))).optional(),
})

export const updateStockTakeSchema = createStockTakeSchema.partial()

export const listStockTakesSchema = z.object({
  cursor: z.string().optional(),
  limit: z
    .string()
    .transform((val) => parseInt(val, 10))
    .refine((val) => !isNaN(val) && val >= 1 && val <= 100)
    .optional(),
  status: z.enum(['draft', 'in_progress', 'counting', 'review', 'completed', 'cancelled']).optional(),
  warehouseId: z.string().refine((val) => Types.ObjectId.isValid(val)).optional(),
  type: z.enum(['full', 'partial', 'spot_check', 'cycle_count', 'blind']).optional(),
  search: z.string().optional(),
})

export const updateCountLineSchema = z.object({
  countedQty: z.number().min(0).int(),
  recount: z.boolean().optional(),
  notes: z.string().max(500).optional(),
})

export const approveDiscrepanciesSchema = z.object({
  lineIndices: z.array(z.number().int().min(0)).min(1),
})

export const ignoreDiscrepancyLineSchema = z.object({
  lineIndex: z.number().int().min(0),
})

export const assignUsersSchema = z.object({
  userIds: z.array(z.string().refine((val) => Types.ObjectId.isValid(val), 'Invalid user ID')).min(1),
})

export const unassignUsersSchema = z.object({
  userIds: z.array(z.string().refine((val) => Types.ObjectId.isValid(val), 'Invalid user ID')).min(1),
})

// Inferred types
export type CreateStockTakeInput = z.infer<typeof createStockTakeSchema>
export type UpdateStockTakeInput = z.infer<typeof updateStockTakeSchema>
export type ListStockTakesInput = z.infer<typeof listStockTakesSchema>
export type UpdateCountLineInput = z.infer<typeof updateCountLineSchema>
export type ApproveDiscrepanciesInput = z.infer<typeof approveDiscrepanciesSchema>
export type IgnoreDiscrepancyLineInput = z.infer<typeof ignoreDiscrepancyLineSchema>
export type AssignUsersInput = z.infer<typeof assignUsersSchema>
export type UnassignUsersInput = z.infer<typeof unassignUsersSchema>
