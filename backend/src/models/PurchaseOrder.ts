import mongoose, { Document, Schema } from 'mongoose'

export const PO_STATUSES = {
  DRAFT: 'draft',
  SUBMITTED: 'submitted',
  APPROVED: 'approved',
  REJECTED: 'rejected',
  SENT: 'sent',
  ACKNOWLEDGED: 'acknowledged',
  RECEIVING: 'receiving',
  RECEIVED: 'received',
  INVOICED: 'invoiced',
  PAID: 'paid',
  CANCELLED: 'cancelled',
} as const

export interface IPOLine {
  productId: string
  productName: string
  sku: string
  description?: string
  quantity: number
  unitPrice: number // integer cents
  totalPrice: number // integer cents (quantity × unitPrice)
  receivedQty: number
  status: string // pending | receiving | received | cancelled
}

export interface IPurchaseOrder extends Document {
  tenantId: string

  // Core identity
  poNumber: string // auto-generated, immutable e.g. "PO-2024-0001"
  supplierId: string // ref to Supplier._id
  warehouseId?: string // destination warehouse

  // Dates
  orderDate: Date
  expectedDeliveryDate?: Date
  actualDeliveryDate?: Date
  sentAt?: Date
  acknowledgedAt?: Date

  // Lines
  lines: IPOLine[]

  // Totals
  subtotalCents: number // sum of line totalPrice
  taxCents: number // tax amount in cents
  shippingCents: number // shipping in cents
  totalCents: number // subtotal + tax + shipping

  // Status & workflow
  status: string
  incomingQty: number // running count of ordered qty not yet received

  // Communication
  attachments?: string[] // S3 URLs
  notes?: string

  // Tracking
  createdBy: string // userId
  approvedBy?: string
  sentBy?: string
  cancelledBy?: string
  cancelledAt?: Date
  cancellationReason?: string

  // Soft delete
  deletedAt?: Date

  createdAt: Date
  updatedAt: Date
}

const poLineSchema = new Schema<IPOLine>(
  {
    productId: { type: String, required: true },
    productName: { type: String, required: true },
    sku: { type: String, required: true, uppercase: true },
    description: { type: String },
    quantity: { type: Number, required: true, min: 1 },
    unitPrice: { type: Number, required: true, min: 0 },
    totalPrice: { type: Number, required: true, min: 0 },
    receivedQty: { type: Number, default: 0, min: 0 },
    status: { type: String, default: 'pending' },
  },
  { _id: false }
)

const purchaseOrderSchema = new Schema<IPurchaseOrder>(
  {
    tenantId: { type: String, required: true },

    poNumber: { type: String, required: true, uppercase: true },
    supplierId: { type: String, required: true },
    warehouseId: { type: String },

    orderDate: { type: Date, required: true, default: () => new Date() },
    expectedDeliveryDate: { type: Date },
    actualDeliveryDate: { type: Date },
    sentAt: { type: Date },
    acknowledgedAt: { type: Date },

    lines: { type: [poLineSchema], default: [] },

    subtotalCents: { type: Number, default: 0, min: 0 },
    taxCents: { type: Number, default: 0, min: 0 },
    shippingCents: { type: Number, default: 0, min: 0 },
    totalCents: { type: Number, default: 0, min: 0 },

    status: {
      type: String,
      enum: Object.values(PO_STATUSES),
      required: true,
      default: PO_STATUSES.DRAFT,
    },
    incomingQty: { type: Number, default: 0, min: 0 },

    attachments: { type: [String], default: [] },
    notes: { type: String },

    createdBy: { type: String, required: true },
    approvedBy: { type: String },
    sentBy: { type: String },
    cancelledBy: { type: String },
    cancelledAt: { type: Date },
    cancellationReason: { type: String },

    deletedAt: { type: Date },
  },
  {
    timestamps: true,
    collection: 'purchaseOrders',
  }
)

// Compound indexes
purchaseOrderSchema.index({ tenantId: 1, poNumber: 1 }, { unique: true })
purchaseOrderSchema.index({ tenantId: 1, supplierId: 1 })
purchaseOrderSchema.index({ tenantId: 1, status: 1 })
purchaseOrderSchema.index({ tenantId: 1, warehouseId: 1 })
purchaseOrderSchema.index({ tenantId: 1, createdAt: -1 })
purchaseOrderSchema.index({ tenantId: 1, deletedAt: 1 })

export default mongoose.model<IPurchaseOrder>('PurchaseOrder', purchaseOrderSchema)
