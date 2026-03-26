import mongoose, { Document, Schema } from 'mongoose'

/**
 * Stock Take Count Line (embedded in stockTakes.countLines)
 */
export interface IStockTakeCountLine {
  productId: mongoose.Types.ObjectId
  variantSku?: string
  expectedQty: number
  countedQty?: number
  varianceQty?: number
  varianceValue?: number
  status: 'pending' | 'counted' | 'discrepancy' | 'approved' | 'ignored'
  countedBy?: mongoose.Types.ObjectId
  countedAt?: Date
  recount: boolean
  notes?: string
  photoUrls?: string[]
}

/**
 * Stock Take Summary (computed on completion)
 */
export interface IStockTakeSummary {
  productsExpected: number
  productsCounted: number
  discrepancies: number
  totalVarianceValue: number
  accuracyPct: number
}

/**
 * Stock Take Recurrence (for Enterprise scheduled stock takes)
 */
export interface IStockTakeRecurrence {
  frequency: 'daily' | 'weekly' | 'monthly' | 'quarterly'
  dayOfWeek?: number
  dayOfMonth?: number
}

/**
 * Stock Take Document
 */
export interface IStockTake extends Document {
  tenantId: mongoose.Types.ObjectId
  name: string
  type: 'full' | 'partial' | 'spot_check' | 'cycle_count' | 'blind'
  warehouseId: mongoose.Types.ObjectId
  zoneIds?: mongoose.Types.ObjectId[]
  categoryIds?: mongoose.Types.ObjectId[]
  productIds?: mongoose.Types.ObjectId[]
  status: 'draft' | 'in_progress' | 'counting' | 'review' | 'completed' | 'cancelled'
  isBlind: boolean
  scheduledAt?: Date
  recurrence?: IStockTakeRecurrence
  startedAt?: Date
  completedAt?: Date
  assignedTo?: mongoose.Types.ObjectId[]
  createdBy: mongoose.Types.ObjectId
  approvedBy?: mongoose.Types.ObjectId
  summary?: IStockTakeSummary
  countLines: IStockTakeCountLine[]
  deletedAt?: Date
  createdAt: Date
  updatedAt: Date
}

// Enums
export const STOCK_TAKE_TYPES = {
  FULL: 'full',
  PARTIAL: 'partial',
  SPOT_CHECK: 'spot_check',
  CYCLE_COUNT: 'cycle_count',
  BLIND: 'blind',
} as const

export const STOCK_TAKE_STATUSES = {
  DRAFT: 'draft',
  IN_PROGRESS: 'in_progress',
  COUNTING: 'counting',
  REVIEW: 'review',
  COMPLETED: 'completed',
  CANCELLED: 'cancelled',
} as const

export const STOCK_TAKE_COUNT_LINE_STATUSES = {
  PENDING: 'pending',
  COUNTED: 'counted',
  DISCREPANCY: 'discrepancy',
  APPROVED: 'approved',
  IGNORED: 'ignored',
} as const

// Mongoose Schema
const countLineSchema = new Schema<IStockTakeCountLine>(
  {
    productId: {
      type: Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
    },
    variantSku: String,
    expectedQty: {
      type: Number,
      required: true,
      min: 0,
    },
    countedQty: {
      type: Number,
      min: 0,
    },
    varianceQty: {
      type: Number,
      default: 0,
    },
    varianceValue: {
      type: Number,
      default: 0,
    },
    status: {
      type: String,
      enum: Object.values(STOCK_TAKE_COUNT_LINE_STATUSES),
      default: STOCK_TAKE_COUNT_LINE_STATUSES.PENDING,
    },
    countedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
    },
    countedAt: Date,
    recount: {
      type: Boolean,
      default: false,
    },
    notes: {
      type: String,
      maxlength: 500,
    },
    photoUrls: [String],
  },
  { _id: false }
)

const recurrenceSchema = new Schema<IStockTakeRecurrence>(
  {
    frequency: {
      type: String,
      enum: ['daily', 'weekly', 'monthly', 'quarterly'],
      required: true,
    },
    dayOfWeek: Number,
    dayOfMonth: Number,
  },
  { _id: false }
)

const summarySchema = new Schema<IStockTakeSummary>(
  {
    productsExpected: {
      type: Number,
      default: 0,
    },
    productsCounted: {
      type: Number,
      default: 0,
    },
    discrepancies: {
      type: Number,
      default: 0,
    },
    totalVarianceValue: {
      type: Number,
      default: 0,
    },
    accuracyPct: {
      type: Number,
      default: 0,
    },
  },
  { _id: false }
)

const stockTakeSchema = new Schema<IStockTake>(
  {
    tenantId: {
      type: Schema.Types.ObjectId,
      ref: 'Tenant',
      required: true,
    },
    name: {
      type: String,
      required: true,
      maxlength: 100,
    },
    type: {
      type: String,
      enum: Object.values(STOCK_TAKE_TYPES),
      required: true,
    },
    warehouseId: {
      type: Schema.Types.ObjectId,
      ref: 'Warehouse',
      required: true,
    },
    zoneIds: [
      {
        type: Schema.Types.ObjectId,
        ref: 'WarehouseZone',
      },
    ],
    categoryIds: [
      {
        type: Schema.Types.ObjectId,
        ref: 'ProductCategory',
      },
    ],
    productIds: [
      {
        type: Schema.Types.ObjectId,
        ref: 'Product',
      },
    ],
    status: {
      type: String,
      enum: Object.values(STOCK_TAKE_STATUSES),
      default: STOCK_TAKE_STATUSES.DRAFT,
    },
    isBlind: {
      type: Boolean,
      default: false,
    },
    scheduledAt: Date,
    recurrence: recurrenceSchema,
    startedAt: Date,
    completedAt: Date,
    assignedTo: [
      {
        type: Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    approvedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
    },
    summary: summarySchema,
    countLines: [countLineSchema],
    deletedAt: Date,
  },
  {
    timestamps: true,
    collection: 'stockTakes',
  }
)

// Indexes for performance and queries
stockTakeSchema.index({ tenantId: 1, status: 1 })
stockTakeSchema.index({ tenantId: 1, warehouseId: 1, status: 1 })
stockTakeSchema.index({ tenantId: 1, assignedTo: 1, status: 1 })
stockTakeSchema.index({ tenantId: 1, createdAt: -1 })
stockTakeSchema.index({ tenantId: 1, scheduledAt: 1, status: 1 })
stockTakeSchema.index({ tenantId: 1, deletedAt: 1 })

export default mongoose.model<IStockTake>('StockTake', stockTakeSchema)
