import mongoose, { Document, Schema } from 'mongoose'

export const SYNC_LOG_STATUSES = {
  QUEUED: 'queued',
  PROCESSING: 'processing',
  SUCCESS: 'success',
  FAILED: 'failed',
  DUPLICATE: 'duplicate',
  SKIPPED: 'skipped',
} as const

export interface ISyncLog extends Document {
  tenantId: string
  integrationId: string
  source: string
  eventType: string
  externalId?: string
  status: string
  payloadHash?: string
  payload?: Record<string, unknown>
  errorCode?: string
  errorMessage?: string
  attemptCount: number
  nextRetryAt?: Date
  processedAt?: Date
  clearedAt?: Date
  createdAt: Date
  updatedAt: Date
}

const SyncLogSchema = new Schema<ISyncLog>(
  {
    tenantId: { type: String, required: true },
    integrationId: { type: String, required: true },
    source: { type: String, required: true, trim: true },
    eventType: { type: String, required: true, trim: true },
    externalId: { type: String, trim: true },
    status: {
      type: String,
      enum: Object.values(SYNC_LOG_STATUSES),
      required: true,
      default: SYNC_LOG_STATUSES.QUEUED,
    },
    payloadHash: { type: String },
    payload: { type: Schema.Types.Mixed },
    errorCode: { type: String },
    errorMessage: { type: String },
    attemptCount: { type: Number, required: true, default: 0, min: 0 },
    nextRetryAt: { type: Date },
    processedAt: { type: Date },
    clearedAt: { type: Date },
  },
  {
    timestamps: true,
    collection: 'sync_logs',
  },
)

SyncLogSchema.index({ tenantId: 1, integrationId: 1, createdAt: -1 })
SyncLogSchema.index({ tenantId: 1, integrationId: 1, status: 1, createdAt: -1 })
SyncLogSchema.index({ tenantId: 1, integrationId: 1, externalId: 1 }, { unique: true, sparse: true })
SyncLogSchema.index({ createdAt: 1 }, { expireAfterSeconds: 60 * 60 * 24 * 90 })

export const SyncLog = mongoose.model<ISyncLog>('SyncLog', SyncLogSchema)