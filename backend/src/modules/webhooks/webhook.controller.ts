import type { Request, Response } from 'express'
import { sendSuccess } from '@/utils/apiResponse'
import { NotFoundError } from '@/utils/errors'
import { webhookService } from './webhook.service'
import type { ListWebhooksParams } from './webhook.types'

/**
 * List webhooks — GET /webhooks
 */
export async function listWebhooks(req: Request, res: Response) {
  const params = req.query as ListWebhooksParams
  const result = await webhookService.listWebhooks(req.user!.tenantId, params, {
    features: req.user!.features,
    tier: req.user!.tier,
  })
  sendSuccess(res, result.webhooks, 200, {
    cursor: result.nextCursor,
    total: result.total,
  })
}

/**
 * Create webhook — POST /webhooks
 */
export async function createWebhook(req: Request, res: Response) {
  const input = req.body
  const webhook = await webhookService.createWebhook(
    req.user!.tenantId,
    input,
    req.user!.sub,
    {
      features: req.user!.features,
      tier: req.user!.tier,
    },
  )
  sendSuccess(res, webhook, 201)
}

/**
 * Get single webhook — GET /webhooks/:id
 */
export async function getWebhook(req: Request, res: Response) {
  const webhook = await webhookService.getWebhook(req.user!.tenantId, req.params.id, {
    features: req.user!.features,
    tier: req.user!.tier,
  })
  if (!webhook) throw new NotFoundError('Webhook')
  sendSuccess(res, webhook)
}

/**
 * Update webhook — PUT /webhooks/:id
 */
export async function updateWebhook(req: Request, res: Response) {
  const input = req.body
  const webhook = await webhookService.updateWebhook(
    req.user!.tenantId,
    req.params.id,
    input,
    {
      features: req.user!.features,
      tier: req.user!.tier,
    },
  )
  if (!webhook) throw new NotFoundError('Webhook')
  sendSuccess(res, webhook)
}

/**
 * Delete webhook — DELETE /webhooks/:id
 */
export async function deleteWebhook(req: Request, res: Response) {
  const existing = await webhookService.getWebhook(req.user!.tenantId, req.params.id, {
    features: req.user!.features,
    tier: req.user!.tier,
  })
  if (!existing) throw new NotFoundError('Webhook')
  await webhookService.deleteWebhook(req.user!.tenantId, req.params.id, {
    features: req.user!.features,
    tier: req.user!.tier,
  })
  sendSuccess(res, { success: true }, 200)
}

/**
 * Test webhook — POST /webhooks/:id/test
 */
export async function testWebhook(req: Request, res: Response) {
  const result = await webhookService.testWebhook(req.user!.tenantId, req.params.id, {
    features: req.user!.features,
    tier: req.user!.tier,
  })
  if (!result) throw new NotFoundError('Webhook')
  sendSuccess(res, result)
}

export async function pauseWebhook(req: Request, res: Response) {
  const webhook = await webhookService.pauseWebhook(req.user!.tenantId, req.params.id, {
    features: req.user!.features,
    tier: req.user!.tier,
  })
  if (!webhook) throw new NotFoundError('Webhook')
  sendSuccess(res, webhook)
}

export async function resumeWebhook(req: Request, res: Response) {
  const webhook = await webhookService.resumeWebhook(req.user!.tenantId, req.params.id, {
    features: req.user!.features,
    tier: req.user!.tier,
  })
  if (!webhook) throw new NotFoundError('Webhook')
  sendSuccess(res, webhook)
}

export async function resetWebhookFailures(req: Request, res: Response) {
  const webhook = await webhookService.resetWebhookFailures(req.user!.tenantId, req.params.id, {
    features: req.user!.features,
    tier: req.user!.tier,
  })
  if (!webhook) throw new NotFoundError('Webhook')
  sendSuccess(res, webhook)
}

export async function rotateWebhookSecret(req: Request, res: Response) {
  const result = await webhookService.rotateWebhookSecret(req.user!.tenantId, req.params.id, {
    features: req.user!.features,
    tier: req.user!.tier,
  })
  if (!result) throw new NotFoundError('Webhook')
  sendSuccess(res, result)
}

export async function listWebhookDeliveries(req: Request, res: Response) {
  const result = await webhookService.listWebhookDeliveries(
    req.user!.tenantId,
    req.params.id,
    req.query as { cursor?: string; limit?: number },
    {
      features: req.user!.features,
      tier: req.user!.tier,
    },
  )

  sendSuccess(res, result.deliveries, 200, {
    cursor: result.nextCursor,
    total: result.total,
  })
}

export async function getWebhookDelivery(req: Request, res: Response) {
  const delivery = await webhookService.getWebhookDelivery(
    req.user!.tenantId,
    req.params.id,
    req.params.deliveryId,
    {
      features: req.user!.features,
      tier: req.user!.tier,
    },
  )
  if (!delivery) throw new NotFoundError('Webhook delivery')
  sendSuccess(res, delivery)
}

export async function redeliverWebhookDelivery(req: Request, res: Response) {
  const result = await webhookService.redeliverWebhookDelivery(
    req.user!.tenantId,
    req.params.id,
    req.params.deliveryId,
    {
      features: req.user!.features,
      tier: req.user!.tier,
    },
  )
  if (!result) throw new NotFoundError('Webhook delivery')
  sendSuccess(res, result)
}

export async function listApiKeys(req: Request, res: Response) {
  const result = await webhookService.listApiKeys(req.user!.tenantId, req.query as never, {
    features: req.user!.features,
    tier: req.user!.tier,
  })

  sendSuccess(res, result.apiKeys, 200, {
    cursor: result.nextCursor,
    total: result.total,
  })
}

export async function createApiKey(req: Request, res: Response) {
  const result = await webhookService.createApiKey(req.user!.tenantId, req.user!.sub, req.body, {
    features: req.user!.features,
    tier: req.user!.tier,
  })
  sendSuccess(res, result, 201)
}

export async function getApiKey(req: Request, res: Response) {
  const result = await webhookService.getApiKey(req.user!.tenantId, req.params.apiKeyId, {
    features: req.user!.features,
    tier: req.user!.tier,
  })
  if (!result) throw new NotFoundError('API key')
  sendSuccess(res, result)
}

export async function updateApiKey(req: Request, res: Response) {
  const result = await webhookService.updateApiKey(req.user!.tenantId, req.params.apiKeyId, req.body, {
    features: req.user!.features,
    tier: req.user!.tier,
  })
  if (!result) throw new NotFoundError('API key')
  sendSuccess(res, result)
}

export async function revokeApiKey(req: Request, res: Response) {
  const result = await webhookService.revokeApiKey(req.user!.tenantId, req.params.apiKeyId, {
    features: req.user!.features,
    tier: req.user!.tier,
  })
  if (!result) throw new NotFoundError('API key')
  sendSuccess(res, result)
}

export async function rotateApiKey(req: Request, res: Response) {
  const result = await webhookService.rotateApiKey(
    req.user!.tenantId,
    req.params.apiKeyId,
    req.user!.sub,
    {
      features: req.user!.features,
      tier: req.user!.tier,
    },
  )
  if (!result) throw new NotFoundError('API key')
  sendSuccess(res, result)
}
