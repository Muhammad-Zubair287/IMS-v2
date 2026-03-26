import mongoose, { Document, Schema } from 'mongoose'

export interface IAnnouncement extends Document {
  title: string
  body: string
  type: 'banner' | 'modal' | 'email' | 'both'
  severity: 'info' | 'warning' | 'critical'
  target: {
    type: 'all' | 'plan' | 'country' | 'custom_list' | 'trial' | 'past_due'
    plans?: string[]
    countries?: string[]
    tenantIds?: string[]
  }
  cta?: {
    label?: string
    url?: string
  }
  showFrom?: Date
  showUntil?: Date
  status: 'draft' | 'scheduled' | 'active' | 'expired' | 'cancelled'
  stats: {
    impressions: number
    dismissals: number
    ctaClicks: number
    emailOpens: number
  }
  createdBy: string
  sentAt?: Date
  createdAt: Date
  updatedAt: Date
}

const AnnouncementSchema = new Schema<IAnnouncement>(
  {
    title: { type: String, required: true, trim: true },
    body: { type: String, required: true },
    type: { type: String, enum: ['banner', 'modal', 'email', 'both'], required: true, default: 'banner' },
    severity: { type: String, enum: ['info', 'warning', 'critical'], required: true, default: 'info' },
    target: {
      type: {
        type: String,
        enum: ['all', 'plan', 'country', 'custom_list', 'trial', 'past_due'],
        required: true,
      },
      plans: [String],
      countries: [String],
      tenantIds: [String],
    },
    cta: {
      label: String,
      url: String,
    },
    showFrom: Date,
    showUntil: Date,
    status: {
      type: String,
      enum: ['draft', 'scheduled', 'active', 'expired', 'cancelled'],
      default: 'draft',
      required: true,
    },
    stats: {
      impressions: { type: Number, default: 0 },
      dismissals: { type: Number, default: 0 },
      ctaClicks: { type: Number, default: 0 },
      emailOpens: { type: Number, default: 0 },
    },
    createdBy: { type: String, required: true },
    sentAt: Date,
  },
  {
    timestamps: true,
    collection: 'announcements',
  },
)

AnnouncementSchema.index({ status: 1, showFrom: -1 })
AnnouncementSchema.index({ createdAt: -1 })

export const Announcement = mongoose.model<IAnnouncement>('Announcement', AnnouncementSchema)
