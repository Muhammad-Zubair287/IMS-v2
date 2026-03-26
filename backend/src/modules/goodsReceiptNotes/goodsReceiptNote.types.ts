import type { z } from 'zod'
import type {
  createGoodsReceiptNoteSchema,
  listGoodsReceiptNotesSchema,
  verifyGoodsReceiptNoteSchema,
  rejectGoodsReceiptNoteSchema,
  archiveGoodsReceiptNoteSchema,
} from './goodsReceiptNote.schema'

export type CreateGoodsReceiptNoteInput = z.infer<typeof createGoodsReceiptNoteSchema>
export type ListGoodsReceiptNotesInput = z.infer<typeof listGoodsReceiptNotesSchema>
export type VerifyGoodsReceiptNoteInput = z.infer<typeof verifyGoodsReceiptNoteSchema>
export type RejectGoodsReceiptNoteInput = z.infer<typeof rejectGoodsReceiptNoteSchema>
export type ArchiveGoodsReceiptNoteInput = z.infer<typeof archiveGoodsReceiptNoteSchema>

export interface CreateGoodsReceiptNoteResponse {
  grnId: string
  grnNumber: string
  status: string
  poNumber: string
  totalCents: number
  createdAt: Date
}

export interface ListGoodsReceiptNotesResponse {
  grnList: Array<{
    grnId: string
    grnNumber: string
    poNumber: string
    supplierId: string
    status: string
    totalCents: number
    receivedDate: Date
    createdAt: Date
  }>
  pagination: {
    total: number
    nextCursor?: string
  }
}

export interface GetGoodsReceiptNoteResponse {
  grnId: string
  grnNumber: string
  status: string
  poId: string
  poNumber: string
  supplierId: string
  warehouseId: string
  items: Array<{
    poLineIndex: number
    productId: string
    sku: string
    quantity: number
    receivedQty: number
    rejectedQty: number
    status: string
    unitPrice: number
    totalPrice: number
    notes?: string
  }>
  subtotal: number
  tax: number
  shipping: number
  total: number
  receivedDate: Date
  verifiedDate?: Date
  rejectionReason?: string
  notes?: string
  attachments: string[]
  createdBy: string
  verifiedBy?: string
  rejectedBy?: string
  createdAt: Date
  updatedAt: Date
}

export interface VerifyGoodsReceiptNoteResponse {
  grnId: string
  grnNumber: string
  status: string
  verifiedBy: string
  verifiedDate: Date
  updatedAt: Date
}

export interface RejectGoodsReceiptNoteResponse {
  grnId: string
  grnNumber: string
  status: string
  rejectionReason: string
  rejectedBy: string
  updatedAt: Date
}

export interface ArchiveGoodsReceiptNoteResponse {
  grnId: string
  grnNumber: string
  status: string
  archivedAt: Date
  updatedAt: Date
}
