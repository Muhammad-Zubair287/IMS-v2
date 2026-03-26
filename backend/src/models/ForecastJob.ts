import mongoose, { Document, Schema } from 'mongoose'

// Enterprise feature only (Section 12 — AI Forecasting)
// Tracks a batch job that generates forecasts for multiple products
// Triggered weekly by cron, or on-demand by user/admin
// One job document per execution

export const FORECAST_JOB_STATUSES = {
  PENDING: 'pending',           // queued, not yet started
  IN_PROGRESS: 'in_progress',   // actively generating forecasts
  COMPLETED: 'completed',       // finished, all products processed
  FAILED: 'failed',             // job crashed or was terminated
  CANCELLED: 'cancelled',       // user manually stopped
  PARTIAL: 'partial',           // some products succeeded, some failed
} as const

export interface IForecastJob extends Document {
  tenantId: string

  // Job spec
  horizonDays: number           // 30, 60, or 90
  status: string
  triggerType: string           // 'scheduled' (weekly cron), 'manual' (user-initiated), 'on_demand'

  // Scope
  productIds?: string[]         // if null, regenerate all products; otherwise specific list
  warehouseId?: string          // if specified, only products in this warehouse
  forceRegenerate: boolean      // true = regenerate even if previous exists

  // Execution metadata
  startedAt?: Date              // job start timestamp
  completedAt?: Date            // job completion timestamp
  durationSeconds?: number      // elapsed time

  // Progress & Results
  totalProducts: number         // total products to process
  processedCount: number        // products successfully forecast
  failedCount: number           // products that errored
  skippedCount: number          // products skipped (already valid forecast)

  // Error tracking
  jobErrors: Array<{
    productId: string
    errorCode: string
    errorMessage: string
  }>

  // Bulk statistics
  totalMape: number             // average MAPE across all forecasts
  totalTrainingPoints: number   // total training data points used
  averageDataPoints: number     // per-product average

  // Metadata
  triggeredBy: string           // user ID or 'system'
  bullJobId?: string            // Bull queue job ID for correlation
  notes?: string

  createdAt: Date
  updatedAt: Date
}

const ForecastJobSchema = new Schema<IForecastJob>(
  {
    tenantId: { type: String, required: true },

    horizonDays: { type: Number, required: true, enum: [30, 60, 90] },
    status: {
      type: String,
      enum: Object.values(FORECAST_JOB_STATUSES),
      required: true,
      default: FORECAST_JOB_STATUSES.PENDING,
    },
    triggerType: {
      type: String,
      enum: ['scheduled', 'manual', 'on_demand'],
      required: true,
    },

    productIds: { type: [String] },
    warehouseId: { type: String },
    forceRegenerate: { type: Boolean, required: true, default: false },

    startedAt: { type: Date },
    completedAt: { type: Date },
    durationSeconds: { type: Number },

    totalProducts: { type: Number, required: true, default: 0, min: 0 },
    processedCount: { type: Number, required: true, default: 0, min: 0 },
    failedCount: { type: Number, required: true, default: 0, min: 0 },
    skippedCount: { type: Number, required: true, default: 0, min: 0 },

    jobErrors: {
      type: [
        {
          productId: { type: String, required: true },
          errorCode: { type: String, required: true },
          errorMessage: { type: String, required: true },
        },
      ],
      default: [],
    },

    totalMape: { type: Number },
    totalTrainingPoints: { type: Number, default: 0 },
    averageDataPoints: { type: Number },

    triggeredBy: { type: String, required: true }, // user ID or 'system'
    bullJobId: { type: String, trim: true },      // for tracing
    notes: { type: String },
  },
  {
    timestamps: true,
    collection: 'forecast_jobs',
  },
)

// Compound indexes
ForecastJobSchema.index({ tenantId: 1, status: 1 })
ForecastJobSchema.index({ tenantId: 1, horizonDays: 1, createdAt: -1 }) // recent jobs per horizon
ForecastJobSchema.index({ tenantId: 1, triggerType: 1, status: 1 })     // find scheduled jobs
ForecastJobSchema.index({ tenantId: 1, createdAt: -1 })                 // job history
ForecastJobSchema.index(
  { tenantId: 1, status: 1, startedAt: 1 },
  { name: 'forecast_jobs_in_progress' },
)                                                                         // in-progress jobs

export const ForecastJob = mongoose.model<IForecastJob>('ForecastJob', ForecastJobSchema)
