import mongoose, { Document, Schema } from 'mongoose'

// Growth+ feature

export const SUPPLIER_STATUSES = {
  ACTIVE: 'active',
  INACTIVE: 'inactive',
} as const

export interface ISupplierAddress {
  line1?: string
  line2?: string
  city?: string
  state?: string
  postalCode?: string
  country?: string  // ISO 3166-1 alpha-2
}

export interface ISupplier extends Document {
  tenantId: string

  name: string
  code: string          // unique short code per tenant e.g. "SUP-001"
  status: string

  // Contact
  contactName?: string
  contactEmail?: string
  contactPhone?: string

  address?: ISupplierAddress

  website?: string

  // Purchasing terms
  paymentTerms?: string   // e.g. "NET30", "COD"
  currency: string        // ISO 4217 e.g. "USD"
  leadTimeDays?: number   // average lead time in days

  notes?: string

  // External / integration reference
  externalId?: string     // ERP/accounting system ID

  // Soft delete
  deletedAt?: Date

  createdBy: string
  createdAt: Date
  updatedAt: Date
}

const SupplierAddressSchema = new Schema<ISupplierAddress>(
  {
    line1: { type: String, trim: true },
    line2: { type: String, trim: true },
    city: { type: String, trim: true },
    state: { type: String, trim: true },
    postalCode: { type: String, trim: true },
    country: { type: String, trim: true, uppercase: true },
  },
  { _id: false },
)

const SupplierSchema = new Schema<ISupplier>(
  {
    tenantId: { type: String, required: true },

    name: { type: String, required: true, trim: true },
    code: { type: String, required: true, trim: true, uppercase: true },
    status: {
      type: String,
      enum: Object.values(SUPPLIER_STATUSES),
      required: true,
      default: SUPPLIER_STATUSES.ACTIVE,
    },

    contactName: { type: String, trim: true },
    contactEmail: { type: String, lowercase: true, trim: true },
    contactPhone: { type: String, trim: true },

    address: { type: SupplierAddressSchema },

    website: { type: String, trim: true },

    paymentTerms: { type: String, trim: true },
    currency: { type: String, required: true, default: 'USD', trim: true, uppercase: true },
    leadTimeDays: { type: Number, min: 0 },

    notes: { type: String },
    externalId: { type: String },

    deletedAt: { type: Date },
    createdBy: { type: String, required: true },
  },
  {
    timestamps: true,
    collection: 'suppliers',
  },
)

// Compound indexes
SupplierSchema.index({ tenantId: 1, code: 1 }, { unique: true })
SupplierSchema.index({ tenantId: 1, status: 1 })
SupplierSchema.index({ tenantId: 1, name: 'text' })
SupplierSchema.index({ tenantId: 1, deletedAt: 1 })

export const Supplier = mongoose.model<ISupplier>('Supplier', SupplierSchema)
