import { z } from 'zod'

// --- Webhook Schemas ---

export const WebhookCreateSchema = z.object({
  name: z.string().min(1).max(255),
  description: z.string().max(1024).optional(),
  url: z.string().url().refine((url) => url.startsWith('https://') || url.startsWith('http://localhost'), {
    message: 'URL must be HTTPS (or http://localhost for dev)',
  }),
  events: z
    .array(
      z.enum([
        // Stock & Products (5)
        'product.created',
        'product.updated',
        'product.deleted',
        'product.low_stock',
        'product.out_of_stock',
        // Transactions (3)
        'transaction.created',
        'transaction.completed',
        'transaction.rejected',
        // Stock Take (2)
        'stock_take.started',
        'stock_take.completed',
        // Transfers (2)
        'transfer.initiated',
        'transfer.completed',
        // Suppliers (2)
        'supplier.created',
        'supplier.updated',
        // IoT & Sensors (5)
        'iot.reading.received',
        'iot.device.online',
        'iot.device.offline',
        'iot.alert.triggered',
        'iot.alert.resolved',
        // Forecasting (4)
        'forecast.generated',
        'forecast.updated',
        'forecast_job.completed',
        'forecast_job.failed',
        // Integrations (3)
        'integration.sync.started',
        'integration.sync.completed',
        'integration.sync.failed',
        // Billing (3)
        'subscription.created',
        'subscription.updated',
        'subscription.cancelled',
        // System (2)
        'webhook.test',
        'system.error',
      ]),
    )
    .min(1)
    .max(30),

  customHeaders: z.record(z.string()).optional(),
  maxRetries: z.number().int().min(1).max(10).default(5),
  retryBackoffMultiplier: z.number().min(1.0).max(10.0).default(2.0),
  timeoutSeconds: z.number().int().min(5).max(120).default(30),
})

export const WebhookUpdateSchema = WebhookCreateSchema.partial()

export const WebhookTestSchema = z.object({
  eventType: z.enum(['webhook.test']).default('webhook.test'),
  sampleData: z.record(z.unknown()).optional(),
})

export const WebhookStatusUpdateSchema = z.object({
  status: z.enum(['active', 'inactive', 'error', 'paused']),
})

// --- Webhook Delivery Schemas ---

export const WebhookDeliveryQuerySchema = z.object({
  webhookId: z.string(),
  status: z.enum(['pending', 'delivered', 'failed', 'retrying']).optional(),
  eventType: z.string().optional(),
  startDate: z.coerce.date().optional(),
  endDate: z.coerce.date().optional(),
  limit: z.coerce.number().int().min(1).max(500).default(50),
  skip: z.coerce.number().int().min(0).default(0),
})

export const WebhookDeliveryRetrySchema = z.object({
  deliveryId: z.string(),
})

// --- API Key Schemas ---

export const ApiKeyCreateSchema = z.object({
  name: z.string().min(1).max(255),
  description: z.string().max(1024).optional(),
  scopes: z
    .array(
      z.enum([
        'inventory:read',
        'transactions:read',
        'reports:read',
        'webhooks:read',
        'inventory:write',
        'transactions:write',
        'webhooks:write',
        'api_keys:manage',
        'admin:*',
      ]),
    )
    .min(1)
    .max(8),
  restrictedIps: z
    .array(
      z
        .string()
        .regex(/^(\d{1,3}\.){3}\d{1,3}\/\d{1,2}$/, 'Invalid CIDR notation (e.g. 192.168.0.0/16)'),
    )
    .optional(),
  rateLimitPerMinute: z.number().int().min(1).max(1000).default(60),
  rateLimitPerDay: z.number().int().min(100).max(1000000).default(10000),
  maxMonthlyRequests: z.number().int().min(1000).optional(),
  expiryDate: z.date().optional(), // defaults to 2 years from now
})

export const ApiKeyUpdateSchema = z.object({
  name: z.string().min(1).max(255).optional(),
  description: z.string().max(1024).optional(),
  scopes: z.array(z.string()).min(1).optional(),
  restrictedIps: z.array(z.string()).optional(),
  rateLimitPerMinute: z.number().int().min(1).max(1000).optional(),
  rateLimitPerDay: z.number().int().min(100).optional(),
  expiryDate: z.date().optional(),
})

export const ApiKeyRotationSchema = z.object({
  oldKeyId: z.string(),
  // New key is generated automatically
})

export const ApiKeyStatusUpdateSchema = z.object({
  status: z.enum(['active', 'inactive', 'revoked', 'expired']),
})

// --- API Key Query Schemas ---

export const ApiKeyQuerySchema = z.object({
  status: z.enum(['active', 'inactive', 'revoked', 'expired']).optional(),
  limit: z.coerce.number().int().min(1).max(500).default(50),
  skip: z.coerce.number().int().min(0).default(0),
})

// --- Batch Operations ---

export const WebhookBatchDeleteSchema = z.object({
  webhookIds: z.array(z.string()).min(1).max(100),
})

export const ApiKeyBatchRevokeSchema = z.object({
  keyIds: z.array(z.string()).min(1).max(100),
})

// --- Request Authentication (internal use) ---

export const ApiKeyAuthHeaderSchema = z.object({
  authorization: z
    .string()
    .regex(/^Bearer\s+[A-Za-z0-9\-._~+/]+=*$/, 'Invalid API key format'),
})

// Types for TypeScript
export type WebhookCreate = z.infer<typeof WebhookCreateSchema>
export type WebhookUpdate = z.infer<typeof WebhookUpdateSchema>
export type WebhookTest = z.infer<typeof WebhookTestSchema>
export type WebhookStatusUpdate = z.infer<typeof WebhookStatusUpdateSchema>
export type WebhookDeliveryQuery = z.infer<typeof WebhookDeliveryQuerySchema>
export type WebhookDeliveryRetry = z.infer<typeof WebhookDeliveryRetrySchema>
export type ApiKeyCreate = z.infer<typeof ApiKeyCreateSchema>
export type ApiKeyUpdate = z.infer<typeof ApiKeyUpdateSchema>
export type ApiKeyRotation = z.infer<typeof ApiKeyRotationSchema>
export type ApiKeyStatusUpdate = z.infer<typeof ApiKeyStatusUpdateSchema>
export type ApiKeyQuery = z.infer<typeof ApiKeyQuerySchema>
export type WebhookBatchDelete = z.infer<typeof WebhookBatchDeleteSchema>
export type ApiKeyBatchRevoke = z.infer<typeof ApiKeyBatchRevokeSchema>
export type ApiKeyAuthHeader = z.infer<typeof ApiKeyAuthHeaderSchema>
