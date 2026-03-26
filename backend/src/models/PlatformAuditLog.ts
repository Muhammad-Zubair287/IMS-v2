import mongoose, { Document, Schema } from 'mongoose'

export interface IPlatformAuditLog extends Document {
  platformUserId: string
  platformUserEmail: string
  platformUserRole: string
  action: string
  targetType: string
  targetId?: string
  targetTenantId?: string
  before?: Record<string, unknown>
  after?: Record<string, unknown>
  ipAddress?: string
  userAgent?: string
  requestId?: string
  sessionId?: string
  impersonationSessionId?: string
  createdAt: Date
}

const PlatformAuditLogSchema = new Schema<IPlatformAuditLog>(
  {
    platformUserId: { type: String, required: true },
    platformUserEmail: { type: String, required: true },
    platformUserRole: { type: String, required: true },
    action: { type: String, required: true },
    targetType: { type: String, required: true },
    targetId: { type: String },
    targetTenantId: { type: String },
    before: { type: Schema.Types.Mixed },
    after: { type: Schema.Types.Mixed },
    ipAddress: { type: String },
    userAgent: { type: String },
    requestId: { type: String },
    sessionId: { type: String },
    impersonationSessionId: { type: String },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    collection: 'platform_audit_logs',
  },
)

// Primary admin investigation lookups.
PlatformAuditLogSchema.index({ createdAt: -1 })
PlatformAuditLogSchema.index({ platformUserId: 1, createdAt: -1 })
PlatformAuditLogSchema.index({ targetType: 1, targetId: 1, createdAt: -1 })
PlatformAuditLogSchema.index({ targetTenantId: 1, createdAt: -1 })

// Enforce append-only behavior at model level.
PlatformAuditLogSchema.pre('updateOne', function blockUpdates(next) {
  next(new Error('PlatformAuditLog is immutable and cannot be updated'))
})
PlatformAuditLogSchema.pre('findOneAndUpdate', function blockFindOneAndUpdate(next) {
  next(new Error('PlatformAuditLog is immutable and cannot be updated'))
})
PlatformAuditLogSchema.pre('deleteOne', function blockDeletes(next) {
  next(new Error('PlatformAuditLog is immutable and cannot be deleted'))
})
PlatformAuditLogSchema.pre('findOneAndDelete', function blockFindOneAndDelete(next) {
  next(new Error('PlatformAuditLog is immutable and cannot be deleted'))
})

export const PlatformAuditLog = mongoose.model<IPlatformAuditLog>('PlatformAuditLog', PlatformAuditLogSchema)
