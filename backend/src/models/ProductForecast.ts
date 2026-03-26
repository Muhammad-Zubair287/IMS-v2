import mongoose, { Document, Schema } from 'mongoose'

// Enterprise feature only (Section 12 — AI Forecasting)
// Stores ARIMA/SARIMA demand forecast for a single product
// One forecast = 30/60/90 day prediction with point + upper/lower bounds
// Re-generated weekly or on-demand

export const FORECAST_STATUSES = {
  VALID: 'valid',               // forecast is current and reliable
  STALE: 'stale',               // forecast is >7 days old, needs regeneration
  ERROR: 'error',               // generation failed, check errorMessage
  INSUFFICIENT_DATA: 'insufficient_data', // <30 days of transaction history
} as const

export interface IProductForecast extends Document {
  tenantId: string
  productId: string             // ref to Product._id

  // Forecast spec
  horizonDays: number           // 30, 60, or 90
  status: string                // valid, stale, error, insufficient_data
  modelType: string             // 'ARIMA', 'SARIMA', 'SIMPLE' (fallback)

  // Point forecast + confidence intervals (95% by default)
  forecast: Array<{
    day: number                 // day offset from forecastStartDate (0, 1, 2, ...)
    date: Date                  // absolute date
    point: number               // predicted quantity (units)
    lowerBound: number          // 5th percentile
    upperBound: number          // 95th percentile
  }>

  // Quality metrics
  mape: number                  // mean absolute % error (0-100, lower is better)
  rmse: number                  // root mean squared error
  mae: number                   // mean absolute error
  trainingDataPoints: number    // number of historical transaction records used

  // Input data summary
  forecastStartDate: Date       // first day of forecast period
  trainingStartDate: Date       // first transaction in training set
  trainingEndDate: Date         // last transaction in training set

  // Model parameters (ARIMA: p,d,q; SARIMA adds seasonal m,P,D,Q)
  modelParams?: {
    p?: number
    d?: number
    q?: number
    m?: number   // seasonal period (7 for weekly, 365 for yearly)
    P?: number
    D?: number
    Q?: number
  }

  // Error handling
  errorMessage?: string         // if status === 'error', reason for failure
  errorCode?: string            // INSUFFICIENT_DATA, ARIMA_FAILED, SINGULAR_MATRIX, etc

  // Metadata
  generatedBy: string           // 'system' or 'manual'
  generatedAt: Date
  nextRegenDate: Date           // when forecast will be recalculated (weekly by default)

  createdAt: Date
  updatedAt: Date
}

const ProductForecastSchema = new Schema<IProductForecast>(
  {
    tenantId: { type: String, required: true },
    productId: { type: String, required: true },

    horizonDays: { type: Number, required: true, enum: [30, 60, 90] },
    status: {
      type: String,
      enum: Object.values(FORECAST_STATUSES),
      required: true,
      default: FORECAST_STATUSES.VALID,
    },
    modelType: { type: String, required: true, enum: ['ARIMA', 'SARIMA', 'SIMPLE'] },

    forecast: {
      type: [
        {
          day: { type: Number, required: true, min: 0 },
          date: { type: Date, required: true },
          point: { type: Number, required: true, min: 0 },
          lowerBound: { type: Number, required: true, min: 0 },
          upperBound: { type: Number, required: true, min: 0 },
        },
      ],
      required: true,
      validate: {
        validator: (v: unknown[]) => Array.isArray(v) && v.length > 0,
        message: 'Forecast must contain at least one prediction',
      },
    },

    mape: { type: Number, required: true, min: 0 },
    rmse: { type: Number, required: true, min: 0 },
    mae: { type: Number, required: true, min: 0 },
    trainingDataPoints: { type: Number, required: true, min: 1 },

    forecastStartDate: { type: Date, required: true },
    trainingStartDate: { type: Date, required: true },
    trainingEndDate: { type: Date, required: true },

    modelParams: {
      p: { type: Number },
      d: { type: Number },
      q: { type: Number },
      m: { type: Number },
      P: { type: Number },
      D: { type: Number },
      Q: { type: Number },
    },

    errorMessage: { type: String },
    errorCode: { type: String },

    generatedBy: { type: String, required: true, enum: ['system', 'manual'], default: 'system' },
    generatedAt: { type: Date, required: true, default: () => new Date() },
    nextRegenDate: { type: Date, required: true },
  },
  {
    timestamps: true,
    collection: 'product_forecasts',
  },
)

// Compound indexes
ProductForecastSchema.index({ tenantId: 1, productId: 1, horizonDays: 1 }, { unique: true })
ProductForecastSchema.index({ tenantId: 1, status: 1 })
ProductForecastSchema.index({ tenantId: 1, nextRegenDate: 1 }) // for weekly regeneration worker
ProductForecastSchema.index({ tenantId: 1, productId: 1, generatedAt: -1 }) // history per product
ProductForecastSchema.index({
  tenantId: 1,
  status: 1,
  createdAt: -1,
})                                                                // recent valid forecasts

export const ProductForecast = mongoose.model<IProductForecast>(
  'ProductForecast',
  ProductForecastSchema,
)
