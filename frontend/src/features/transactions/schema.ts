import { z } from 'zod'

export const TRANSACTION_WIZARD_TYPES = ['STOCK_IN', 'STOCK_OUT', 'TRANSFER', 'ADJUSTMENT'] as const

export const transactionWizardSchema = z
  .object({
    transactionType: z.enum(TRANSACTION_WIZARD_TYPES),
    productId: z.string().min(1, 'Select a product'),
    warehouseId: z.string().min(1, 'Select a warehouse'),
    toWarehouseId: z.string().optional(),
    quantity: z.coerce.number({ invalid_type_error: 'Enter quantity' }).int('Use whole numbers').positive('Quantity must be at least 1'),
    unitCost: z.coerce.number({ invalid_type_error: 'Enter unit cost' }).int('Use whole numbers').min(0, 'Unit cost must be 0 or more'),
    reference: z.string().max(200).optional().or(z.literal('')),
    notes: z.string().max(1000).optional().or(z.literal('')),
    requiresApproval: z.boolean().optional(),
    adjustmentDirection: z.enum(['increase', 'decrease']).optional(),
  })
  .superRefine((values, ctx) => {
    if (values.transactionType === 'TRANSFER') {
      if (!values.toWarehouseId || values.toWarehouseId.length === 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['toWarehouseId'],
          message: 'Select destination warehouse',
        })
      }

      if (values.toWarehouseId && values.toWarehouseId === values.warehouseId) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['toWarehouseId'],
          message: 'Destination must be different from source warehouse',
        })
      }
    }

    if (values.transactionType === 'ADJUSTMENT' && (!values.notes || values.notes.trim().length === 0)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['notes'],
        message: 'Reason is required for adjustments',
      })
    }
  })

export type TransactionWizardValues = z.infer<typeof transactionWizardSchema>
