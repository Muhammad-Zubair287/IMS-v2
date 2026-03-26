import { z } from 'zod'

export const mobileSyncQuerySchema = z.object({
  since: z
    .string()
    .datetime({ offset: true })
    .optional(),
  warehouses: z.string().optional(),
  cursor: z.string().optional(),
})

export const mobileMutationSchema = z.object({
  id: z.string().min(1),
  type: z.enum([
    'transaction.create',
    'transaction.approve',
    'stock_take.line_count',
    'stock_take.line_recount',
    'product.update',
    'notification.mark_read',
    'notification.dismiss',
  ]),
  idempotencyKey: z.string().min(1),
  payload: z.record(z.unknown()),
  createdAt: z.string().datetime({ offset: true }),
})

export const mobileSyncPushSchema = z.object({
  mutations: z.array(mobileMutationSchema).min(1).max(100),
})

export const mobileScanParamsSchema = z.object({
  barcode: z.string().trim().min(1).max(256),
})

export const mobileScanBatchSchema = z.object({
  barcodes: z.array(z.string().trim().min(1).max(256)).min(1).max(50),
  warehouseIds: z.array(z.string().trim().min(1)).max(100).optional(),
})

export const mobileUpsertDeviceTokenSchema = z.object({
  token: z.string().trim().min(1),
  platform: z.enum(['ios', 'android', 'web']),
})

export const mobileDeleteDeviceTokenSchema = z.object({
  token: z.string().trim().min(1),
})

export const mobileTransactionsBatchSchema = z.object({
  transactions: z
    .array(
      z.object({
        type: z.enum(['stock_in', 'stock_out', 'transfer', 'adjustment_add', 'adjustment_remove']),
        productId: z.string().min(1),
        warehouseId: z.string().min(1).optional(),
        fromWarehouseId: z.string().min(1).optional(),
        toWarehouseId: z.string().min(1).optional(),
        quantity: z.number().int().positive(),
        unitCost: z.number().int().min(0).optional(),
        reference: z.string().optional(),
        notes: z.string().optional(),
        requiresApproval: z.boolean().optional(),
      }),
    )
    .min(1)
    .max(50),
})

export const mobileStockTakeParamsSchema = z.object({
  id: z.string().min(1),
})

export const mobileStockTakeCountSchema = z.object({
  lineIndex: z.number().int().min(0),
  countedQty: z.number().int().min(0),
  recount: z.boolean().optional(),
  notes: z.string().max(500).optional(),
})

export type MobileSyncQueryInput = z.infer<typeof mobileSyncQuerySchema>
export type MobileSyncPushInput = z.infer<typeof mobileSyncPushSchema>
export type MobileMutationInput = z.infer<typeof mobileMutationSchema>
export type MobileScanParamsInput = z.infer<typeof mobileScanParamsSchema>
export type MobileScanBatchInput = z.infer<typeof mobileScanBatchSchema>
export type MobileUpsertDeviceTokenInput = z.infer<typeof mobileUpsertDeviceTokenSchema>
export type MobileDeleteDeviceTokenInput = z.infer<typeof mobileDeleteDeviceTokenSchema>
export type MobileTransactionsBatchInput = z.infer<typeof mobileTransactionsBatchSchema>
export type MobileStockTakeParamsInput = z.infer<typeof mobileStockTakeParamsSchema>
export type MobileStockTakeCountInput = z.infer<typeof mobileStockTakeCountSchema>
