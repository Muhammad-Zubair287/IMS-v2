import { z } from 'zod'

export const purchaseOrderLineSchema = z.object({
  productId: z.string().min(1),
  sku: z.string().min(1).max(50),
  quantity: z.number().int().positive(),
  unitPrice: z.number().int().min(0),
})

export const createPurchaseOrderSchema = z.object({
  supplierId: z.string().min(1),
  warehouseId: z.string().min(1),
  lines: z.array(purchaseOrderLineSchema).min(1),
  orderDate: z.string().datetime().optional(),
  expectedDeliveryDate: z.string().datetime(),
  attachments: z.array(z.string().url()).optional(),
  notes: z.string().max(1000).optional(),
})

export const receivePurchaseOrderSchema = z.object({
  lines: z.array(
    z.object({
      lineIndex: z.number().int().min(0),
      receivedQty: z.number().int().min(0),
      notes: z.string().max(500).optional(),
    }),
  ).min(1),
  grn: z.object({
    grnNumber: z.string().optional(),
    notes: z.string().max(500).optional(),
    attachments: z.array(z.string().url()).optional(),
  }),
})

export type CreatePurchaseOrderForm = z.infer<typeof createPurchaseOrderSchema>
export type ReceivePurchaseOrderForm = z.infer<typeof receivePurchaseOrderSchema>
