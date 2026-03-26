import mongoose, { Document, Schema } from 'mongoose'

export const ANALYTICS_GRANULARITIES = {
  DAY: 'day',
  WEEK: 'week',
  MONTH: 'month',
} as const

export interface IAnalyticsSnapshot extends Document {
  tenantId: string
  metricKey: string
  granularity: string
  snapshotDate: Date
  rangeStart: Date
  rangeEnd: Date
  payload: Record<string, unknown>
  generatedAt: Date
  createdAt: Date
  updatedAt: Date
}

const AnalyticsSnapshotSchema = new Schema<IAnalyticsSnapshot>(
  {
    tenantId: { type: String, required: true },
    metricKey: { type: String, required: true, trim: true },
    granularity: {
      type: String,
      enum: Object.values(ANALYTICS_GRANULARITIES),
      required: true,
    },
    snapshotDate: { type: Date, required: true },
    rangeStart: { type: Date, required: true },
    rangeEnd: { type: Date, required: true },
    payload: { type: Schema.Types.Mixed, required: true, default: {} },
    generatedAt: { type: Date, required: true, default: () => new Date() },
  },
  {
    timestamps: true,
    collection: 'analytics_snapshots',
  },
)

// Tenant-first indexes for fast time-series analytics reads.
AnalyticsSnapshotSchema.index(
  { tenantId: 1, metricKey: 1, granularity: 1, snapshotDate: 1 },
  { unique: true },
)
AnalyticsSnapshotSchema.index({ tenantId: 1, metricKey: 1, generatedAt: -1 })
AnalyticsSnapshotSchema.index({ tenantId: 1, snapshotDate: -1 })

export const AnalyticsSnapshot = mongoose.model<IAnalyticsSnapshot>(
  'AnalyticsSnapshot',
  AnalyticsSnapshotSchema,
)
