import mongoose, { Document, Schema } from 'mongoose'

export interface IBillingCoupon extends Document {
  code: string
  discountType: 'percent' | 'amount'
  amountOff?: number
  percentOff?: number
  duration: 'once' | 'repeating' | 'forever'
  durationInMonths?: number
  maxRedemptions?: number
  redeemBy?: Date
  isActive: boolean
  stripeCouponId?: string
  createdAt: Date
  updatedAt: Date
}

const BillingCouponSchema = new Schema<IBillingCoupon>(
  {
    code: { type: String, required: true, uppercase: true, unique: true },
    discountType: { type: String, enum: ['percent', 'amount'], required: true },
    amountOff: { type: Number },
    percentOff: { type: Number },
    duration: { type: String, enum: ['once', 'repeating', 'forever'], required: true },
    durationInMonths: { type: Number },
    maxRedemptions: { type: Number },
    redeemBy: { type: Date },
    isActive: { type: Boolean, default: true },
    stripeCouponId: { type: String },
  },
  {
    timestamps: true,
    collection: 'billing_coupons',
  },
)

BillingCouponSchema.index({ isActive: 1, createdAt: -1 })

export const BillingCoupon = mongoose.model<IBillingCoupon>('BillingCoupon', BillingCouponSchema)
