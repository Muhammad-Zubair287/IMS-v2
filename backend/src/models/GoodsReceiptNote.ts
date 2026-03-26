import mongoose, { Document, Schema } from 'mongoose'

export const GRN_STATUSES = {
  DRAFT: 'draft',
  RECEIVED: 'received',
  VERIFIED: 'verified',
  ARCHIVED: 'archived',
  REJECTED: 'rejected',
} as const

export const GRN_ITEM_STATUSES = {
  PENDING: 'pending',
  RECEIVED: 'received',
  REJECTED: 'rejected',
  RETURNED: 'returned',
} as const

export interface IGRNItem {
  poLineIndex: number
  productId: string
  sku: string
  quantity: number
  receivedQty: number
  rejectedQty: number
  status: string // pending | received | rejected | returned
  unitPrice: number // integer cents
  totalPrice: number // integer cents
  notes?: string
}

export interface IGoodsReceiptNote extends Document {
  tenantId: string
  grnNumber: string
  poId: string
  poNumber: string
  supplierId: string
  warehouseId: string
  items: IGRNItem[]
  status: string // draft | received | verified | archived | rejected
  subtotal: number // integer cents
  tax: number // integer cents
  shipping: number // integer cents
  total: number // integer cents
  receivedDate: Date
  verifiedDate?: Date
  rejectionReason?: string
  attachments: string[]
  notes?: string
  createdBy: string
  verifiedBy?: string
  rejectedBy?: string
  deletedAt?: Date
  createdAt?: Date
  updatedAt?: Date
}

const grnItemSchema = new Schema({
  poLineIndex: { type: Number, required: true },
  productId: { type: String, required: true },
  sku: { type: String, required: true },
  quantity: { type: Number, required: true },
  receivedQty: { type: Number, required: true },
  rejectedQty: { type: Number, default: 0 },
  status: { type: String, enum: Object.values(GRN_ITEM_STATUSES), default: GRN_ITEM_STATUSES.PENDING },
  unitPrice: { type: Number, required: true },
  totalPrice: { type: Number, required: true },
  notes: { type: String },
})

const goodsReceiptNoteSchema = new Schema(
  {
    tenantId: { type: String, required: true, index: true },
    grnNumber: { type: String, required: true },
    poId: { type: String, required: true, index: true },
    poNumber: { type: String, required: true },
    supplierId: { type: String, required: true },
    warehouseId: { type: String, required: true, index: true },
    items: { type: [grnItemSchema], required: true, default: [] },
    status: {
      type: String,
      enum: Object.values(GRN_STATUSES),
      default: GRN_STATUSES.DRAFT,
      index: true,
    },
    subtotal: { type: Number, required: true, default: 0 },
    tax: { type: Number, required: true, default: 0 },
    shipping: { type: Number, required: true, default: 0 },
    total: { type: Number, required: true, default: 0 },
    receivedDate: { type: Date, required: true, default: () => new Date() },
    verifiedDate: { type: Date },
    rejectionReason: { type: String },
    attachments: { type: [String], default: [] },
    notes: { type: String },
    createdBy: { type: String, required: true },
    verifiedBy: { type: String },
    rejectedBy: { type: String },
    deletedAt: { type: Date },
  },
  {
    timestamps: true,
    collection: 'goodsReceiptNotes',
  }
)

// Compound indexes
goodsReceiptNoteSchema.index({ tenantId: 1, grnNumber: 1 }, { unique: true })
goodsReceiptNoteSchema.index({ tenantId: 1, poId: 1 })
goodsReceiptNoteSchema.index({ tenantId: 1, supplierId: 1 })
goodsReceiptNoteSchema.index({ tenantId: 1, warehouseId: 1 })
goodsReceiptNoteSchema.index({ tenantId: 1, status: 1 })
goodsReceiptNoteSchema.index({ tenantId: 1, createdAt: -1 })
goodsReceiptNoteSchema.index({ tenantId: 1, deletedAt: 1 })

export default mongoose.model<IGoodsReceiptNote>('GoodsReceiptNote', goodsReceiptNoteSchema)
