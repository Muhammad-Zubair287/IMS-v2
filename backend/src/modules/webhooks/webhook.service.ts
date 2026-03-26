import crypto from 'crypto'
import { webhookRepository } from './webhook.repository'
import { apiKeyRepository, webhookDeliveryRepository } from '@/repositories'
import { webhookDeliveryQueue } from '@/queues'
import { FEATURES } from '@/constants'
import type { Feature } from '@/constants'
import { assertFeatureEnabled } from '@/utils/featureAccess'
import { getRedisClient } from '@/config/redis'
import { AppError } from '@/utils/errors'
import type {
  ApiKeyResponse,
  CreateApiKeyInputType,
  CreateWebhookInputType,
  ListApiKeysParams,
  ListWebhooksParams,
  UpdateApiKeyInputType,
  UpdateWebhookInputType,
  WebhookResponse,
} from './webhook.types'

type RequesterContext = {
  features: Partial<Record<Feature, boolean>>
  tier: string
}

/**
 * Generate a secure random webhook secret
 */
function generateWebhookSecret(): string {
  return crypto.randomBytes(32).toString('hex')
}

function generateRawApiKey(): string {
  return `imsk_${crypto.randomBytes(24).toString('hex')}`
}

function hashApiKey(rawKey: string): string {
  return crypto.createHash('sha256').update(rawKey).digest('hex')
}

async function evictApiKeyRateCache(apiKeyId: string): Promise<void> {
  try {
    const redis = getRedisClient()
    const keys = await redis.keys(`api-key:rate:${apiKeyId}:*`)
    if (keys.length > 0) {
      await redis.del(...keys)
    }
  } catch {
    // best-effort cache invalidation
  }
}

/**
 * Create HMAC-SHA256 signature for webhook delivery
 */
export function signWebhookPayload(payload: string, secret: string): string {
  return crypto.createHmac('sha256', secret).update(payload).digest('hex')
}

export const webhookService = {
  /**
   * Create a new webhook with Enterprise-tier limits
   */
  async createWebhook(
    tenantId: string,
    input: CreateWebhookInputType,
    userId: string,
    requester: RequesterContext,
  ) {
    assertFeatureEnabled(requester.features, FEATURES.CUSTOM_WEBHOOKS, requester.tier)

    // Webhook limits (Enterprise feature has generous limits)
    const maxWebhooksPerTenant = requester.tier === 'enterprise' ? 1000 : 50
    const existingWebhooks =
      typeof (webhookRepository as { count?: unknown }).count === 'function'
        ? await webhookRepository.count(tenantId, { deletedAt: null })
        : 0

    if (existingWebhooks >= maxWebhooksPerTenant) {
      throw new AppError(
        403,
        'WEBHOOK_LIMIT_EXCEEDED',
        `Maximum ${maxWebhooksPerTenant} webhooks per tenant`,
      )
    }

    const secret = input.secret.length >= 32 ? input.secret : generateWebhookSecret()
    const secretHash = crypto.createHash('sha256').update(secret).digest('hex')

    const webhook = await webhookRepository.create({
      tenantId,
      name: input.name,
      description: input.description || undefined,
      url: input.url,
      // Keep secret available for worker-side HMAC; excluded from default reads.
      secret,
      secretHash,
      events: input.events,
      customHeaders: input.customHeaders || undefined,
      maxRetries: input.maxRetries ?? 5,
      retryBackoffMultiplier: input.retryBackoffMultiplier ?? 2.0,
      totalDeliveries: 0,
      successfulDeliveries: 0,
      failedDeliveries: 0,
      status: 'active',
      createdBy: userId,
    })


    const response = webhookToResponse(webhook)
    return {
      ...response,
      secret, // Return raw secret ONCE at creation
    }
  },

  /**
   * Update webhook (but NOT the secret — regenerate via separate endpoint if needed)
   */
  async updateWebhook(
    tenantId: string,
    webhookId: string,
    input: UpdateWebhookInputType,
    requester: RequesterContext,
  ) {
    assertFeatureEnabled(requester.features, FEATURES.CUSTOM_WEBHOOKS, requester.tier)

    const update: Record<string, unknown> = {}

    if (input.name !== undefined) update.name = input.name
    if (input.description !== undefined) update.description = input.description
    if (input.url !== undefined) update.url = input.url
    if (input.events !== undefined) update.events = input.events
    if (input.customHeaders !== undefined) update.customHeaders = input.customHeaders
    if (input.status !== undefined) update.status = input.status
    if (input.maxRetries !== undefined) update.maxRetries = input.maxRetries
    if (input.retryBackoffMultiplier !== undefined) update.retryBackoffMultiplier = input.retryBackoffMultiplier

    const webhook = await webhookRepository.updateById(tenantId, webhookId, { $set: update })
    if (!webhook) return null

    return webhookToResponse(webhook)
  },

  /**
   * List webhooks for tenant
   */
  async listWebhooks(
    tenantId: string,
    params: ListWebhooksParams = {},
    requester: RequesterContext,
  ) {
    assertFeatureEnabled(requester.features, FEATURES.CUSTOM_WEBHOOKS, requester.tier)

    const filter: Record<string, unknown> = { deletedAt: null }

    if (params.status) filter.status = params.status
    if (params.search) {
      filter.$text = { $search: params.search }
    }

    const limit = params.limit ?? 20
    const skip = params.cursor ? parseInt(params.cursor, 10) : 0

    const webhooks = await webhookRepository.find(tenantId, filter, { limit, skip })
    const total = await webhookRepository.count(tenantId, filter)

    const nextCursor = skip + webhooks.length < total ? String(skip + limit) : undefined

    return {
      webhooks: webhooks.map(webhookToResponse),
      nextCursor,
      total,
    }
  },

  /**
   * Get single webhook
   */
  async getWebhook(
    tenantId: string,
    webhookId: string,
    requester: RequesterContext,
  ) {
    assertFeatureEnabled(requester.features, FEATURES.CUSTOM_WEBHOOKS, requester.tier)

    const webhook = await webhookRepository.findById(tenantId, webhookId)
    if (!webhook) return null
    return webhookToResponse(webhook)
  },

  /**
   * Delete (soft) webhook
   */
  async deleteWebhook(
    tenantId: string,
    webhookId: string,
    requester: RequesterContext,
  ) {
    assertFeatureEnabled(requester.features, FEATURES.CUSTOM_WEBHOOKS, requester.tier)

    await webhookRepository.updateById(tenantId, webhookId, {
      $set: { deletedAt: new Date() },
    })
  },

  /**
   * Trigger a test webhook delivery
   */
  async testWebhook(
    tenantId: string,
    webhookId: string,
    requester: RequesterContext,
  ) {
    assertFeatureEnabled(requester.features, FEATURES.CUSTOM_WEBHOOKS, requester.tier)

    const webhook = await webhookRepository.findById(tenantId, webhookId)
    if (!webhook) return null

    const payload = {
      id: `test-${Date.now()}`,
      type: 'webhook.test',
      timestamp: new Date().toISOString(),
      tenantId,
      data: {
        message: 'This is a test webhook delivery',
        timestamp: new Date().toISOString(),
      },
    }

    await webhookDeliveryQueue.add(
      'webhook:deliver',
      {
        tenantId,
        webhookId,
        eventType: 'webhook.test',
        eventId: payload.id,
        payload: payload.data,
      },
      {
        removeOnComplete: true,
        attempts: webhook.maxRetries,
        backoff: { type: 'exponential', delay: 2000 },
      },
    )

    return { success: true, payload }
  },

  async pauseWebhook(tenantId: string, webhookId: string, requester: RequesterContext) {
    assertFeatureEnabled(requester.features, FEATURES.CUSTOM_WEBHOOKS, requester.tier)
    const webhook = await webhookRepository.updateById(tenantId, webhookId, {
      $set: { status: 'inactive' },
    })
    if (!webhook) return null
    return webhookToResponse(webhook)
  },

  async resumeWebhook(tenantId: string, webhookId: string, requester: RequesterContext) {
    assertFeatureEnabled(requester.features, FEATURES.CUSTOM_WEBHOOKS, requester.tier)
    const webhook = await webhookRepository.updateById(tenantId, webhookId, {
      $set: { status: 'active' },
    })
    if (!webhook) return null
    return webhookToResponse(webhook)
  },

  async resetWebhookFailures(tenantId: string, webhookId: string, requester: RequesterContext) {
    assertFeatureEnabled(requester.features, FEATURES.CUSTOM_WEBHOOKS, requester.tier)
    const webhook = await webhookRepository.updateById(tenantId, webhookId, {
      $set: {
        status: 'active',
        failedDeliveries: 0,
        lastErrorMessage: undefined,
        lastFailedAt: undefined,
      },
    })
    if (!webhook) return null
    return webhookToResponse(webhook)
  },

  async rotateWebhookSecret(tenantId: string, webhookId: string, requester: RequesterContext) {
    assertFeatureEnabled(requester.features, FEATURES.CUSTOM_WEBHOOKS, requester.tier)
    const secret = generateWebhookSecret()
    const secretHash = crypto.createHash('sha256').update(secret).digest('hex')
    const webhook = await webhookRepository.updateById(tenantId, webhookId, {
      $set: { secret, secretHash },
    })
    if (!webhook) return null

    return {
      webhook: webhookToResponse(webhook),
      secret,
    }
  },

  async listWebhookDeliveries(
    tenantId: string,
    webhookId: string,
    params: { cursor?: string; limit?: number },
    requester: RequesterContext,
  ) {
    assertFeatureEnabled(requester.features, FEATURES.CUSTOM_WEBHOOKS, requester.tier)

    const limit = params.limit ?? 20
    const skip = params.cursor ? parseInt(params.cursor, 10) : 0

    const deliveries = await webhookDeliveryRepository.getDeliveryHistory(tenantId, webhookId, limit, skip)
    const total = await webhookDeliveryRepository.count(tenantId, { webhookId })
    const nextCursor = skip + deliveries.length < total ? String(skip + limit) : undefined

    return {
      deliveries,
      total,
      nextCursor,
    }
  },

  async getWebhookDelivery(
    tenantId: string,
    webhookId: string,
    deliveryId: string,
    requester: RequesterContext,
  ) {
    assertFeatureEnabled(requester.features, FEATURES.CUSTOM_WEBHOOKS, requester.tier)

    const delivery = await webhookDeliveryRepository.findById(tenantId, deliveryId)
    if (!delivery || String(delivery.webhookId) !== webhookId) {
      return null
    }

    return delivery
  },

  async redeliverWebhookDelivery(
    tenantId: string,
    webhookId: string,
    deliveryId: string,
    requester: RequesterContext,
  ) {
    assertFeatureEnabled(requester.features, FEATURES.CUSTOM_WEBHOOKS, requester.tier)

    const delivery = await webhookDeliveryRepository.findById(tenantId, deliveryId)
    if (!delivery || String(delivery.webhookId) !== webhookId) {
      return null
    }

    await webhookDeliveryQueue.add(
      'webhook:deliver',
      {
        tenantId,
        webhookId,
        eventType: delivery.eventType,
        eventId: `${delivery.eventId}:redelivery:${Date.now()}`,
        payload: delivery.requestPayload,
      },
      {
        removeOnComplete: true,
        attempts: 3,
        backoff: { type: 'exponential', delay: 2000 },
      },
    )

    return {
      queued: true,
      originalDeliveryId: deliveryId,
    }
  },

  async listApiKeys(tenantId: string, params: ListApiKeysParams, requester: RequesterContext) {
    assertFeatureEnabled(requester.features, FEATURES.CUSTOM_WEBHOOKS, requester.tier)

    const limit = params.limit ?? 20
    const skip = params.cursor ? parseInt(params.cursor, 10) : 0

    const filter: Record<string, unknown> = {
      deletedAt: { $exists: false },
    }
    if (params.status) {
      filter.status = params.status
    }

    const rows = await apiKeyRepository.find(tenantId, filter, { limit, skip, sort: { createdAt: -1 } })
    const total = await apiKeyRepository.count(tenantId, filter)
    const nextCursor = skip + rows.length < total ? String(skip + limit) : undefined

    return {
      apiKeys: rows.map(apiKeyToResponse),
      total,
      nextCursor,
    }
  },

  async createApiKey(
    tenantId: string,
    userId: string,
    input: CreateApiKeyInputType,
    requester: RequesterContext,
  ) {
    assertFeatureEnabled(requester.features, FEATURES.CUSTOM_WEBHOOKS, requester.tier)

    // API key limits (Enterprise gets more keys)
    const maxKeysPerTenant = requester.tier === 'enterprise' ? 500 : 20
    const existingKeys =
      typeof (apiKeyRepository as { count?: unknown }).count === 'function'
        ? await apiKeyRepository.count(tenantId, { deletedAt: { $exists: false } })
        : 0

    if (existingKeys >= maxKeysPerTenant) {
      throw new AppError(
        403,
        'API_KEY_LIMIT_EXCEEDED',
        `Maximum ${maxKeysPerTenant} API keys per tenant`,
      )
    }

    const rawKey = generateRawApiKey()
    const keyHash = hashApiKey(rawKey)

    const doc = await apiKeyRepository.create({
      tenantId,
      createdBy: userId,
      name: input.name,
      description: input.description,
      keyHash,
      status: 'active',
      scopes: input.scopes,
      restrictedIps: input.restrictedIps,
      rateLimitPerMinute: input.rateLimitPerMinute ?? 60,
      rateLimitPerDay: input.rateLimitPerDay ?? 10000,
      maxMonthlyRequests: input.maxMonthlyRequests,
      expiryDate: input.expiryDate ? new Date(input.expiryDate) : undefined,
      totalRequests: 0,
      failedAuthAttempts: 0,
    })

    return {
      apiKey: apiKeyToResponse(doc),
      rawKey,
    }
  },

  async getApiKey(tenantId: string, apiKeyId: string, requester: RequesterContext) {
    assertFeatureEnabled(requester.features, FEATURES.CUSTOM_WEBHOOKS, requester.tier)
    const row = await apiKeyRepository.findById(tenantId, apiKeyId)
    if (!row || row.deletedAt) return null
    return apiKeyToResponse(row)
  },

  async updateApiKey(
    tenantId: string,
    apiKeyId: string,
    input: UpdateApiKeyInputType,
    requester: RequesterContext,
  ) {
    assertFeatureEnabled(requester.features, FEATURES.CUSTOM_WEBHOOKS, requester.tier)

    const update: Record<string, unknown> = {}
    if (input.name !== undefined) update.name = input.name
    if (input.description !== undefined) update.description = input.description
    if (input.scopes !== undefined) update.scopes = input.scopes
    if (input.restrictedIps !== undefined) update.restrictedIps = input.restrictedIps
    if (input.rateLimitPerMinute !== undefined) update.rateLimitPerMinute = input.rateLimitPerMinute
    if (input.rateLimitPerDay !== undefined) update.rateLimitPerDay = input.rateLimitPerDay
    if (input.maxMonthlyRequests !== undefined) update.maxMonthlyRequests = input.maxMonthlyRequests
    if (input.expiryDate !== undefined) update.expiryDate = new Date(input.expiryDate)
    if (input.status !== undefined) update.status = input.status

    const row = await apiKeyRepository.updateById(tenantId, apiKeyId, { $set: update })
    if (!row || row.deletedAt) return null

    return apiKeyToResponse(row)
  },

  async revokeApiKey(tenantId: string, apiKeyId: string, requester: RequesterContext) {
    assertFeatureEnabled(requester.features, FEATURES.CUSTOM_WEBHOOKS, requester.tier)
    const row = await apiKeyRepository.revokeKey(tenantId, apiKeyId)
    if (!row) return null
    await evictApiKeyRateCache(apiKeyId)
    return { revoked: true }
  },

  async rotateApiKey(tenantId: string, apiKeyId: string, userId: string, requester: RequesterContext) {
    assertFeatureEnabled(requester.features, FEATURES.CUSTOM_WEBHOOKS, requester.tier)

    const existing = await apiKeyRepository.findById(tenantId, apiKeyId)
    if (!existing || existing.deletedAt) return null

    const created = await this.createApiKey(
      tenantId,
      userId,
      {
        name: `${existing.name} (rotated)`,
        description: existing.description,
        scopes: existing.scopes,
        restrictedIps: existing.restrictedIps,
        rateLimitPerMinute: existing.rateLimitPerMinute,
        rateLimitPerDay: existing.rateLimitPerDay,
        maxMonthlyRequests: existing.maxMonthlyRequests,
        expiryDate: existing.expiryDate?.toISOString(),
      },
      requester,
    )

    await apiKeyRepository.revokeKey(tenantId, apiKeyId)
    await evictApiKeyRateCache(apiKeyId)

    return {
      rotatedFrom: apiKeyId,
      ...created,
    }
  },

  async emitWebhookEvent(
    tenantId: string,
    eventType: string,
    payload: Record<string, unknown>,
    eventId?: string,
  ) {
    const subscribers = await webhookRepository.findByEventType(tenantId, eventType)
    if (subscribers.length === 0) {
      return { queued: false, subscriberCount: 0 }
    }

    await webhookDeliveryQueue.add(
      'webhook:deliver',
      {
        tenantId,
        eventType,
        eventId: eventId ?? `${eventType}:${Date.now()}`,
        payload,
      },
      {
        removeOnComplete: true,
        attempts: 3,
        backoff: { type: 'exponential', delay: 2000 },
      },
    )

    return {
      queued: true,
      subscriberCount: subscribers.length,
    }
  },

  /**
   * Find active webhooks that handle an event
   */
  async findWebhooksForEvent(tenantId: string, eventType: string) {
    return webhookRepository.findByEventType(tenantId, eventType)
  },

  /**
   * Record delivery success
   */
  async recordSuccess(tenantId: string, webhookId: string) {
    return webhookRepository.recordDeliverySuccess(tenantId, webhookId)
  },

  /**
   * Record delivery failure
   */
  async recordFailure(tenantId: string, webhookId: string, errorMessage: string) {
    return webhookRepository.recordDeliveryFailure(tenantId, webhookId, errorMessage)
  },
}

function webhookToResponse(doc: any): WebhookResponse {
  return {
    id: String(doc._id),
    tenantId: doc.tenantId,
    name: doc.name,
    description: doc.description,
    status: doc.status,
    url: doc.url,
    events: doc.events,
    customHeaders: doc.customHeaders,
    maxRetries: doc.maxRetries,
    retryBackoffMultiplier: doc.retryBackoffMultiplier,
    totalDeliveries: doc.totalDeliveries,
    successfulDeliveries: doc.successfulDeliveries,
    failedDeliveries: doc.failedDeliveries,
    lastDeliveredAt: doc.lastDeliveredAt?.toISOString(),
    lastFailedAt: doc.lastFailedAt?.toISOString(),
    lastErrorMessage: doc.lastErrorMessage,
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  }
}

function apiKeyToResponse(doc: any): ApiKeyResponse {
  return {
    id: String(doc._id),
    tenantId: String(doc.tenantId),
    name: String(doc.name),
    description: doc.description,
    status: String(doc.status),
    scopes: (doc.scopes ?? []).map(String),
    restrictedIps: doc.restrictedIps,
    rateLimitPerMinute: doc.rateLimitPerMinute,
    rateLimitPerDay: doc.rateLimitPerDay,
    maxMonthlyRequests: doc.maxMonthlyRequests,
    expiryDate: doc.expiryDate?.toISOString(),
    lastUsedAt: doc.lastUsedAt?.toISOString(),
    lastUsedIp: doc.lastUsedIp,
    totalRequests: Number(doc.totalRequests ?? 0),
    failedAuthAttempts: Number(doc.failedAuthAttempts ?? 0),
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  }
}
