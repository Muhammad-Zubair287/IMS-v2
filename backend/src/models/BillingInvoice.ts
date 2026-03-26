import mongoose, { Document, Schema } from 'mongoose'

export interface IBillingInvoice extends Document {
  tenantId: string
  stripeInvoiceId: string
  stripeSubscriptionId?: string
  amountDue: number
  amountPaid: number
  amountRemaining: number
  currency: string
  status: string
  dueDate?: Date
  paidAt?: Date
  voidedAt?: Date
  invoiceUrl?: string
  hostedInvoiceUrl?: string
  createdAt: Date
  updatedAt: Date
}

const BillingInvoiceSchema = new Schema<IBillingInvoice>(
  {
    tenantId: { type: String, required: true, index: true },
    stripeInvoiceId: { type: String, required: true, unique: true },
    stripeSubscriptionId: { type: String },
    amountDue: { type: Number, required: true, default: 0 },
    amountPaid: { type: Number, required: true, default: 0 },
    amountRemaining: { type: Number, required: true, default: 0 },
    currency: { type: String, required: true, uppercase: true },
    status: { type: String, required: true },
    dueDate: { type: Date },
    paidAt: { type: Date },
    voidedAt: { type: Date },
    invoiceUrl: { type: String },
    hostedInvoiceUrl: { type: String },
  },
  {
    timestamps: true,
    collection: 'billing_invoices',
  },
)

BillingInvoiceSchema.index({ tenantId: 1, createdAt: -1 })
BillingInvoiceSchema.index({ tenantId: 1, status: 1, createdAt: -1 })

export const BillingInvoice = mongoose.model<IBillingInvoice>('BillingInvoice', BillingInvoiceSchema)
