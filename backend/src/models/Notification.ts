import mongoose, { Document, Schema } from 'mongoose'

export const NOTIFICATION_TYPES = {
  // Stock alerts
  LOW_STOCK: 'LOW_STOCK',
  OUT_OF_STOCK: 'OUT_OF_STOCK',
  STOCK_TAKE_DUE: 'STOCK_TAKE_DUE',
  REORDER_POINT_REACHED: 'REORDER_POINT_REACHED',

  // Transaction workflow
  PENDING_APPROVAL: 'PENDING_APPROVAL',
  TRANSACTION_APPROVED: 'TRANSACTION_APPROVED',
  TRANSACTION_REJECTED: 'TRANSACTION_REJECTED',
  TRANSFER_COMPLETE: 'TRANSFER_COMPLETE',

  // System / operations
  IMPORT_COMPLETE: 'IMPORT_COMPLETE',
  IMPORT_FAILED: 'IMPORT_FAILED',
  EXPORT_READY: 'EXPORT_READY',
  REPORT_READY: 'REPORT_READY',

  // Integrations
  INTEGRATION_ERROR: 'INTEGRATION_ERROR',
  SYNC_COMPLETE: 'SYNC_COMPLETE',

  // Billing / account
  TRIAL_EXPIRING: 'TRIAL_EXPIRING',
  SUBSCRIPTION_RENEWED: 'SUBSCRIPTION_RENEWED',
  PAYMENT_FAILED: 'PAYMENT_FAILED',
  LIMIT_APPROACHING: 'LIMIT_APPROACHING',

  // Platform
  SYSTEM_ALERT: 'SYSTEM_ALERT',
  ANNOUNCEMENT: 'ANNOUNCEMENT',
} as const

export const NOTIFICATION_SEVERITIES = {
  INFO: 'info',
  WARNING: 'warning',
  CRITICAL: 'critical',
} as const

export interface INotification extends Document {
  tenantId: string

  // Recipient — null means broadcast to all admins/managers
  userId?: string

  type: string
  severity: string

  title: string
  message: string

  // Optional deep-link target
  entityType?: string   // e.g. "product", "transaction", "warehouse"
  entityId?: string

  // Action button (optional)
  actionLabel?: string
  actionUrl?: string    // relative URL e.g. "/products/abc123"

  // Read state
  isRead: boolean
  readAt?: Date

  // Dismiss state
  isDismissed: boolean
  dismissedAt?: Date

  // Metadata for rendering extra detail in the notification UI
  metadata?: Record<string, unknown>

  // TTL — remove old notifications
  expiresAt?: Date

  createdAt: Date
  // No updatedAt — only isRead/readAt changes matter
}

const NotificationSchema = new Schema<INotification>(
  {
    tenantId: { type: String, required: true },

    userId: { type: String },

    type: {
      type: String,
      enum: Object.values(NOTIFICATION_TYPES),
      required: true,
    },
    severity: {
      type: String,
      enum: Object.values(NOTIFICATION_SEVERITIES),
      required: true,
      default: NOTIFICATION_SEVERITIES.INFO,
    },

    title: { type: String, required: true },
    message: { type: String, required: true },

    entityType: { type: String },
    entityId: { type: String },

    actionLabel: { type: String },
    actionUrl: { type: String },

    isRead: { type: Boolean, required: true, default: false },
    readAt: { type: Date },

    isDismissed: { type: Boolean, required: true, default: false },
    dismissedAt: { type: Date },

    metadata: { type: Schema.Types.Mixed },

    expiresAt: { type: Date },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },  // immutable
    collection: 'notifications',
  },
)

// Compound indexes
NotificationSchema.index({ tenantId: 1, userId: 1, isRead: 1, createdAt: -1 })
NotificationSchema.index({ tenantId: 1, userId: 1, createdAt: -1 })
NotificationSchema.index({ tenantId: 1, userId: 1, isDismissed: 1, createdAt: -1 })
NotificationSchema.index({ tenantId: 1, type: 1 })
NotificationSchema.index({ tenantId: 1, severity: 1, isRead: 1 })

// TTL index — auto-delete expired notifications
NotificationSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0, sparse: true })

export const Notification = mongoose.model<INotification>('Notification', NotificationSchema)
