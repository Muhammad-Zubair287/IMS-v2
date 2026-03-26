import { z } from 'zod'
import { WEBHOOK_EVENTS } from '@/models/Webhook'
import { API_KEY_SCOPES } from '@/models/ApiKey'

export const createWebhookSchema = z.object({
  name: z.string().min(1, 'Name is required').max(200),
  description: z.string().max(1000).optional().or(z.literal('')),
  url: z.string().url('Invalid URL format').refine(
    (url) => url.startsWith('https://') || url.startsWith('http://localhost'),
    'URL must be HTTPS or localhost (http://localhost for dev)',
  ),
  secret: z.string().min(32, 'Secret must be at least 32 characters').max(256),
  events: z
    .array(z.enum(Object.values(WEBHOOK_EVENTS) as [string, ...string[]]))
    .min(1, 'At least one event must be selected'),
  customHeaders: z.record(z.string()).optional(),
  maxRetries: z.coerce.number().int().min(1).max(10).optional().or(z.literal('')),
  retryBackoffMultiplier: z.coerce.number().min(1).max(10).optional().or(z.literal('')),
})

export const updateWebhookSchema = z.object({
  name: z.string().min(1).max(200).optional(),
  description: z.string().max(1000).optional().or(z.literal('')),
  url: z
    .string()
    .url()
    .refine(
      (url) => url.startsWith('https://') || url.startsWith('http://localhost'),
      'URL must be HTTPS or localhost',
    )
    .optional(),
  secret: z.string().min(32).max(256).optional(),
  events: z
    .array(z.enum(Object.values(WEBHOOK_EVENTS) as [string, ...string[]]))
    .min(1)
    .optional(),
  customHeaders: z.record(z.string()).optional(),
  status: z.enum(['active', 'inactive']).optional(),
  maxRetries: z.coerce.number().int().min(1).max(10).optional(),
  retryBackoffMultiplier: z.coerce.number().min(1).max(10).optional(),
})

export const listWebhooksSchema = z.object({
  cursor: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  status: z.enum(['active', 'inactive', 'failed']).optional(),
  search: z.string().max(100).optional(),
})

export const webhookIdParamsSchema = z.object({
  id: z.string().min(1),
})

export const webhookDeliveryIdParamsSchema = z.object({
  id: z.string().min(1),
  deliveryId: z.string().min(1),
})

export const listWebhookDeliveriesSchema = z.object({
  cursor: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(20),
})

export const createApiKeySchema = z.object({
  name: z.string().min(1).max(255),
  description: z.string().max(1024).optional(),
  scopes: z.array(z.enum(Object.values(API_KEY_SCOPES) as [string, ...string[]])).min(1).max(8),
  restrictedIps: z.array(z.string()).optional(),
  rateLimitPerMinute: z.coerce.number().int().min(1).max(1000).optional(),
  rateLimitPerDay: z.coerce.number().int().min(100).max(1000000).optional(),
  maxMonthlyRequests: z.coerce.number().int().min(1000).optional(),
  expiryDate: z.string().datetime().optional(),
})

export const updateApiKeySchema = z.object({
  name: z.string().min(1).max(255).optional(),
  description: z.string().max(1024).optional(),
  scopes: z.array(z.enum(Object.values(API_KEY_SCOPES) as [string, ...string[]])).min(1).optional(),
  restrictedIps: z.array(z.string()).optional(),
  rateLimitPerMinute: z.coerce.number().int().min(1).max(1000).optional(),
  rateLimitPerDay: z.coerce.number().int().min(100).max(1000000).optional(),
  maxMonthlyRequests: z.coerce.number().int().min(1000).optional(),
  expiryDate: z.string().datetime().optional(),
  status: z.enum(['active', 'inactive']).optional(),
})

export const listApiKeysSchema = z.object({
  cursor: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  status: z.enum(['active', 'inactive', 'revoked', 'expired']).optional(),
})

export const apiKeyIdParamsSchema = z.object({
  apiKeyId: z.string().min(1),
})

export type CreateWebhookInput = z.infer<typeof createWebhookSchema>
export type UpdateWebhookInput = z.infer<typeof updateWebhookSchema>
export type ListWebhooksInput = z.infer<typeof listWebhooksSchema>

export interface CreateWebhookInputType {
  name: string
  description?: string
  url: string
  secret: string
  events: string[]
  customHeaders?: Record<string, string>
  maxRetries?: number
  retryBackoffMultiplier?: number
}

export interface UpdateWebhookInputType {
  name?: string
  description?: string
  url?: string
  secret?: string
  events?: string[]
  customHeaders?: Record<string, string>
  status?: 'active' | 'inactive'
  maxRetries?: number
  retryBackoffMultiplier?: number
}

export interface ListWebhooksInputType {
  cursor?: string
  limit?: number
  status?: 'active' | 'inactive' | 'failed'
  search?: string
}
