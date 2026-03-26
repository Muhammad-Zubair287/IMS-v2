import { z } from 'zod'

const ObjectIdSchema = z.string().refine((v) => {
  try {
    return new (require('mongoose').Types.ObjectId)(v).toString() === v
  } catch {
    return false
  }
})

export const createPurchaseOrderSchema = z.object({
  supplierId: ObjectIdSchema,
  warehouseId: ObjectIdSchema,
  lines: z
    .array(
      z.object({
        productId: ObjectIdSchema,
        sku: z.string().min(1).max(50),
        quantity: z.coerce.number().int().positive(),
        unitPrice: z.coerce.number().int().nonnegative(),
      })
    )
    .min(1),
  orderDate: z.coerce.date().optional(),
  expectedDeliveryDate: z.coerce.date(),
  attachments: z.array(z.string().url()).optional(),
  notes: z.string().max(1000).optional(),
})

export const updatePurchaseOrderSchema = z.object({
  expectedDeliveryDate: z.coerce.date().optional(),
  attachments: z.array(z.string().url()).optional(),
  notes: z.string().max(1000).optional(),
})

export const listPurchaseOrdersSchema = z.object({
  cursor: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
  status: z.string().optional(),
  supplierId: ObjectIdSchema.optional(),
  warehouseId: ObjectIdSchema.optional(),
  search: z.string().max(100).optional(),
})

export const submitPurchaseOrderSchema = z.object({
  approverNotes: z.string().max(500).optional(),
})

export const approvePurchaseOrderSchema = z.object({
  approverNotes: z.string().max(500).optional(),
})

export const rejectPurchaseOrderSchema = z.object({
  rejectionReason: z.string().min(1).max(500),
})

export const sendPurchaseOrderSchema = z.object({
  sendViaEmail: z.boolean().default(true),
  poAttachmentUrl: z.string().url().optional(),
})

export const acknowledgePurchaseOrderSchema = z.object({
  acknowledgedDate: z.coerce.date(),
  notes: z.string().max(500).optional(),
})

export const receivePurchaseOrderSchema = z.object({
  lines: z
    .array(
      z.object({
        lineIndex: z.coerce.number().int().nonnegative(),
        receivedQty: z.coerce.number().int().nonnegative(),
        notes: z.string().max(500).optional(),
      })
    )
    .min(1),
  grn: z.object({
    grnNumber: z.string().optional(),
    notes: z.string().max(500).optional(),
    attachments: z.array(z.string().url()).optional(),
  }),
})

export const markInvoicedSchema = z.object({
  invoiceNumber: z.string().min(1).max(100),
  invoiceDate: z.coerce.date(),
  invoiceUrl: z.string().url().optional(),
})

export const markPaidSchema = z.object({
  paidDate: z.coerce.date(),
  paymentMethod: z.enum(['BANK_TRANSFER', 'CHEQUE', 'CASH', 'CREDIT']),
  paymentNotes: z.string().max(500).optional(),
})

export const cancelPurchaseOrderSchema = z.object({
  cancellationReason: z.string().min(1).max(500),
})
