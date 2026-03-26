import mongoose, { Document, Schema } from 'mongoose'
import { REPORT_FORMATS, REPORT_TYPE_CODES } from '@/modules/reports/report.types'

export interface IScheduledReport extends Document {
  tenantId: string
  requestedBy: string
  type: (typeof REPORT_TYPE_CODES)[number]
  format: (typeof REPORT_FORMATS)[number]
  filters: Record<string, unknown>
  schedule: {
    frequency: 'daily' | 'weekly' | 'monthly'
    dayOfWeek?: number
    dayOfMonth?: number
    time: string
    deliverTo: string[]
    emailSubject?: string
    emailMessage?: string
  }
  isActive: boolean
  lastRunAt?: Date
  nextRunAt?: Date
  createdAt: Date
  updatedAt: Date
}

const ScheduledReportSchema = new Schema<IScheduledReport>(
  {
    tenantId: { type: String, required: true, index: true },
    requestedBy: { type: String, required: true, index: true },
    type: { type: String, enum: REPORT_TYPE_CODES, required: true },
    format: { type: String, enum: REPORT_FORMATS, required: true },
    filters: { type: Schema.Types.Mixed, default: {} },
    schedule: {
      frequency: { type: String, enum: ['daily', 'weekly', 'monthly'], required: true },
      dayOfWeek: { type: Number },
      dayOfMonth: { type: Number },
      time: { type: String, required: true },
      deliverTo: { type: [String], default: [] },
      emailSubject: { type: String },
      emailMessage: { type: String },
    },
    isActive: { type: Boolean, default: true, index: true },
    lastRunAt: { type: Date },
    nextRunAt: { type: Date },
  },
  {
    timestamps: true,
    collection: 'scheduledReports',
  },
)

ScheduledReportSchema.index({ tenantId: 1, requestedBy: 1, createdAt: -1 })
ScheduledReportSchema.index({ tenantId: 1, isActive: 1, nextRunAt: 1 })

export const ScheduledReport = mongoose.model<IScheduledReport>('ScheduledReport', ScheduledReportSchema)
