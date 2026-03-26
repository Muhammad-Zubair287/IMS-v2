import mongoose, { Document, Schema } from 'mongoose'
import { REPORT_FORMATS, REPORT_JOB_STATUSES, REPORT_TYPE_CODES } from '@/modules/reports/report.types'

export interface IReportJob extends Document {
  tenantId: string
  requestedBy: string
  type: (typeof REPORT_TYPE_CODES)[number]
  format: (typeof REPORT_FORMATS)[number]
  status: (typeof REPORT_JOB_STATUSES)[number]
  progress: number
  filters: Record<string, unknown>
  groupBy?: string
  sortBy?: string
  sortOrder?: 'asc' | 'desc'
  includeArchived: boolean
  queuedAt: Date
  startedAt?: Date
  completedAt?: Date
  durationMs?: number
  rowCount?: number
  fileSizeBytes?: number
  fileName?: string
  mimeType?: string
  storagePath?: string
  downloadUrl?: string
  errorCode?: string
  errorMessage?: string
  createdAt: Date
  updatedAt: Date
}

const ReportJobSchema = new Schema<IReportJob>(
  {
    tenantId: { type: String, required: true, index: true },
    requestedBy: { type: String, required: true, index: true },
    type: { type: String, enum: REPORT_TYPE_CODES, required: true },
    format: { type: String, enum: REPORT_FORMATS, required: true },
    status: {
      type: String,
      enum: REPORT_JOB_STATUSES,
      required: true,
      default: 'queued',
      index: true,
    },
    progress: { type: Number, required: true, default: 0 },
    filters: { type: Schema.Types.Mixed, default: {} },
    groupBy: { type: String },
    sortBy: { type: String },
    sortOrder: { type: String, enum: ['asc', 'desc'] },
    includeArchived: { type: Boolean, default: false },
    queuedAt: { type: Date, required: true, default: Date.now },
    startedAt: { type: Date },
    completedAt: { type: Date },
    durationMs: { type: Number },
    rowCount: { type: Number },
    fileSizeBytes: { type: Number },
    fileName: { type: String },
    mimeType: { type: String },
    storagePath: { type: String },
    downloadUrl: { type: String },
    errorCode: { type: String },
    errorMessage: { type: String },
  },
  {
    timestamps: true,
    collection: 'reportJobs',
  },
)

// Multi-tenant and lifecycle indexes.
ReportJobSchema.index({ tenantId: 1, requestedBy: 1, queuedAt: -1 })
ReportJobSchema.index({ tenantId: 1, status: 1 })
ReportJobSchema.index({ tenantId: 1, type: 1, completedAt: -1 })
ReportJobSchema.index({ completedAt: 1 }, { expireAfterSeconds: 604800 })

export const ReportJob = mongoose.model<IReportJob>('ReportJob', ReportJobSchema)
