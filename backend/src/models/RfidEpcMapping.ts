import mongoose, { Document, Schema } from 'mongoose'

export interface IRfidEpcMapping extends Document {
  tenantId: string
  epc: string
  productId: string
  warehouseId: string
  notes?: string
  createdBy: string
  deletedAt?: Date
  createdAt: Date
  updatedAt: Date
}

const RfidEpcMappingSchema = new Schema<IRfidEpcMapping>(
  {
    tenantId: { type: String, required: true, index: true },
    epc: { type: String, required: true, trim: true, uppercase: true },
    productId: { type: String, required: true, index: true },
    warehouseId: { type: String, required: true, index: true },
    notes: { type: String, maxlength: 500 },
    createdBy: { type: String, required: true },
    deletedAt: { type: Date },
  },
  {
    timestamps: true,
    collection: 'rfid_epc_mappings',
  },
)

RfidEpcMappingSchema.index({ tenantId: 1, epc: 1 }, { unique: true })
RfidEpcMappingSchema.index({ tenantId: 1, warehouseId: 1, deletedAt: 1 })
RfidEpcMappingSchema.index({ tenantId: 1, productId: 1, deletedAt: 1 })

export const RfidEpcMapping = mongoose.model<IRfidEpcMapping>('RfidEpcMapping', RfidEpcMappingSchema)
