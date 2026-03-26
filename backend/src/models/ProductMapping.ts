import mongoose, { Document, Schema } from 'mongoose'

export interface IProductMapping extends Document {
  tenantId: string
  integrationId: string
  imsProductId: string
  imsVariantSku?: string
  externalProductId: string
  externalVariantId?: string
  externalSku?: string
  syncEnabled: boolean
  lastSyncedAt?: Date
  lastSyncedQty?: number
  notes?: string
  createdAt: Date
  updatedAt: Date
}

const ProductMappingSchema = new Schema<IProductMapping>(
  {
    tenantId: { type: String, required: true },
    integrationId: { type: String, required: true },
    imsProductId: { type: String, required: true },
    imsVariantSku: { type: String },
    externalProductId: { type: String, required: true },
    externalVariantId: { type: String },
    externalSku: { type: String },
    syncEnabled: { type: Boolean, required: true, default: true },
    lastSyncedAt: { type: Date },
    lastSyncedQty: { type: Number },
    notes: { type: String },
  },
  {
    timestamps: true,
    collection: 'product_mappings',
  },
)

ProductMappingSchema.index({ tenantId: 1, integrationId: 1, imsProductId: 1 }, { unique: true })
ProductMappingSchema.index({ tenantId: 1, integrationId: 1, externalProductId: 1 })
ProductMappingSchema.index({ tenantId: 1, integrationId: 1, syncEnabled: 1 })

export const ProductMapping = mongoose.model<IProductMapping>('ProductMapping', ProductMappingSchema)