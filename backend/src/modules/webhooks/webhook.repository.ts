import { BaseRepository } from '@/repositories/BaseRepository'
import { Webhook, type IWebhook } from '@/models'
import type { FilterQuery } from 'mongoose'

export class WebhookRepository extends BaseRepository<IWebhook> {
  constructor() {
    super(Webhook)
  }

  /**
   * Fetch a webhook for delivery execution including secret material.
   */
  async findByIdForDelivery(tenantId: string, id: string): Promise<IWebhook | null> {
    return this.findById(tenantId, id, { secret: 1, secretHash: 1 })
  }

  /**
   * List active webhooks for tenant that handle a given event type
   */
  async findByEventType(tenantId: string, eventType: string): Promise<IWebhook[]> {
    return this.find(
      tenantId,
      {
        status: 'active',
        events: { $in: [eventType] },
        deletedAt: null,
      } as FilterQuery<IWebhook>,
    )
  }

  /**
   * List active webhooks for delivery execution including secret material.
   */
  async findByEventTypeForDelivery(tenantId: string, eventType: string): Promise<IWebhook[]> {
    return this.find(
      tenantId,
      {
        status: 'active',
        events: { $in: [eventType] },
        deletedAt: null,
      } as FilterQuery<IWebhook>,
      {},
      { secret: 1, secretHash: 1 },
    )
  }

  /**
   * Increment delivery counters
   */
  async recordDeliverySuccess(tenantId: string, webhookId: string): Promise<IWebhook | null> {
    return this.updateById(
      tenantId,
      webhookId,
      {
        $inc: {
          totalDeliveries: 1,
          successfulDeliveries: 1,
        },
        $set: {
          lastDeliveredAt: new Date(),
        },
      },
    )
  }

  /**
   * Record failed delivery — mark for retry or disable if exceeded maxRetries
   */
  async recordDeliveryFailure(
    tenantId: string,
    webhookId: string,
    errorMessage: string,
  ): Promise<IWebhook | null> {
    return this.updateById(
      tenantId,
      webhookId,
      {
        $inc: {
          totalDeliveries: 1,
          failedDeliveries: 1,
        },
        $set: {
          lastFailedAt: new Date(),
          lastErrorMessage: errorMessage,
        },
      },
    )
  }

  /**
   * Disable webhook after repeated failures
   */
  async disableAfterFailures(tenantId: string, webhookId: string): Promise<IWebhook | null> {
    return this.updateById(
      tenantId,
      webhookId,
      {
        $set: {
          status: 'error',
          lastErrorMessage: 'Webhook disabled after repeated delivery failures',
        },
      },
    )
  }
}

export const webhookRepository = new WebhookRepository()
