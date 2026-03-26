import Bull from 'bull'
import { integrationRepository, syncLogRepository } from '@/modules/integrations/integrations.repository'
import { productMappingRepository } from '@/modules/integrations/integrations.repository'
import { getRedisClient } from '@/config/redis'
import { AnalyticsSnapshot, Product, Tenant, Transaction } from '@/models'
import { TRANSACTION_STATUSES, TRANSACTION_TYPES } from '@/constants'

const NIGHTLY_ANALYTICS_SNAPSHOT_JOB = 'analytics:snapshot:nightly'
const SCHEDULED_FULL_SYNC_JOB = 'sync:scheduled:full'

type SyncJobData = {
  tenantId: string
  integrationId: string
  syncLogId: string
  source: string
  event: string
  payload?: Record<string, unknown>
}

type InboundOrderLine = {
  externalLineId: string
  externalProductId?: string
  externalVariantId?: string
  externalSku?: string
  quantity: number
}

function toRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' ? (value as Record<string, unknown>) : {}
}

function toStringValue(value: unknown): string | undefined {
  if (typeof value === 'string' && value.trim().length > 0) {
    return value.trim()
  }
  if (typeof value === 'number' && Number.isFinite(value)) {
    return String(value)
  }
  return undefined
}

function toPositiveInt(value: unknown): number {
  const parsed = typeof value === 'number' ? value : Number(value)
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return 0
  }
  return Math.floor(parsed)
}

function extractOrderLines(payload: Record<string, unknown>): InboundOrderLine[] {
  const rawOrderId =
    toStringValue(payload.orderId) ??
    toStringValue(payload.order_id) ??
    toStringValue(payload.id)

  if (!rawOrderId) {
    return []
  }

  const rawLines = Array.isArray(payload.line_items)
    ? payload.line_items
    : Array.isArray(payload.items)
      ? payload.items
      : []

  return rawLines
    .map((entry) => toRecord(entry))
    .map((line, index) => {
      const externalLineId =
        toStringValue(line.id) ??
        toStringValue(line.line_item_id) ??
        `${rawOrderId}:${index + 1}`

      return {
        externalLineId,
        externalProductId: toStringValue(line.product_id) ?? toStringValue(line.externalProductId),
        externalVariantId: toStringValue(line.variant_id) ?? toStringValue(line.externalVariantId),
        externalSku: toStringValue(line.sku) ?? toStringValue(line.externalSku),
        quantity: toPositiveInt(line.quantity),
      }
    })
    .filter((line) => line.quantity > 0)
}

function resolveShopifyWarehouseId(
  settings: Record<string, unknown>,
  payload: Record<string, unknown>,
): string | undefined {
  const locationId = toStringValue(payload.location_id) ?? toStringValue(payload.fulfillment_location_id)
  const mappings = Array.isArray(settings.locationMappings)
    ? settings.locationMappings.map((entry) => toRecord(entry))
    : []

  if (locationId) {
    const match = mappings.find((entry) => toStringValue(entry.shopifyLocationId) === locationId)
    const mappedWarehouseId = match ? toStringValue(match.warehouseId) : undefined
    if (mappedWarehouseId) {
      return mappedWarehouseId
    }
  }

  return toStringValue(settings.defaultWarehouseId)
}

async function publishKpiInvalidation(tenantId: string): Promise<void> {
  try {
    const redis = getRedisClient()
    const keyPattern = `kpi:${tenantId}:*`
    let cursor = '0'
    do {
      const [nextCursor, keys] = await redis.scan(cursor, 'MATCH', keyPattern, 'COUNT', 100)
      cursor = nextCursor
      if (keys.length > 0) {
        await redis.del(...keys)
      }
    } while (cursor !== '0')

    await redis.publish(
      'analytics:kpi:invalidate',
      JSON.stringify({ tenantId, at: new Date().toISOString() }),
    )
  } catch {
    // Cache invalidation failures should not fail job execution.
  }
}

async function findMappedProduct(
  tenantId: string,
  integrationId: string,
  line: InboundOrderLine,
): Promise<{ imsProductId: string } | null> {
  if (line.externalVariantId) {
    const byVariant = await productMappingRepository.findByExternalVariant(
      tenantId,
      integrationId,
      line.externalVariantId,
    )
    if (byVariant) {
      return { imsProductId: byVariant.imsProductId }
    }
  }

  if (line.externalProductId) {
    const byProduct = await productMappingRepository.findByExternalProduct(
      tenantId,
      integrationId,
      line.externalProductId,
    )
    if (byProduct) {
      return { imsProductId: byProduct.imsProductId }
    }
  }

  if (line.externalSku) {
    const bySku = await productMappingRepository.findByExternalSku(tenantId, integrationId, line.externalSku)
    if (bySku) {
      return { imsProductId: bySku.imsProductId }
    }
  }

  return null
}

async function applyInboundStockOut(
  tenantId: string,
  integrationId: string,
  source: string,
  orderId: string,
  warehouseId: string,
  line: InboundOrderLine,
): Promise<void> {
  const existing = await Transaction.findOne(
    {
      tenantId,
      type: TRANSACTION_TYPES.STOCK_OUT,
      'metadata.integrationId': integrationId,
      'metadata.externalOrderId': orderId,
      'metadata.externalOrderLineId': line.externalLineId,
    },
    { _id: 1 },
  ).lean()

  if (existing) {
    return
  }

  const mapped = await findMappedProduct(tenantId, integrationId, line)
  if (!mapped) {
    return
  }

  const product = await Product.findOne(
    {
      tenantId,
      _id: mapped.imsProductId,
      deletedAt: null,
    },
    { _id: 1, sku: 1, name: 1, costPrice: 1 },
  ).lean() as { _id: unknown; sku: string; name: string; costPrice?: number } | null

  if (!product) {
    return
  }

  const updateResult = await Product.updateOne(
    {
      tenantId,
      _id: product._id,
      'warehouseStock.warehouseId': warehouseId,
      'warehouseStock.quantity': { $gte: line.quantity },
    },
    {
      $inc: {
        'warehouseStock.$.quantity': -line.quantity,
      },
    },
  )

  if (updateResult.modifiedCount === 0) {
    throw new Error('Insufficient stock or missing warehouse mapping for inbound order stock-out.')
  }

  const unitCost = typeof product.costPrice === 'number' && Number.isFinite(product.costPrice)
    ? Math.max(0, Math.floor(product.costPrice))
    : 0

  await Transaction.create({
    tenantId,
    type: TRANSACTION_TYPES.STOCK_OUT,
    status: TRANSACTION_STATUSES.COMPLETED,
    productId: String(product._id),
    sku: product.sku,
    productName: product.name,
    warehouseId,
    quantity: line.quantity,
    unitCost,
    totalCost: line.quantity * unitCost,
    reference: `${source.toUpperCase()}-${orderId}`,
    performedBy: 'system',
    metadata: {
      source,
      integrationId,
      externalOrderId: orderId,
      externalOrderLineId: line.externalLineId,
      externalProductId: line.externalProductId,
      externalVariantId: line.externalVariantId,
      externalSku: line.externalSku,
    },
  })
}

async function processInboundOrderEvent(
  tenantId: string,
  integrationId: string,
  source: string,
  integrationSettings: Record<string, unknown>,
  payload?: Record<string, unknown>,
): Promise<void> {
  if (!payload) {
    return
  }

  const body = toRecord(payload)
  const orderId =
    toStringValue(body.orderId) ??
    toStringValue(body.order_id) ??
    toStringValue(body.id)

  if (!orderId) {
    return
  }

  const warehouseId = source === 'shopify'
    ? resolveShopifyWarehouseId(integrationSettings, body)
    : toStringValue(body.warehouseId) ?? toStringValue(integrationSettings.defaultWarehouseId)

  if (!warehouseId) {
    throw new Error('Warehouse mapping is required for inbound order processing.')
  }

  const lines = extractOrderLines(body)
  for (const line of lines) {
    await applyInboundStockOut(tenantId, integrationId, source, orderId, warehouseId, line)
  }

  await publishKpiInvalidation(tenantId)
}

export function initSyncWorker(queue: Bull.Queue): void {
  queue.process('sync:inbound:webhook', async (job) => {
    await processSyncJob(job)
  })

  queue.process('sync:manual', async (job) => {
    await processSyncJob(job)
  })

  queue.process(NIGHTLY_ANALYTICS_SNAPSHOT_JOB, async () => {
    await runNightlyAnalyticsSnapshot()
  })

  queue.process(SCHEDULED_FULL_SYNC_JOB, async () => {
    await runScheduledFullSync(queue)
  })

  queue.on('failed', async (job, error) => {
    const data = job?.data as SyncJobData | undefined
    if (!job || !data?.tenantId || !data.integrationId || !data.syncLogId) {
      return
    }

    const isRateLimitFailure =
      error.message.toLowerCase().includes('rate limit') ||
      error.message.includes('429')
    const maxAttempts = typeof job.opts.attempts === 'number' ? job.opts.attempts : 1
    const exhausted = (job.attemptsMade ?? 0) >= maxAttempts
    if (!isRateLimitFailure || !exhausted) {
      return
    }

    const retryAt = new Date(Date.now() + 15 * 60 * 1000)
    await integrationRepository.setRateLimited(data.tenantId, data.integrationId, retryAt)

    const retryLog = await syncLogRepository.create({
      tenantId: data.tenantId,
      integrationId: data.integrationId,
      source: data.source,
      eventType: `${data.event}.retry_429`,
      status: 'queued',
      attemptCount: 0,
      nextRetryAt: retryAt,
      payload: data.payload,
    })

    await queue.add(
      'sync:manual',
      {
        ...data,
        syncLogId: String(retryLog._id),
        event: `${data.event}.retry_429`,
      },
      {
        delay: Math.max(0, retryAt.getTime() - Date.now()),
        attempts: 5,
        backoff: { type: 'exponential', delay: 10000 },
        removeOnComplete: true,
        removeOnFail: 100,
      },
    )
  })

  queue
    .add(
      NIGHTLY_ANALYTICS_SNAPSHOT_JOB,
      {},
      {
        repeat: { cron: '15 1 * * *' },
        removeOnComplete: true,
      },
    )
    .catch((error: unknown) => {
      console.error('[SyncWorker] Failed to schedule nightly analytics snapshot job', error)
    })

  queue
    .add(
      SCHEDULED_FULL_SYNC_JOB,
      {},
      {
        repeat: { cron: '0 */4 * * *' },
        removeOnComplete: true,
      },
    )
    .catch((error: unknown) => {
      console.error('[SyncWorker] Failed to schedule integration full sync job', error)
    })
}

async function runNightlyAnalyticsSnapshot(): Promise<void> {
  const tenants = await Tenant.find(
    { status: { $in: ['active', 'trial', 'grace_period'] } },
    { _id: 1 },
  ).lean()

  const snapshotDate = new Date()
  snapshotDate.setUTCHours(0, 0, 0, 0)
  const rangeStart = new Date(snapshotDate)
  const rangeEnd = new Date(snapshotDate)
  rangeEnd.setUTCDate(rangeEnd.getUTCDate() + 1)

  for (const tenant of tenants) {
    const tenantId = String(tenant._id)
    const [aggregate] = await Product.aggregate([
      { $match: { tenantId, deletedAt: null } },
      { $unwind: { path: '$warehouseStock', preserveNullAndEmptyArrays: true } },
      {
        $group: {
          _id: null,
          totalQuantity: { $sum: { $ifNull: ['$warehouseStock.quantity', 0] } },
          totalStockValueCents: {
            $sum: {
              $multiply: [
                { $ifNull: ['$warehouseStock.quantity', 0] },
                { $ifNull: ['$costPrice', 0] },
              ],
            },
          },
        },
      },
    ])

    await AnalyticsSnapshot.findOneAndUpdate(
      {
        tenantId,
        metricKey: 'stock_value_trend',
        granularity: 'day',
        snapshotDate,
      },
      {
        $set: {
          rangeStart,
          rangeEnd,
          payload: {
            totalQuantity: aggregate?.totalQuantity ?? 0,
            totalStockValueCents: aggregate?.totalStockValueCents ?? 0,
          },
          generatedAt: new Date(),
        },
        $setOnInsert: {
          tenantId,
          metricKey: 'stock_value_trend',
          granularity: 'day',
          snapshotDate,
        },
      },
      { upsert: true },
    )
  }
}

async function runScheduledFullSync(queue: Bull.Queue): Promise<void> {
  const connected = await integrationRepository.listConnectedForScheduling()
  for (const integration of connected) {
    const tenantId = integration.tenantId
    const integrationId = String(integration._id)
    const eventType = `${integration.type}.scheduled.full_sync`

    const syncLog = await syncLogRepository.create({
      tenantId,
      integrationId,
      source: integration.type,
      eventType,
      status: 'queued',
      attemptCount: 0,
    })

    await queue.add(
      'sync:manual',
      {
        tenantId,
        integrationId,
        syncLogId: String(syncLog._id),
        source: integration.type,
        event: eventType,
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
}

async function processSyncJob(job: Bull.Job<SyncJobData>): Promise<void> {
  const { tenantId, integrationId, syncLogId, source, event, payload } = job.data

  const integration = await integrationRepository.findById(tenantId, integrationId)
  if (!integration) {
    return
  }

  const attemptCount = (job.attemptsMade ?? 0) + 1
  await syncLogRepository.markProcessing(tenantId, syncLogId, attemptCount)

  const now = new Date()
  if (integration.rateLimitedUntil && integration.rateLimitedUntil > now) {
    const nextRetryAt = integration.rateLimitedUntil
    await syncLogRepository.markFailed(tenantId, syncLogId, {
      errorCode: 'RATE_LIMITED',
      errorMessage: 'Integration currently rate limited; retry after reset.',
      attemptCount,
      nextRetryAt,
    })
    throw new Error('Integration is rate limited')
  }

  // Temporary rule: if upstream marks event as rate-limited, pause this integration briefly.
  if (event.toLowerCase().includes('rate_limit')) {
    const retryAt = new Date(Date.now() + 15 * 60 * 1000)
    await integrationRepository.setRateLimited(tenantId, integrationId, retryAt)
    await syncLogRepository.markFailed(tenantId, syncLogId, {
      errorCode: 'RATE_LIMITED',
      errorMessage: `${source} provider reported a rate limit condition.`,
      attemptCount,
      nextRetryAt: retryAt,
    })
    throw new Error('Provider rate limit')
  }

  const settings = toRecord(integration.settings)
  const normalizedEvent = event.toLowerCase()
  const isOrderEvent = normalizedEvent.includes('order')

  if (isOrderEvent && (source === 'shopify' || source === 'amazon')) {
    await processInboundOrderEvent(tenantId, integrationId, source, settings, payload)
  }

  await syncLogRepository.markSuccess(tenantId, syncLogId, attemptCount)
  await integrationRepository.markSynced(tenantId, integrationId)
}