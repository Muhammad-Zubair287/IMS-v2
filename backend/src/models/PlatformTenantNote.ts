import mongoose, { Document, Schema } from 'mongoose'

export interface IPlatformTenantNote extends Document {
  tenantId: string
  note: string
  createdByPlatformUserId: string
  createdByPlatformUserEmail: string
  createdAt: Date
}

const PlatformTenantNoteSchema = new Schema<IPlatformTenantNote>(
  {
    tenantId: { type: String, required: true },
    note: { type: String, required: true, trim: true, maxlength: 2000 },
    createdByPlatformUserId: { type: String, required: true },
    createdByPlatformUserEmail: { type: String, required: true },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    collection: 'platform_tenant_notes',
  },
)

PlatformTenantNoteSchema.index({ tenantId: 1, createdAt: -1 })
PlatformTenantNoteSchema.index({ createdByPlatformUserId: 1, createdAt: -1 })

export const PlatformTenantNote = mongoose.model<IPlatformTenantNote>('PlatformTenantNote', PlatformTenantNoteSchema)
