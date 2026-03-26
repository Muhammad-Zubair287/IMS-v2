import mongoose, { Document, Schema } from 'mongoose'

export const PRODUCT_STATUSES = {
  ACTIVE: 'active',
  INACTIVE: 'inactive',
  DISCONTINUED: 'discontinued',
} as const

export interface IWarehouseStock {
  warehouseId: string
  quantity: number          // integer (units)
  reservedQuantity: number  // allocated to pending orders
  location?: string         // e.g. "Aisle B, Shelf 3"
}

export interface IProductDimensions {
  length: number  // cm
  width: number   // cm
  height: number  // cm
}

export interface IProduct extends Document {
  tenantId: string

  // Core identity
  sku: string
  name: string
  description?: string
  category?: string
  tags: string[]
  status: string

  // Unit & measurement
  unitOfMeasure: string     // 'each', 'kg', 'litre', 'box', etc.
  weight?: number           // kg

  dimensions?: IProductDimensions

  // Pricing — ALL values in integer cents
  costPrice: number         // integer cents
  sellingPrice: number      // integer cents

  // Stock management
  reorderPoint: number      // trigger reorder alert when total qty falls below
  reorderQuantity: number   // suggested order quantity

  // Identifiers
  barcode?: string          // EAN-13, UPC-A, QR, etc.
  supplierId?: string       // primary supplier (Growth+)

  // Media
  images: string[]          // S3 URLs

  // Stock across warehouses
  warehouseStock: IWarehouseStock[]

  // Integration data
  amazonAsin?: string
  shopifyProductId?: string

  // Custom fields (Enterprise)
  customFields?: Record<string, string | number | boolean>

  // Soft delete
  deletedAt?: Date

  createdBy: string         // userId
  updatedBy?: string        // userId

  createdAt: Date
  updatedAt: Date
}

const WarehouseStockSchema = new Schema<IWarehouseStock>(
  {
    warehouseId: { type: String, required: true },
    quantity: { type: Number, required: true, default: 0, min: 0 },
    reservedQuantity: { type: Number, required: true, default: 0, min: 0 },
    location: { type: String },
  },
  { _id: false },
)

const ProductDimensionsSchema = new Schema<IProductDimensions>(
  {
    length: { type: Number, min: 0 },
    width: { type: Number, min: 0 },
    height: { type: Number, min: 0 },
  },
  { _id: false },
)

const ProductSchema = new Schema<IProduct>(
  {
    tenantId: { type: String, required: true },

    sku: { type: String, required: true, trim: true, uppercase: true },
    name: { type: String, required: true, trim: true },
    description: { type: String },
    category: { type: String, trim: true },
    tags: { type: [String], default: [] },
    status: {
      type: String,
      enum: Object.values(PRODUCT_STATUSES),
      required: true,
      default: PRODUCT_STATUSES.ACTIVE,
    },

    unitOfMeasure: { type: String, required: true, default: 'each', trim: true },
    weight: { type: Number, min: 0 },
    dimensions: { type: ProductDimensionsSchema },

    costPrice: { type: Number, required: true, default: 0, min: 0 },   // cents
    sellingPrice: { type: Number, required: true, default: 0, min: 0 }, // cents

    reorderPoint: { type: Number, required: true, default: 0, min: 0 },
    reorderQuantity: { type: Number, required: true, default: 0, min: 0 },

    barcode: { type: String, trim: true },
    supplierId: { type: String },

    images: { type: [String], default: [] },
    warehouseStock: { type: [WarehouseStockSchema], default: [] },

    amazonAsin: { type: String },
    shopifyProductId: { type: String },
    customFields: { type: Schema.Types.Mixed },

    deletedAt: { type: Date },
    createdBy: { type: String, required: true },
    updatedBy: { type: String },
  },
  {
    timestamps: true,
    collection: 'products',
  },
)

// Compound indexes — tenantId first on every query
ProductSchema.index({ tenantId: 1, sku: 1 }, { unique: true })
ProductSchema.index({ tenantId: 1, status: 1 })
ProductSchema.index({ tenantId: 1, category: 1 })
ProductSchema.index({ tenantId: 1, supplierId: 1 })
ProductSchema.index({ tenantId: 1, 'warehouseStock.warehouseId': 1 })
ProductSchema.index({ tenantId: 1, deletedAt: 1 })
ProductSchema.index({ tenantId: 1, name: 'text', sku: 'text', description: 'text' })

export const Product = mongoose.model<IProduct>('Product', ProductSchema)
