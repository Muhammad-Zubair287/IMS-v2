import mongoose, { Document, Schema } from 'mongoose'
import { TRANSACTION_TYPES, TRANSACTION_STATUSES } from '@/constants'

export interface ITransaction extends Document {
  tenantId: string

  // Type & status
  type: string
  status: string

  // Product snapshot — stored at time of transaction so history is preserved
  productId: string
  sku: string
  productName: string

  // Location
  warehouseId: string          // source warehouse
  toWarehouseId?: string       // destination warehouse (TRANSFER only)
  zone?: string                // optional zone/location within warehouse

  // Quantity & cost — ALL money in integer cents
  quantity: number             // positive integer; direction determined by type
  unitCost: number             // cost per unit in cents at time of transaction
  totalCost: number            // quantity × unitCost (cents)

  // Reference & notes
  reference?: string           // PO number, SO number, shipment ID, etc.
  notes?: string

  // Batch / expiry tracking
  batchNumber?: string
  expiryDate?: Date

  // Supplier (STOCK_IN)
  supplierId?: string

  // Performed by
  performedBy: string          // userId

  // Approval workflow (PENDING_APPROVAL → APPROVED / REJECTED)
  approvedBy?: string
  approvedAt?: Date
  rejectedBy?: string
  rejectedAt?: Date
  rejectionReason?: string

  // Reversal
  reversedBy?: string
  reversedAt?: Date
  reversalNotes?: string
  reversalOfTransactionId?: string  // original transaction this reverses
  reversedByTransactionId?: string  // the reversal transaction (set on original)

  // IoT / Integration metadata
  metadata?: Record<string, unknown>

  createdAt: Date
  updatedAt: Date
}

const TransactionSchema = new Schema<ITransaction>(
  {
    tenantId: { type: String, required: true },

    type: {
      type: String,
      enum: Object.values(TRANSACTION_TYPES),
      required: true,
    },
    status: {
      type: String,
      enum: Object.values(TRANSACTION_STATUSES),
      required: true,
      default: TRANSACTION_STATUSES.COMPLETED,
    },

    productId: { type: String, required: true },
    sku: { type: String, required: true, uppercase: true, trim: true },
    productName: { type: String, required: true },

    warehouseId: { type: String, required: true },
    toWarehouseId: { type: String },
    zone: { type: String },

    quantity: { type: Number, required: true, min: 1 },
    unitCost: { type: Number, required: true, default: 0, min: 0 },    // cents
    totalCost: { type: Number, required: true, default: 0, min: 0 },   // cents

    reference: { type: String, trim: true },
    notes: { type: String },

    batchNumber: { type: String, trim: true },
    expiryDate: { type: Date },

    supplierId: { type: String },

    performedBy: { type: String, required: true },

    approvedBy: { type: String },
    approvedAt: { type: Date },
    rejectedBy: { type: String },
    rejectedAt: { type: Date },
    rejectionReason: { type: String },

    reversedBy: { type: String },
    reversedAt: { type: Date },
    reversalNotes: { type: String },
    reversalOfTransactionId: { type: String },
    reversedByTransactionId: { type: String },

    metadata: { type: Schema.Types.Mixed },
  },
  {
    timestamps: true,
    collection: 'transactions',
  },
)

// Compound indexes
TransactionSchema.index({ tenantId: 1, productId: 1 })
TransactionSchema.index({ tenantId: 1, warehouseId: 1 })
TransactionSchema.index({ tenantId: 1, status: 1 })
TransactionSchema.index({ tenantId: 1, type: 1 })
TransactionSchema.index({ tenantId: 1, performedBy: 1 })
TransactionSchema.index({ tenantId: 1, supplierId: 1 })
TransactionSchema.index({ tenantId: 1, createdAt: -1 })
TransactionSchema.index({ tenantId: 1, productId: 1, createdAt: -1 })
TransactionSchema.index({ tenantId: 1, warehouseId: 1, createdAt: -1 })

export const Transaction = mongoose.model<ITransaction>('Transaction', TransactionSchema)
