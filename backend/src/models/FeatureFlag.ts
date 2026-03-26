import mongoose, { Document, Schema } from 'mongoose'

export interface IFeatureFlagOverride {
  tenantId: string
  enabled: boolean
  setAt: Date
  setBy: string
}

export interface IFeatureFlag extends Document {
  key: string
  description: string
  type: 'boolean' | 'percentage' | 'plan_gated' | 'beta'
  defaultEnabled: boolean
  minPlan?: 'starter' | 'growth' | 'enterprise'
  isBeta: boolean
  percentageRollout?: number
  betaEnrolments: string[]
  overrides: IFeatureFlagOverride[]
  createdAt: Date
  updatedAt: Date
}

const FeatureFlagOverrideSchema = new Schema<IFeatureFlagOverride>(
  {
    tenantId: { type: String, required: true },
    enabled: { type: Boolean, required: true },
    setAt: { type: Date, required: true },
    setBy: { type: String, required: true },
  },
  { _id: false },
)

const FeatureFlagSchema = new Schema<IFeatureFlag>(
  {
    key: { type: String, required: true, unique: true, lowercase: true, trim: true },
    description: { type: String, required: true },
    type: { type: String, enum: ['boolean', 'percentage', 'plan_gated', 'beta'], required: true, default: 'boolean' },
    defaultEnabled: { type: Boolean, default: false },
    minPlan: { type: String, enum: ['starter', 'growth', 'enterprise'] },
    isBeta: { type: Boolean, default: false },
    percentageRollout: { type: Number, min: 0, max: 100 },
    betaEnrolments: { type: [String], default: [] },
    overrides: { type: [FeatureFlagOverrideSchema], default: [] },
  },
  {
    timestamps: true,
    collection: 'feature_flags',
  },
)

FeatureFlagSchema.index({ isBeta: 1 })

export const FeatureFlag = mongoose.model<IFeatureFlag>('FeatureFlag', FeatureFlagSchema)
