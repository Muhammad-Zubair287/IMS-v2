import mongoose, { Document, Schema } from 'mongoose'
import { REPORT_FORMATS } from '@/modules/reports/report.types'

export interface ICustomReportConfig extends Document {
  tenantId: string
  requestedBy: string
  name: string
  querySpec: {
    collection: string
    fields: string[]
    filters?: Record<string, unknown>
    groupBy?: string
    sortBy?: string
    sortOrder?: 'asc' | 'desc'
  }
  format: (typeof REPORT_FORMATS)[number]
  createdAt: Date
  updatedAt: Date
}

const CustomReportConfigSchema = new Schema<ICustomReportConfig>(
  {
    tenantId: { type: String, required: true, index: true },
    requestedBy: { type: String, required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 120 },
    querySpec: {
      collection: { type: String, required: true },
      fields: { type: [String], required: true },
      filters: { type: Schema.Types.Mixed },
      groupBy: { type: String },
      sortBy: { type: String },
      sortOrder: { type: String, enum: ['asc', 'desc'] },
    },
    format: { type: String, enum: REPORT_FORMATS, required: true, default: 'csv' },
  },
  {
    timestamps: true,
    collection: 'customReportConfigs',
  },
)

CustomReportConfigSchema.index({ tenantId: 1, requestedBy: 1, createdAt: -1 })
CustomReportConfigSchema.index({ tenantId: 1, name: 1 })

export const CustomReportConfig = mongoose.model<ICustomReportConfig>('CustomReportConfig', CustomReportConfigSchema)
