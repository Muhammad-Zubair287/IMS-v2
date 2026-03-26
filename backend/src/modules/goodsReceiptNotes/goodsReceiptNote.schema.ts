import { z } from 'zod'

const ObjectIdSchema = z.string().refine((v) => {
  try {
    return new (require('mongoose').Types.ObjectId)(v).toString() === v
  } catch {
    return false
  }
})

export const createGoodsReceiptNoteSchema = z.object({
  poId: ObjectIdSchema,
  items: z
    .array(
      z.object({
        poLineIndex: z.coerce.number().int().nonnegative(),
        productId: ObjectIdSchema,
        sku: z.string().min(1).max(50),
        quantity: z.coerce.number().int().positive(),
        receivedQty: z.coerce.number().int().nonnegative(),
        rejectedQty: z.coerce.number().int().nonnegative().default(0),
        unitPrice: z.coerce.number().int().nonnegative(),
        totalPrice: z.coerce.number().int().nonnegative(),
        notes: z.string().max(500).optional(),
      })
    )
    .min(1),
  attachments: z.array(z.string().url()).optional(),
  notes: z.string().max(1000).optional(),
})

export const listGoodsReceiptNotesSchema = z.object({
  cursor: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
  status: z.string().optional(),
  poId: ObjectIdSchema.optional(),
  supplierId: ObjectIdSchema.optional(),
  warehouseId: ObjectIdSchema.optional(),
  search: z.string().max(100).optional(),
})

export const verifyGoodsReceiptNoteSchema = z.object({
  verifierNotes: z.string().max(500).optional(),
})

export const rejectGoodsReceiptNoteSchema = z.object({
  rejectionReason: z.string().min(1).max(500),
  itemsToReturn: z
    .array(
      z.object({
        itemIndex: z.coerce.number().int().nonnegative(),
        returnQty: z.coerce.number().int().positive(),
      })
    )
    .optional(),
})

export const archiveGoodsReceiptNoteSchema = z.object({
  archiverNotes: z.string().max(500).optional(),
})
