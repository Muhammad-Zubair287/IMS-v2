import { BaseRepository } from './BaseRepository'
import type { IWebhookDelivery } from '../models'
import { WebhookDelivery } from '../models'

/**
 * Webhook Delivery Repository
 * Tracks individual webhook delivery attempts (audit trail, retry history)
 */
export class WebhookDeliveryRepository extends BaseRepository<IWebhookDelivery> {
  constructor() {
    super(WebhookDelivery)
  }

  /**
   * Get recent deliveries for a webhook (audit history)
   */
  async getDeliveryHistory(
    tenantId: string,
    webhookId: string,
    limit: number = 50,
    skip: number = 0,
  ) {
    return this.find(
      tenantId,
      { webhookId },
      { limit, skip, sort: { createdAt: -1 } },
    )
  }

  /**
   * Find deliveries that failed and need retry
   */
  async findPendingRetries(tenantId: string, limit: number = 100) {
    return this.find(
      tenantId,
      {
        status: 'retrying',
        nextRetryAt: { $lte: new Date() },
      },
      { limit, sort: { nextRetryAt: 1 } },
    )
  }

  /**
   * Get delivery failure rate for webhook (last N deliveries)
   */
  async getFailureRate(tenantId: string, webhookId: string, sampleSize: number = 100) {
    const deliveries = await this.find(
      tenantId,
      { webhookId },
      { limit: sampleSize, sort: { createdAt: -1 } },
      { status: 1 },
    )

    const failed = deliveries.filter((d) => d.status === 'failed').length
    return {
      totalSampled: deliveries.length,
      failedCount: failed,
      successCount: deliveries.length - failed,
      failureRate: deliveries.length > 0 ? failed / deliveries.length : 0,
    }
  }

  /**
   * Record a delivery attempt
   */
  async recordAttempt(tenantId: string, delivery: Partial<IWebhookDelivery>) {
    return this.create({
      ...delivery,
      tenantId,
    } as Partial<IWebhookDelivery> & { tenantId: string })
  }

  /**
   * Update delivery status after attempt
   */
  async updateDeliveryStatus(
    tenantId: string,
    deliveryId: string,
    status: string,
    httpStatusCode?: number,
    responseTime?: number,
    error?: string,
  ) {
    return this.updateById(tenantId, deliveryId, {
      status,
      httpStatusCode,
      responseTime,
      error,
    })
  }

  /**
   * Get recent failures for alerting
   */
  async getRecentFailures(tenantId: string, webhookId: string, hours: number = 1) {
    const since = new Date(Date.now() - hours * 60 * 60 * 1000)

    return this.find(tenantId, {
      webhookId,
      status: 'failed',
      createdAt: { $gte: since },
    })
  }

  /**
   * Count successful vs failed for metrics
   */
  async getDeliveryStats(tenantId: string, webhookId: string, days: number = 7) {
    const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000)

    const deliveries = await this.find(
      tenantId,
      {
        webhookId,
        createdAt: { $gte: since },
      },
      {},
      { status: 1, responseTime: 1 },
    )

    const total = deliveries.length
    const delivered = deliveries.filter((d) => d.status === 'delivered').length
    const failed = deliveries.filter((d) => d.status === 'failed').length
    const avgResponseTime =
      deliveries.reduce((sum, d) => sum + (d.responseTime || 0), 0) / Math.max(total, 1)

    return {
      totalDeliveries: total,
      successCount: delivered,
      failureCount: failed,
      successRatePercent: total > 0 ? (delivered / total) * 100 : 0,
      avgResponseTimeMs: avgResponseTime,
    }
  }

  /**
   * Cleanup old deliveries (called by cron job)
   * MongoDB TTL index handles automatic deletion after 90 days
   */
  async cleanupOldDeliveries(tenantId: string, daysOld: number = 90) {
    const cutoffDate = new Date(Date.now() - daysOld * 24 * 60 * 60 * 1000)

    const result = await this.model.deleteMany({
      tenantId,
      createdAt: { $lt: cutoffDate },
    })

    return result.deletedCount
  }
}

export const webhookDeliveryRepository = new WebhookDeliveryRepository()
