import mongoose, { Document, Schema } from 'mongoose'

export interface IImpersonationSession extends Document {
  platformUserId: string
  tenantId: string
  impersonationRole: 'admin' | 'manager' | 'viewer' | 'read_only'
  reason: string
  reasonNotes?: string
  tokenHash: string
  expiresAt: Date
  endedAt?: Date
  endedBy?: string
  actionsCount: number
  mutationsCount: number
  createdAt: Date
  updatedAt: Date
}

const ImpersonationSessionSchema = new Schema<IImpersonationSession>(
  {
    platformUserId: { type: String, required: true },
    tenantId: { type: String, required: true },
    impersonationRole: { type: String, enum: ['admin', 'manager', 'viewer', 'read_only'], required: true },
    reason: { type: String, required: true },
    reasonNotes: { type: String },
    tokenHash: { type: String, required: true },
    expiresAt: { type: Date, required: true },
    endedAt: { type: Date },
    endedBy: { type: String },
    actionsCount: { type: Number, default: 0 },
    mutationsCount: { type: Number, default: 0 },
  },
  {
    timestamps: true,
    collection: 'impersonation_sessions',
  },
)

ImpersonationSessionSchema.index({ platformUserId: 1, createdAt: -1 })
ImpersonationSessionSchema.index({ tenantId: 1, createdAt: -1 })
ImpersonationSessionSchema.index({ expiresAt: 1 })

export const ImpersonationSession = mongoose.model<IImpersonationSession>('ImpersonationSession', ImpersonationSessionSchema)
