import mongoose, { Document, Schema } from 'mongoose'

export const WAREHOUSE_TYPES = {
  OWNED: 'owned',
  LEASED: 'leased',
  THREE_PL: '3pl',
} as const

export const WAREHOUSE_STATUSES = {
  ACTIVE: 'active',
  INACTIVE: 'inactive',
} as const

export interface IWarehouseAddress {
  line1: string
  line2?: string
  city: string
  state?: string
  postalCode?: string
  country: string           // ISO 3166-1 alpha-2 e.g. "US"
}

export interface IWarehouseZone {
  code: string              // e.g. "A", "COLD", "RECEIVING"
  name: string
  description?: string
}

export interface IWarehouse extends Document {
  tenantId: string

  name: string
  code: string              // short code, unique per tenant e.g. "WH-01"
  status: string

  address: IWarehouseAddress

  // Optional capacity in abstract units (used for utilization %)
  capacityUnits?: number

  zones: IWarehouseZone[]

  warehouseType: string     // 'owned' | 'leased' | '3pl'

  managerId?: string        // userId of warehouse manager
  isDefault: boolean        // exactly one warehouse can be default per tenant

  // IoT / integration
  iotEnabled: boolean       // Enterprise
  externalId?: string       // ERP/integration reference

  // Soft delete
  deletedAt?: Date

  createdBy: string
  createdAt: Date
  updatedAt: Date
}

const WarehouseAddressSchema = new Schema<IWarehouseAddress>(
  {
    line1: { type: String, required: true, trim: true },
    line2: { type: String, trim: true },
    city: { type: String, required: true, trim: true },
    state: { type: String, trim: true },
    postalCode: { type: String, trim: true },
    country: { type: String, required: true, trim: true, uppercase: true },
  },
  { _id: false },
)

const WarehouseZoneSchema = new Schema<IWarehouseZone>(
  {
    code: { type: String, required: true, trim: true, uppercase: true },
    name: { type: String, required: true, trim: true },
    description: { type: String },
  },
  { _id: false },
)

const WarehouseSchema = new Schema<IWarehouse>(
  {
    tenantId: { type: String, required: true },

    name: { type: String, required: true, trim: true },
    code: { type: String, required: true, trim: true, uppercase: true },
    status: {
      type: String,
      enum: Object.values(WAREHOUSE_STATUSES),
      required: true,
      default: WAREHOUSE_STATUSES.ACTIVE,
    },

    address: { type: WarehouseAddressSchema, required: true },

    capacityUnits: { type: Number, min: 1 },

    zones: { type: [WarehouseZoneSchema], default: [] },

    warehouseType: {
      type: String,
      enum: Object.values(WAREHOUSE_TYPES),
      default: WAREHOUSE_TYPES.OWNED,
    },

    managerId: { type: String },
    isDefault: { type: Boolean, default: false },

    iotEnabled: { type: Boolean, default: false },
    externalId: { type: String },

    deletedAt: { type: Date },
    createdBy: { type: String, required: true },
  },
  {
    timestamps: true,
    collection: 'warehouses',
  },
)

// Compound indexes
WarehouseSchema.index({ tenantId: 1, code: 1 }, { unique: true })
WarehouseSchema.index({ tenantId: 1, status: 1 })
WarehouseSchema.index({ tenantId: 1, isDefault: 1 })
WarehouseSchema.index({ tenantId: 1, deletedAt: 1 })

export const Warehouse = mongoose.model<IWarehouse>('Warehouse', WarehouseSchema)
