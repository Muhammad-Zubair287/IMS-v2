import { z } from 'zod'
import { TRANSACTION_TYPES, TRANSACTION_STATUSES } from '@/constants'

export const listTransactionsSchema = z.object({
  cursor: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50),
  type: z.nativeEnum(TRANSACTION_TYPES).optional(),
  status: z.nativeEnum(TRANSACTION_STATUSES).optional(),
  warehouseId: z.string().optional(),
  productId: z.string().optional(),
  supplierId: z.string().optional(),
  search: z.string().optional(),
  from: z.string().optional(),
  to: z.string().optional(),
})

export const stockInSchema = z.object({
  productId: z.string().min(1),
  warehouseId: z.string().min(1),
  quantity: z.number().int().positive(),
  unitCost: z.number().int().min(0),
  supplierId: z.string().optional(),
  reference: z.string().optional(),
  notes: z.string().optional(),
  batchNumber: z.string().optional(),
  expiryDate: z.string().datetime().optional(),
  requiresApproval: z.boolean().optional().default(false),
})

export const stockOutSchema = z.object({
  productId: z.string().min(1),
  warehouseId: z.string().min(1),
  quantity: z.number().int().positive(),
  unitCost: z.number().int().min(0),
  reference: z.string().optional(),
  notes: z.string().optional(),
  requiresApproval: z.boolean().optional().default(false),
})

export const transferSchema = z.object({
  productId: z.string().min(1),
  fromWarehouseId: z.string().min(1),
  toWarehouseId: z.string().min(1),
  quantity: z.number().int().positive(),
  unitCost: z.number().int().min(0),
  reference: z.string().optional(),
  notes: z.string().optional(),
  requiresApproval: z.boolean().optional().default(false),
})

export const adjustmentSchema = z.object({
  productId: z.string().min(1),
  warehouseId: z.string().min(1),
  quantity: z.number().int(),    // can be negative (write-down) or positive (write-up)
  unitCost: z.number().int().min(0),
  reference: z.string().optional(),
  notes: z.string().min(1, 'Reason is required for adjustments'),
})

export type ListTransactionsInput = z.infer<typeof listTransactionsSchema>
export type StockInInput = z.infer<typeof stockInSchema>
export type StockOutInput = z.infer<typeof stockOutSchema>
export type TransferInput = z.infer<typeof transferSchema>
export type AdjustmentInput = z.infer<typeof adjustmentSchema>
