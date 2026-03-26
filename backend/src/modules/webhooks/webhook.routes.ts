import { Router } from 'express'
import { authenticate } from '@/middleware/authenticate'
import { authorize } from '@/middleware/authorize'
import { featureGuard } from '@/middleware/featureGuard'
import { validate } from '@/middleware/validate'
import { asyncHandler } from '@/utils/asyncHandler'
import { ROLES, FEATURES } from '@/constants'
import {
  apiKeyIdParamsSchema,
  createApiKeySchema,
  listApiKeysSchema,
  createWebhookSchema,
  listWebhookDeliveriesSchema,
  webhookDeliveryIdParamsSchema,
  webhookIdParamsSchema,
  updateApiKeySchema,
  updateWebhookSchema,
  listWebhooksSchema,
} from './webhook.schema'
import {
  createApiKey,
  getApiKey,
  getWebhookDelivery,
  listApiKeys,
  listWebhooks,
  listWebhookDeliveries,
  pauseWebhook,
  redeliverWebhookDelivery,
  revokeApiKey,
  resetWebhookFailures,
  resumeWebhook,
  rotateApiKey,
  rotateWebhookSecret,
  updateApiKey,
  createWebhook,
  getWebhook,
  updateWebhook,
  deleteWebhook,
  testWebhook,
} from './webhook.controller'

const router = Router()

// Auth is required for all webhook endpoints
router.use(authenticate())

// Feature gating — custom webhooks is Enterprise only
router.use(featureGuard(FEATURES.CUSTOM_WEBHOOKS))

/**
 * GET /webhooks
 * List all webhooks for tenant
 */
router.get('/', validate(listWebhooksSchema, 'query'), asyncHandler(listWebhooks))

/**
 * POST /webhooks
 * Create a new webhook (requires admin/manager)
 */
router.post(
  '/',
  authorize([ROLES.ADMIN, ROLES.MANAGER]),
  validate(createWebhookSchema),
  asyncHandler(createWebhook),
)

/**
 * GET /webhooks/:id
 * Get webhook details
 */
router.get('/:id', asyncHandler(getWebhook))

/**
 * PUT /webhooks/:id
 * Update webhook
 */
router.put(
  '/:id',
  authorize([ROLES.ADMIN, ROLES.MANAGER]),
  validate(updateWebhookSchema),
  asyncHandler(updateWebhook),
)

/**
 * DELETE /webhooks/:id
 * Delete webhook (soft delete)
 */
router.delete('/:id', authorize([ROLES.ADMIN]), asyncHandler(deleteWebhook))

/**
 * POST /webhooks/:id/test
 * Trigger a test webhook delivery
 */
router.post('/:id/test', authorize([ROLES.ADMIN, ROLES.MANAGER]), asyncHandler(testWebhook))

router.patch(
  '/:id/pause',
  authorize([ROLES.ADMIN, ROLES.MANAGER]),
  validate(webhookIdParamsSchema, 'params'),
  asyncHandler(pauseWebhook),
)

router.patch(
  '/:id/resume',
  authorize([ROLES.ADMIN, ROLES.MANAGER]),
  validate(webhookIdParamsSchema, 'params'),
  asyncHandler(resumeWebhook),
)

router.post(
  '/:id/reset-failures',
  authorize([ROLES.ADMIN, ROLES.MANAGER]),
  validate(webhookIdParamsSchema, 'params'),
  asyncHandler(resetWebhookFailures),
)

router.post(
  '/:id/rotate-secret',
  authorize([ROLES.ADMIN]),
  validate(webhookIdParamsSchema, 'params'),
  asyncHandler(rotateWebhookSecret),
)

router.get(
  '/:id/deliveries',
  authorize([ROLES.ADMIN, ROLES.MANAGER]),
  validate(webhookIdParamsSchema, 'params'),
  validate(listWebhookDeliveriesSchema, 'query'),
  asyncHandler(listWebhookDeliveries),
)

router.get(
  '/:id/deliveries/:deliveryId',
  authorize([ROLES.ADMIN, ROLES.MANAGER]),
  validate(webhookDeliveryIdParamsSchema, 'params'),
  asyncHandler(getWebhookDelivery),
)

router.post(
  '/:id/deliveries/:deliveryId/redeliver',
  authorize([ROLES.ADMIN, ROLES.MANAGER]),
  validate(webhookDeliveryIdParamsSchema, 'params'),
  asyncHandler(redeliverWebhookDelivery),
)

router.get(
  '/api-keys',
  authorize([ROLES.ADMIN]),
  validate(listApiKeysSchema, 'query'),
  asyncHandler(listApiKeys),
)

router.post(
  '/api-keys',
  authorize([ROLES.ADMIN]),
  validate(createApiKeySchema),
  asyncHandler(createApiKey),
)

router.get(
  '/api-keys/:apiKeyId',
  authorize([ROLES.ADMIN]),
  validate(apiKeyIdParamsSchema, 'params'),
  asyncHandler(getApiKey),
)

router.patch(
  '/api-keys/:apiKeyId',
  authorize([ROLES.ADMIN]),
  validate(apiKeyIdParamsSchema, 'params'),
  validate(updateApiKeySchema),
  asyncHandler(updateApiKey),
)

router.delete(
  '/api-keys/:apiKeyId',
  authorize([ROLES.ADMIN]),
  validate(apiKeyIdParamsSchema, 'params'),
  asyncHandler(revokeApiKey),
)

router.post(
  '/api-keys/:apiKeyId/rotate',
  authorize([ROLES.ADMIN]),
  validate(apiKeyIdParamsSchema, 'params'),
  asyncHandler(rotateApiKey),
)

export { router as webhookRouter }
