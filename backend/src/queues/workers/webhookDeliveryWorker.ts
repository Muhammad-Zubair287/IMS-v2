import type Bull from 'bull'
import crypto from 'crypto'
import { webhookRepository as moduleWebhookRepository } from '@/modules/webhooks/webhook.repository'
import { webhookDeliveryRepository } from '@/repositories'
import { Notification, NOTIFICATION_SEVERITIES, NOTIFICATION_TYPES } from '@/models'

interface WebhookDeliverJobData {
  tenantId: string
  webhookId?: string
  eventType: string
  eventId: string
  payload: Record<string, unknown>
  retryAttempt?: number
}

const RETRY_DELAYS_MS = [30_000, 120_000, 600_000, 3_600_000, 21_600_000] as const

export function initWebhookDeliveryWorker(queue: Bull.Queue): void {
  queue.process('webhook:deliver', 5, async (job: Bull.Job<WebhookDeliverJobData>) => {
    await deliverWebhook(job, queue)
  })

  queue.on('failed', (job, error) => {
    console.error(`[WebhookWorker] Job ${job?.id} failed:`, error.message)
  })
}

async function deliverWebhook(job: Bull.Job<WebhookDeliverJobData>, queue: Bull.Queue): Promise<void> {
  const { tenantId, webhookId, eventType, eventId, payload } = job.data

  const webhooks = webhookId
    ? [await moduleWebhookRepository.findByIdForDelivery(tenantId, webhookId)].filter(Boolean)
    : await moduleWebhookRepository.findByEventTypeForDelivery(tenantId, eventType)

  for (const webhook of webhooks) {
    if (!webhook || webhook.status !== 'active') continue

    const retryAttempt = job.data.retryAttempt ?? 0
    const maxRetryTiers = Math.min(webhook.maxRetries ?? 5, RETRY_DELAYS_MS.length)
    const attemptNumber = retryAttempt + 1

    const envelope = {
      id: eventId,
      type: eventType,
      timestamp: new Date().toISOString(),
      tenantId,
      data: payload,
    }

    const body = JSON.stringify(envelope)
    
    const secret = typeof webhook.secret === 'string' ? webhook.secret : ''
    if (!secret) {
      console.error(`[WebhookWorker] Missing signing secret for webhook ${String(webhook._id)}. Skipping delivery.`)
      await webhookDeliveryRepository.recordAttempt(tenantId, {
        webhookId: String(webhook._id),
        eventType,
        eventId,
        eventTimestamp: new Date(),
        status: 'failed',
        requestPayload: envelope,
        attemptNumber,
        maxAttempts: maxRetryTiers,
        error: 'Missing webhook signing secret',
        errorCode: 'MISSING_WEBHOOK_SECRET',
        signatureAlgorithm: 'sha256',
        signature: '',
      })
      continue
    }

    const signature = signWebhookPayload(body, secret)
    
    const deliveryId = `${eventId}:${String(webhook._id)}:${attemptNumber}`

    const startedAt = Date.now()

    try {
      const response = await fetch(webhook.url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'User-Agent': 'IMS-V2-Webhook-Delivery/1.0',
          'X-IMS-Delivery-Id': deliveryId,
          'X-IMS-Event': eventType,
          'X-IMS-Event-Id': eventId,
          'X-IMS-Signature': signature,
          'X-IMS-Signature-Algorithm': 'sha256',
          ...(webhook.customHeaders ?? {}),
        },
        body,
      })

      const responseBody = await response.text()
      const responseTime = Date.now() - startedAt

      await webhookDeliveryRepository.recordAttempt(tenantId, {
        webhookId: String(webhook._id),
        eventType,
        eventId,
        eventTimestamp: new Date(),
        status: response.ok ? 'delivered' : retryAttempt < maxRetryTiers ? 'retrying' : 'failed',
        httpStatusCode: response.status,
        responseTime,
        requestPayload: envelope,
        responseBody: responseBody.slice(0, 5120),
        attemptNumber,
        maxAttempts: maxRetryTiers,
        nextRetryAt:
          !response.ok && retryAttempt < maxRetryTiers
            ? new Date(Date.now() + RETRY_DELAYS_MS[retryAttempt])
            : undefined,
        error: response.ok ? undefined : `HTTP_${response.status}`,
        errorCode: response.ok ? undefined : `HTTP_${response.status}`,
        signatureAlgorithm: 'sha256',
        signature,
      })

      if (response.ok) {
        await moduleWebhookRepository.recordDeliverySuccess(tenantId, String(webhook._id))
        continue
      }

      await handleDeliveryFailure({
        tenantId,
        webhookId: String(webhook._id),
        eventType,
        eventId,
        payload,
        errorMessage: `HTTP ${response.status}`,
        retryAttempt,
        maxRetryTiers,
        queue,
      })
    } catch (error) {
      const responseTime = Date.now() - startedAt

      await webhookDeliveryRepository.recordAttempt(tenantId, {
        webhookId: String(webhook._id),
        eventType,
        eventId,
        eventTimestamp: new Date(),
        status: retryAttempt < maxRetryTiers ? 'retrying' : 'failed',
        responseTime,
        requestPayload: envelope,
        attemptNumber,
        maxAttempts: maxRetryTiers,
        nextRetryAt:
          retryAttempt < maxRetryTiers
            ? new Date(Date.now() + RETRY_DELAYS_MS[retryAttempt])
            : undefined,
        error: error instanceof Error ? error.message : 'Delivery failed',
        errorCode: 'DELIVERY_FAILED',
        signatureAlgorithm: 'sha256',
        signature,
      })

      await handleDeliveryFailure({
        tenantId,
        webhookId: String(webhook._id),
        eventType,
        eventId,
        payload,
        errorMessage: error instanceof Error ? error.message : 'Delivery failed',
        retryAttempt,
        maxRetryTiers,
        queue,
      })
    }
  }
}

async function handleDeliveryFailure(input: {
  tenantId: string
  webhookId: string
  eventType: string
  eventId: string
  payload: Record<string, unknown>
  errorMessage: string
  retryAttempt: number
  maxRetryTiers: number
  queue: Bull.Queue
}): Promise<void> {
  const { tenantId, webhookId, eventType, eventId, payload, errorMessage, retryAttempt, maxRetryTiers, queue } = input

  await moduleWebhookRepository.recordDeliveryFailure(tenantId, webhookId, errorMessage)

  if (retryAttempt < maxRetryTiers) {
    await queue.add(
      'webhook:deliver',
      {
        tenantId,
        webhookId,
        eventType,
        eventId,
        payload,
        retryAttempt: retryAttempt + 1,
      },
      {
        removeOnComplete: true,
        delay: RETRY_DELAYS_MS[retryAttempt],
      },
    )
    return
  }

  await moduleWebhookRepository.disableAfterFailures(tenantId, webhookId)

  const history = await webhookDeliveryRepository.getDeliveryHistory(tenantId, webhookId, 5, 0)
  const consecutiveFailures = history.every((row) => row.status === 'failed' || row.status === 'retrying')

  if (history.length >= 5 && consecutiveFailures) {
    await Notification.create({
      tenantId,
      userId: null,
      type: NOTIFICATION_TYPES.SYSTEM_ALERT,
      severity: NOTIFICATION_SEVERITIES.CRITICAL,
      title: 'Webhook disabled after repeated failures',
      message: `Webhook ${webhookId} failed 5 consecutive delivery attempts and is now disabled.`,
      entityType: 'webhook',
      entityId: webhookId,
      isRead: false,
      isDismissed: false,
      metadata: {
        eventType,
        eventId,
      },
    })
  }
}

function signWebhookPayload(payload: string, secret: string): string {
  return crypto.createHmac('sha256', secret).update(payload).digest('hex')
}
