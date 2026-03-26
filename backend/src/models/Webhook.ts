import mongoose, { Document, Schema } from 'mongoose'

// Enterprise feature

export const WEBHOOK_STATUSES = {
  ACTIVE: 'active',           // deliveries enabled
  INACTIVE: 'inactive',       // user-disabled
  ERROR: 'error',             // disabled after repeated delivery failures
  PAUSED: 'paused',           // temporarily paused for troubleshooting
} as const

export const WEBHOOK_EVENTS = {
  // Stock & Products (5 events)
  PRODUCT_CREATED: 'product.created',
  PRODUCT_UPDATED: 'product.updated',
  PRODUCT_DELETED: 'product.deleted',
  PRODUCT_LOW_STOCK: 'product.low_stock',
  PRODUCT_OUT_OF_STOCK: 'product.out_of_stock',

  // Transactions (3 events)
  TRANSACTION_CREATED: 'transaction.created',
  TRANSACTION_COMPLETED: 'transaction.completed',
  TRANSACTION_REJECTED: 'transaction.rejected',

  // Stock Take (2 events)
  STOCK_TAKE_STARTED: 'stock_take.started',
  STOCK_TAKE_COMPLETED: 'stock_take.completed',

  // Transfers (2 events)
  TRANSFER_INITIATED: 'transfer.initiated',
  TRANSFER_COMPLETED: 'transfer.completed',

  // Suppliers (2 events)
  SUPPLIER_CREATED: 'supplier.created',
  SUPPLIER_UPDATED: 'supplier.updated',

  // Purchase Orders (2 events)
  PURCHASE_ORDER_CREATED: 'purchase_order.created',
  PURCHASE_ORDER_UPDATED: 'purchase_order.updated',
  PURCHASE_ORDER_SENT: 'purchase_order.sent',
  PURCHASE_ORDER_RECEIVED: 'purchase_order.received',

  // Warehouses (2 events)
  WAREHOUSE_CREATED: 'warehouse.created',
  WAREHOUSE_UPDATED: 'warehouse.updated',

  // Users (3 events)
  USER_CREATED: 'user.created',
  USER_UPDATED: 'user.updated',
  USER_INVITED: 'user.invited',
  USER_ACTIVATED: 'user.activated',
  USER_DEACTIVATED: 'user.deactivated',

  // IoT & Sensors (5 events) — Enterprise only
  IOT_READING_RECEIVED: 'iot.reading.received',          // new sensor reading
  IOT_DEVICE_ONLINE: 'iot.device.online',                // device reconnected
  IOT_DEVICE_OFFLINE: 'iot.device.offline',              // device disconnected
  IOT_ALERT_TRIGGERED: 'iot.alert.triggered',            // threshold breach/sustained_breach
  IOT_ALERT_RESOLVED: 'iot.alert.resolved',              // alert cleared

  // Forecasting (4 events) — Enterprise only
  FORECAST_GENERATED: 'forecast.generated',              // new forecast computed
  FORECAST_UPDATED: 'forecast.updated',                  // forecast recalculated
  FORECAST_JOB_COMPLETED: 'forecast_job.completed',      // batch job success
  FORECAST_JOB_FAILED: 'forecast_job.failed',            // batch job error

  // Integrations (3 events) — Enterprise only
  INTEGRATION_SYNC_STARTED: 'integration.sync.started',
  INTEGRATION_SYNC_COMPLETED: 'integration.sync.completed',
  INTEGRATION_SYNC_FAILED: 'integration.sync.failed',
  INTEGRATION_CONNECTED: 'integration.connected',
  INTEGRATION_DISCONNECTED: 'integration.disconnected',

  // Billing (3 events) — Enterprise only
  SUBSCRIPTION_CREATED: 'subscription.created',
  SUBSCRIPTION_UPDATED: 'subscription.updated',
  SUBSCRIPTION_CANCELLED: 'subscription.cancelled',
  BILLING_PAYMENT_FAILED: 'billing.payment_failed',

  // System & Control (2 events)
  WEBHOOK_TEST: 'webhook.test',                          // test delivery from UI
  SYSTEM_ERROR: 'system.error',                          // critical platform errors
} as const

export interface IWebhook extends Document {
  tenantId: string

  name: string          // user-friendly name
  description?: string
  status: string

  // Delivery target
  url: string           // HTTPS only in production
  secret?: string       // Raw HMAC signing key (stored with select:false)
  secretHash: string    // SHA256(secret) stored in DB for verification (required)

  // Event subscriptions
  events: string[]      // array of event types

  // Custom headers (optional)
  customHeaders?: Record<string, string>

  // Retry policy
  maxRetries: number           // default 5
  retryBackoffMultiplier: number // default 2.0
  timeoutSeconds: number       // request timeout (default 30)

  // Delivery stats
  totalDeliveries: number
  successfulDeliveries: number
  failedDeliveries: number
  lastDeliveredAt?: Date
  lastFailedAt?: Date
  lastErrorMessage?: string

  // Schema metadata
  version: string              // API version selector (e.g. '1.0', for future compat)

  // Soft delete
  deletedAt?: Date

  createdBy: string
  createdAt: Date
  updatedAt: Date
}

const WebhookSchema = new Schema<IWebhook>(
  {
    tenantId: { type: String, required: true },

    name: { type: String, required: true, trim: true },
    description: { type: String, trim: true },
    status: {
      type: String,
      enum: Object.values(WEBHOOK_STATUSES),
      required: true,
      default: WEBHOOK_STATUSES.ACTIVE,
    },

    url: {
      type: String,
      required: true,
      match: /^https:\/\/|^http:\/\/localhost/,  // HTTPS in production or localhost for dev
      lowercase: true,
      trim: true,
    },
    secret: {
      type: String,
      // Stored for worker-side HMAC signing; excluded from default reads.
      select: false,
    },
    secretHash: {
      type: String,
      required: true,
      // SHA256 of secret, stored in DB for verification.
    },

    events: {
      type: [String],
      required: true,
      enum: Object.values(WEBHOOK_EVENTS),
      validate: {
        validator: (v: string[]) => v.length > 0,
        message: 'At least one event must be subscribed',
      },
    },

    customHeaders: { type: Schema.Types.Mixed },

    maxRetries: { type: Number, required: true, default: 5, min: 1, max: 10 },
    retryBackoffMultiplier: { type: Number, required: true, default: 2.0, min: 1.0, max: 10.0 },
    timeoutSeconds: { type: Number, required: true, default: 30, min: 5, max: 120 },

    totalDeliveries: { type: Number, required: true, default: 0, min: 0 },
    successfulDeliveries: { type: Number, required: true, default: 0, min: 0 },
    failedDeliveries: { type: Number, required: true, default: 0, min: 0 },
    lastDeliveredAt: { type: Date },
    lastFailedAt: { type: Date },
    lastErrorMessage: { type: String },

    version: { type: String, required: true, default: '1.0' },

    deletedAt: { type: Date },
    createdBy: { type: String, required: true },
  },
  {
    timestamps: true,
    collection: 'webhooks',
  },
)

// Compound indexes
WebhookSchema.index({ tenantId: 1, status: 1 })
WebhookSchema.index({ tenantId: 1, deletedAt: 1 })
WebhookSchema.index({ tenantId: 1, name: 'text' })

export const Webhook = mongoose.model<IWebhook>('Webhook', WebhookSchema)
