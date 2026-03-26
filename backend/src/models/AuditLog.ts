import mongoose, { Document, Schema } from 'mongoose'

export interface IAuditLog extends Document {
  tenantId: string

  // Who
  userId?: string           // null for system-generated actions
  userEmail?: string
  userRole?: string

  // What
  method: string            // HTTP method: POST | PUT | PATCH | DELETE
  url: string               // request URL path
  statusCode: number        // HTTP response status code
  action: string            // semantic action e.g. "products.create", "users.update"

  // Which entity
  entity?: string           // e.g. "product", "user", "warehouse", "transaction"
  entityId?: string

  // Data changes
  changes?: {
    before?: Record<string, unknown>
    after?: Record<string, unknown>
  }

  // Request details
  ipAddress?: string
  userAgent?: string
  requestId?: string

  // Performance
  durationMs?: number       // response time in milliseconds

  // Impersonation tracing
  impersonatedBy?: string   // platform admin userId if impersonating
  impersonationSessionId?: string

  createdAt: Date
  // No updatedAt — audit logs are immutable
}

const AuditLogSchema = new Schema<IAuditLog>(
  {
    tenantId: { type: String, required: true },

    userId: { type: String },
    userEmail: { type: String },
    userRole: { type: String },

    method: { type: String, required: true, uppercase: true },
    url: { type: String, required: true },
    statusCode: { type: Number, required: true },
    action: { type: String, required: true },

    entity: { type: String },
    entityId: { type: String },

    changes: {
      before: { type: Schema.Types.Mixed },
      after: { type: Schema.Types.Mixed },
    },

    ipAddress: { type: String },
    userAgent: { type: String },
    requestId: { type: String },

    durationMs: { type: Number },

    impersonatedBy: { type: String },
    impersonationSessionId: { type: String },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },  // immutable — no updatedAt
    collection: 'audit_logs',
  },
)

// Compound indexes — primary query patterns
AuditLogSchema.index({ tenantId: 1, createdAt: -1 })
AuditLogSchema.index({ tenantId: 1, userId: 1, createdAt: -1 })
AuditLogSchema.index({ tenantId: 1, entity: 1, entityId: 1 })
AuditLogSchema.index({ tenantId: 1, action: 1 })
AuditLogSchema.index({ tenantId: 1, statusCode: 1 })

// Retention is tier-aware and handled by scheduled purge logic in audit service.

export const AuditLog = mongoose.model<IAuditLog>('AuditLog', AuditLogSchema)
