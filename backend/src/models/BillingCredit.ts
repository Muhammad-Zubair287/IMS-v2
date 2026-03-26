import mongoose, { Document, Schema } from 'mongoose'

export interface IBillingCredit extends Document {
  tenantId: string
  amount: number
  currency: string
  reason: string
  createdByPlatformUserId: string
  createdByPlatformUserEmail: string
  stripeCreditNoteId?: string
  createdAt: Date
  updatedAt: Date
}

const BillingCreditSchema = new Schema<IBillingCredit>(
  {
    tenantId: { type: String, required: true, index: true },
    amount: { type: Number, required: true, min: 1 },
    currency: { type: String, required: true, uppercase: true, default: 'USD' },
    reason: { type: String, required: true, trim: true, maxlength: 1000 },
    createdByPlatformUserId: { type: String, required: true },
    createdByPlatformUserEmail: { type: String, required: true },
    stripeCreditNoteId: { type: String },
  },
  {
    timestamps: true,
    collection: 'billing_credits',
  },
)

BillingCreditSchema.index({ tenantId: 1, createdAt: -1 })

export const BillingCredit = mongoose.model<IBillingCredit>('BillingCredit', BillingCreditSchema)
