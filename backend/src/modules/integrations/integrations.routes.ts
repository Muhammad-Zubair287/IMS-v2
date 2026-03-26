import { Router } from 'express'
import crypto from 'crypto'
import express from 'express'
import { authenticate } from '@/middleware/authenticate'
import { authorize } from '@/middleware/authorize'
import { featureGuard } from '@/middleware/featureGuard'
import { validate } from '@/middleware/validate'
import { asyncHandler } from '@/utils/asyncHandler'
import { FEATURES, ROLES } from '@/constants'
import { sendSuccess, sendError } from '@/utils/apiResponse'
import { syncQueue } from '@/queues'
import { getRedisClient } from '@/config/redis'
import { integrationRouter as legacyIntegrationRouter } from './amazon/amazon.routes'
import {
  integrationIdParamsSchema,
  integrationMappingIdParamsSchema,
  updateIntegrationSettingsSchema,
  syncLogQuerySchema,
  createProductMappingSchema,
  updateProductMappingSchema,
  autoMatchMappingsSchema,
} from './integrations.schema'
import {
  listIntegrationDetails,
  getIntegrationDetail,
  patchIntegrationSettings,
  triggerIntegrationSync,
  getIntegrationSyncLog,
  getIntegrationErrors,
  clearIntegrationErrors,
  reconnectIntegration,
  disconnectIntegration,
  listIntegrationMappings,
  createIntegrationMapping,
  updateIntegrationMapping,
  deleteIntegrationMapping,
  autoMatchIntegrationMappings,
} from './integrations.controller'
import { integrationsService } from './integrations.service'

const router = Router()

function verifyShopifySignature(rawBody: Buffer, providedHmac: string, secret: string): boolean {
  const computed = crypto
    .createHmac('sha256', secret)
    .update(rawBody)
    .digest('base64')

  try {
    return crypto.timingSafeEqual(Buffer.from(computed), Buffer.from(providedHmac))
  } catch {
    return false
  }
}

router.post(
  '/webhooks/shopify/:tenantId/:event',
  express.raw({ type: 'application/json' }),
  async (req, res) => {
    const secret = process.env.SHOPIFY_WEBHOOK_SECRET
    if (!secret) {
      sendError(res, 500, 'INTERNAL_ERROR', 'Shopify webhook secret is not configured.')
      return
    }

    const hmacHeader = req.get('X-Shopify-Hmac-SHA256')
    if (!hmacHeader || !Buffer.isBuffer(req.body) || !verifyShopifySignature(req.body, hmacHeader, secret)) {
      sendError(res, 401, 'UNAUTHORIZED', 'Invalid webhook signature.')
      return
    }

    const webhookId = req.get('X-Shopify-Webhook-Id')
    const tenantId = req.params.tenantId
    if (webhookId && tenantId) {
      try {
        const redis = getRedisClient()
        const dedupeKey = `sync:dedupe:shopify:${tenantId}:${webhookId}`
        const created = await redis.set(dedupeKey, '1', 'EX', 86400, 'NX')
        if (created !== 'OK') {
          sendSuccess(res, { received: true, duplicate: true })
          return
        }
      } catch {
        // If Redis is unavailable, continue without cache dedupe.
      }
    }

    // Acknowledge quickly and process asynchronously.
    sendSuccess(res, { received: true })

    try {
      const payload = JSON.parse(req.body.toString('utf-8')) as Record<string, unknown>
      await integrationsService.receiveShopifyWebhook(tenantId, req.params.event, payload, webhookId ?? undefined)
    } catch {
      // Do not throw after acknowledgement.
    }
  },
)

router.post(
  '/webhooks/shopify/:event',
  express.raw({ type: 'application/json' }),
  async (req, res) => {
    const secret = process.env.SHOPIFY_WEBHOOK_SECRET
    if (!secret) {
      sendError(res, 500, 'INTERNAL_ERROR', 'Shopify webhook secret is not configured.')
      return
    }

    const hmacHeader = req.get('X-Shopify-Hmac-SHA256')
    if (!hmacHeader || !Buffer.isBuffer(req.body) || !verifyShopifySignature(req.body, hmacHeader, secret)) {
      sendError(res, 401, 'UNAUTHORIZED', 'Invalid webhook signature.')
      return
    }

    // Backward-compatible route kept for clients that have not yet added tenantId.
    sendSuccess(res, { received: true })

    try {
      const payload = JSON.parse(req.body.toString('utf-8')) as Record<string, unknown>
      if (syncQueue) {
        await syncQueue.add(
          'sync:inbound:webhook',
          {
            source: 'shopify',
            event: req.params.event,
            payload,
            receivedAt: new Date().toISOString(),
          },
          {
            attempts: 5,
            backoff: { type: 'exponential', delay: 10000 },
            removeOnComplete: true,
            removeOnFail: 100,
          },
        )
      }
    } catch {
      // Do not throw after acknowledgement.
    }
  },
)

router.use(authenticate())

// Keep existing provider routes intact for backward compatibility.
router.use('/', legacyIntegrationRouter)

router.get(
  '/management',
  featureGuard(FEATURES.AMAZON_SYNC),
  authorize([ROLES.MANAGER, ROLES.ADMIN]),
  asyncHandler(listIntegrationDetails),
)

router.get(
  '/:id',
  featureGuard(FEATURES.AMAZON_SYNC),
  authorize([ROLES.MANAGER, ROLES.ADMIN]),
  validate(integrationIdParamsSchema, 'params'),
  asyncHandler(getIntegrationDetail),
)

router.patch(
  '/:id/settings',
  featureGuard(FEATURES.AMAZON_SYNC),
  authorize([ROLES.ADMIN]),
  validate(integrationIdParamsSchema, 'params'),
  validate(updateIntegrationSettingsSchema),
  asyncHandler(patchIntegrationSettings),
)

router.post(
  '/:id/sync',
  featureGuard(FEATURES.AMAZON_SYNC),
  authorize([ROLES.ADMIN]),
  validate(integrationIdParamsSchema, 'params'),
  asyncHandler(triggerIntegrationSync),
)

router.get(
  '/:id/sync-log',
  featureGuard(FEATURES.AMAZON_SYNC),
  authorize([ROLES.MANAGER, ROLES.ADMIN]),
  validate(integrationIdParamsSchema, 'params'),
  validate(syncLogQuerySchema, 'query'),
  asyncHandler(getIntegrationSyncLog),
)

router.get(
  '/:id/errors',
  featureGuard(FEATURES.AMAZON_SYNC),
  authorize([ROLES.MANAGER, ROLES.ADMIN]),
  validate(integrationIdParamsSchema, 'params'),
  asyncHandler(getIntegrationErrors),
)

router.post(
  '/:id/clear-errors',
  featureGuard(FEATURES.AMAZON_SYNC),
  authorize([ROLES.ADMIN]),
  validate(integrationIdParamsSchema, 'params'),
  asyncHandler(clearIntegrationErrors),
)

router.post(
  '/:id/reconnect',
  featureGuard(FEATURES.AMAZON_SYNC),
  authorize([ROLES.ADMIN]),
  validate(integrationIdParamsSchema, 'params'),
  asyncHandler(reconnectIntegration),
)

router.get(
  '/:id/mappings',
  featureGuard(FEATURES.AMAZON_SYNC),
  authorize([ROLES.MANAGER, ROLES.ADMIN]),
  validate(integrationIdParamsSchema, 'params'),
  asyncHandler(listIntegrationMappings),
)

router.post(
  '/:id/mappings',
  featureGuard(FEATURES.AMAZON_SYNC),
  authorize([ROLES.ADMIN]),
  validate(integrationIdParamsSchema, 'params'),
  validate(createProductMappingSchema),
  asyncHandler(createIntegrationMapping),
)

router.patch(
  '/:id/mappings/:mappingId',
  featureGuard(FEATURES.AMAZON_SYNC),
  authorize([ROLES.ADMIN]),
  validate(integrationMappingIdParamsSchema, 'params'),
  validate(updateProductMappingSchema),
  asyncHandler(updateIntegrationMapping),
)

router.delete(
  '/:id/mappings/:mappingId',
  featureGuard(FEATURES.AMAZON_SYNC),
  authorize([ROLES.ADMIN]),
  validate(integrationMappingIdParamsSchema, 'params'),
  asyncHandler(deleteIntegrationMapping),
)

router.post(
  '/:id/mappings/auto-match',
  featureGuard(FEATURES.AMAZON_SYNC),
  authorize([ROLES.ADMIN]),
  validate(integrationIdParamsSchema, 'params'),
  validate(autoMatchMappingsSchema),
  asyncHandler(autoMatchIntegrationMappings),
)

router.delete(
  '/:id',
  featureGuard(FEATURES.AMAZON_SYNC),
  authorize([ROLES.ADMIN]),
  validate(integrationIdParamsSchema, 'params'),
  asyncHandler(disconnectIntegration),
)

export { router as integrationRouter }
