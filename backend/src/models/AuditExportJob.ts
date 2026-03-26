import mongoose, { Document, Schema } from 'mongoose'

export const AUDIT_EXPORT_FORMATS = ['csv', 'json'] as const
export type AuditExportFormat = (typeof AUDIT_EXPORT_FORMATS)[number]

export const AUDIT_EXPORT_JOB_STATUSES = ['queued', 'processing', 'completed', 'failed'] as const
export type AuditExportJobStatus = (typeof AUDIT_EXPORT_JOB_STATUSES)[number]

export interface IAuditExportJob extends Document {
  tenantId: string
  requestedBy: string
  format: AuditExportFormat
  status: AuditExportJobStatus
  filters: Record<string, unknown>
  queuedAt: Date
  startedAt?: Date
  completedAt?: Date
  rowCount?: number
  fileName?: string
  mimeType?: string
  storagePath?: string
  downloadUrl?: string
  errorMessage?: string
  createdAt: Date
  updatedAt: Date
}

const AuditExportJobSchema = new Schema<IAuditExportJob>(
  {
    tenantId: { type: String, required: true, index: true },
    requestedBy: { type: String, required: true, index: true },
    format: {
      type: String,
      enum: AUDIT_EXPORT_FORMATS,
      required: true,
      default: 'csv',
    },
    status: {
      type: String,
      enum: AUDIT_EXPORT_JOB_STATUSES,
      required: true,
      default: 'queued',
      index: true,
    },
    filters: { type: Schema.Types.Mixed, default: {} },
    queuedAt: { type: Date, required: true, default: Date.now },
    startedAt: { type: Date },
    completedAt: { type: Date },
    rowCount: { type: Number },
    fileName: { type: String },
    mimeType: { type: String },
    storagePath: { type: String },
    downloadUrl: { type: String },
    errorMessage: { type: String },
  },
  {
    timestamps: true,
    collection: 'auditExportJobs',
  },
)

AuditExportJobSchema.index({ tenantId: 1, requestedBy: 1, queuedAt: -1 })
AuditExportJobSchema.index({ tenantId: 1, status: 1, queuedAt: -1 })
AuditExportJobSchema.index({ completedAt: 1 }, { expireAfterSeconds: 604800 })

export const AuditExportJob = mongoose.model<IAuditExportJob>('AuditExportJob', AuditExportJobSchema)
