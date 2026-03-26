import mongoose, { Document, Schema } from 'mongoose'

export const INTEGRATION_TYPES = {
  AMAZON: 'amazon',
  SHOPIFY: 'shopify',
  ERP: 'erp',
} as const

export const INTEGRATION_STATUSES = {
  CONNECTED: 'connected',
  DISCONNECTED: 'disconnected',
  ERROR: 'error',
  RATE_LIMITED: 'rate_limited',
} as const

export interface IIntegration extends Document {
  tenantId: string
  type: string
  status: string
  settings?: Record<string, unknown>
  errorCount: number
  lastSyncAt?: Date
  rateLimitedUntil?: Date
  deletedAt?: Date
  createdBy: string
  updatedBy?: string
  createdAt: Date
  updatedAt: Date
}

const IntegrationSchema = new Schema<IIntegration>(
  {
    tenantId: { type: String, required: true },
    type: {
      type: String,
      enum: Object.values(INTEGRATION_TYPES),
      required: true,
    },
    status: {
      type: String,
      enum: Object.values(INTEGRATION_STATUSES),
      required: true,
      default: INTEGRATION_STATUSES.DISCONNECTED,
    },
    settings: { type: Schema.Types.Mixed },
    errorCount: { type: Number, required: true, default: 0, min: 0 },
    lastSyncAt: { type: Date },
    rateLimitedUntil: { type: Date },
    deletedAt: { type: Date },
    createdBy: { type: String, required: true, default: 'system' },
    updatedBy: { type: String },
  },
  {
    timestamps: true,
    collection: 'integrations',
  },
)

IntegrationSchema.index({ tenantId: 1, type: 1 }, { unique: true })
IntegrationSchema.index({ tenantId: 1, status: 1 })
IntegrationSchema.index({ tenantId: 1, rateLimitedUntil: 1 })

export const Integration = mongoose.model<IIntegration>('Integration', IntegrationSchema)