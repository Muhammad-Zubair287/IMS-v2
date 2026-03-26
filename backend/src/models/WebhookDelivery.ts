import mongoose, { Document, Schema } from 'mongoose'

// Enterprise feature — audit trail for webhook delivery attempts
// One document per delivery attempt (allows retries to create multiple entries)

export const WEBHOOK_DELIVERY_STATUSES = {
  PENDING: 'pending',           // queued, not yet attempted
  DELIVERED: 'delivered',       // successful delivery (2xx response)
  FAILED: 'failed',             // failed, retries exhausted or non-retryable
  RETRYING: 'retrying',         // in retry backoff, will attempt again
} as const

export interface IWebhookDelivery extends Document {
  tenantId: string
  webhookId: string             // ref to Webhook._id

  eventType: string             // e.g. 'product.created'
  eventId: string               // unique identifier of event that triggered delivery
  eventTimestamp: Date          // when the event occurred (not delivery time)

  // Delivery metadata
  status: string
  httpStatusCode?: number       // response status (e.g. 200, 500, timeout)
  responseTime: number          // milliseconds

  // Request/Response bodies
  requestPayload: Record<string, unknown>  // JSON body sent
  responseBody?: string                    // response received (truncated to 5KB)

  // Retry tracking
  attemptNumber: number         // 1st attempt, 2nd attempt, etc.
  maxAttempts: number           // copy of webhook.maxRetries at delivery time
  nextRetryAt?: Date            // when retry will be attempted

  // Error details
  error?: string                // error message (DNS, timeout, 5xx, etc)
  errorCode?: string            // tech error code (ECONNREFUSED, TIMEOUT, HTTP_500, etc)

  // HMAC signature details
  signatureAlgorithm: string    // 'sha256' (matches Section 13)
  signature: string             // X-IMS-Signature header value

  createdAt: Date
  updatedAt: Date
}

const WebhookDeliverySchema = new Schema<IWebhookDelivery>(
  {
    tenantId: { type: String, required: true },
    webhookId: { type: String, required: true },

    eventType: { type: String, required: true },
    eventId: { type: String, required: true },
    eventTimestamp: { type: Date, required: true },

    status: {
      type: String,
      enum: Object.values(WEBHOOK_DELIVERY_STATUSES),
      required: true,
      default: WEBHOOK_DELIVERY_STATUSES.PENDING,
    },
    httpStatusCode: { type: Number },
    responseTime: { type: Number, required: true, default: 0, min: 0 }, // ms

    requestPayload: { type: Schema.Types.Mixed, required: true },
    responseBody: { type: String, maxlength: 5120 }, // 5KB max

    attemptNumber: { type: Number, required: true, min: 1 },
    maxAttempts: { type: Number, required: true, min: 1 },
    nextRetryAt: { type: Date },

    error: { type: String },
    errorCode: { type: String },

    signatureAlgorithm: { type: String, required: true, default: 'sha256' },
    signature: { type: String, required: true },
  },
  {
    timestamps: true,
    collection: 'webhook_deliveries',
  },
)

// Compound indexes for efficient queries
WebhookDeliverySchema.index({ tenantId: 1, webhookId: 1 })
WebhookDeliverySchema.index({ tenantId: 1, status: 1, nextRetryAt: 1 }) // for retry worker
WebhookDeliverySchema.index({ tenantId: 1, eventId: 1 })                  // find by event
WebhookDeliverySchema.index({ tenantId: 1, createdAt: -1 })               // recent deliveries (soft delete)
WebhookDeliverySchema.index(
  { tenantId: 1, webhookId: 1, createdAt: -1 },
  { name: 'webhook_deliveries_tenant_webhook_created' },
)

// Drop old deliveries after 90 days (configurable, default TTL)
WebhookDeliverySchema.index({ createdAt: 1 }, { expireAfterSeconds: 7776000 }) // 90 days

export const WebhookDelivery = mongoose.model<IWebhookDelivery>(
  'WebhookDelivery',
  WebhookDeliverySchema,
)
