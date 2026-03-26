import { BaseRepository } from './BaseRepository'
import type { IWebhook } from '../models'
import { Webhook } from '../models'

/**
 * Webhook Repository
 * Handles all database queries for webhook configurations and metadata.
 * Delivery attempts are tracked in WebhookDeliveryRepository (separate collection).
 */
export class WebhookRepository extends BaseRepository<IWebhook> {
  constructor() {
    super(Webhook)
  }

  /**
   * Find all webhooks for a tenant that are not deleted
   */
  async findByTenant(tenantId: string) {
    return this.find(tenantId, { deletedAt: { $exists: false } })
  }

  /**
   * Find active webhooks only (ACTIVE status, not deleted)
   */
  async findActiveByTenant(tenantId: string, projection?: Record<string, 0 | 1>) {
    return this.find(
      tenantId,
      { status: 'active', deletedAt: { $exists: false } },
      {},
      projection,
    )
  }

  /**
   * Check if tenant has reached max webhook limit (20 per Section 13)
   */
  async checkWebhookLimit(tenantId: string, maxWebhooks: number = 20): Promise<boolean> {
    const count = await this.count(tenantId, { deletedAt: { $exists: false } })
    return count >= maxWebhooks
  }

  /**
   * Find webhooks subscribed to a specific event type
   */
  async findByEventType(tenantId: string, eventType: string) {
    return this.find(tenantId, {
      events: eventType,
      status: 'active',
      deletedAt: { $exists: false },
    })
  }

  /**
   * Find webhooks that need retry (status = 'retrying' with nextRetryAt in past)
   */
  async findWebhooksNeedingRetry(tenantId: string, limit: number = 50) {
    return this.find(
      tenantId,
      {
        status: { $in: ['active', 'error'] },
        deletedAt: { $exists: false },
      },
      { limit, sort: { lastFailedAt: -1 } },
      { _id: 1, name: 1, url: 1, maxRetries: 1 },
    )
  }

  /**
   * Find failed webhooks (status = 'error', exceeded retry limit)
   */
  async findFailedWebhooks(tenantId: string) {
    return this.find(tenantId, {
      status: 'error',
      deletedAt: { $exists: false },
    })
  }

  /**
   * Count active webhooks for tenant (for limiting)
   */
  async countActive(tenantId: string): Promise<number> {
    return this.count(tenantId, { status: 'active', deletedAt: { $exists: false } })
  }

  /**
   * Update webhook delivery statistics
   */
  async recordDelivery(
    tenantId: string,
    webhookId: string,
    success: boolean,
    errorMessage?: string,
  ) {
    const increment: Record<string, number> = { totalDeliveries: 1 }
    const setValues: Record<string, unknown> = {}

    if (success) {
      increment.successfulDeliveries = 1
      setValues.lastDeliveredAt = new Date()
    } else {
      increment.failedDeliveries = 1
      setValues.lastFailedAt = new Date()
      if (errorMessage) {
        setValues.lastErrorMessage = errorMessage
      }
    }

    return this.updateById(tenantId, webhookId, { $inc: increment, $set: setValues })
  }

  /**
   * Soft delete a webhook
   */
  async deleteWebhook(tenantId: string, webhookId: string) {
    return this.softDelete(tenantId, webhookId)
  }

  /**
   * Search webhooks by name (text search)
   */
  async searchByName(tenantId: string, query: string) {
    return this.find(
      tenantId,
      {
        $text: { $search: query },
        deletedAt: { $exists: false },
      },
      {},
      { _id: 1, name: 1, description: 1 },
    )
  }
}

export const webhookRepository = new WebhookRepository()
