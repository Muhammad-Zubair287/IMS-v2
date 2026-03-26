import crypto from 'crypto'
import { syncQueue } from '@/queues'
import { AppError, NotFoundError } from '@/utils/errors'
import { integrationRepository, syncLogRepository, productMappingRepository } from './integrations.repository'
import { amazonIntegrationService } from './amazon/amazon.service'
import { webhookService } from '@/modules/webhooks/webhook.service'
import type {
  IntegrationDetail,
  IntegrationSettingsInput,
  IntegrationSyncLogItem,
  ReceiveWebhookResult,
  ProductMappingItem,
  AutoMatchMappingsResult,
} from './integrations.types'
import type {
  CreateProductMappingInput,
  UpdateProductMappingInput,
  AutoMatchMappingsInput,
} from './integrations.schema'

function toIso(value?: Date): string | undefined {
  return value ? value.toISOString() : undefined
}

function toIntegrationDetail(row: {
  _id: unknown
  type: string
  status: string
  lastSyncAt?: Date
  errorCount: number
  rateLimitedUntil?: Date
}): IntegrationDetail {
  return {
    id: String(row._id),
    type: row.type as IntegrationDetail['type'],
    status: row.status as IntegrationDetail['status'],
    lastSyncAt: toIso(row.lastSyncAt),
    errorCount: row.errorCount,
    rateLimitedUntil: toIso(row.rateLimitedUntil),
  }
}

function toSyncLogItem(row: {
  _id: unknown
  status: string
  eventType: string
  createdAt: Date
  errorCode?: string
  errorMessage?: string
  externalId?: string
  nextRetryAt?: Date
}): IntegrationSyncLogItem {
  return {
    id: String(row._id),
    status: row.status as IntegrationSyncLogItem['status'],
    eventType: row.eventType,
    createdAt: row.createdAt.toISOString(),
    errorCode: row.errorCode,
    errorMessage: row.errorMessage,
    externalId: row.externalId,
    nextRetryAt: toIso(row.nextRetryAt),
  }
}

function hashPayload(payload: Record<string, unknown>): string {
  return crypto.createHash('sha256').update(JSON.stringify(payload)).digest('hex')
}

function toProductMappingItem(row: {
  _id: unknown
  imsProductId: string
  imsVariantSku?: string
  externalProductId: string
  externalVariantId?: string
  externalSku?: string
  syncEnabled: boolean
  lastSyncedAt?: Date
  lastSyncedQty?: number
  notes?: string
  createdAt: Date
  updatedAt: Date
}): ProductMappingItem {
  return {
    id: String(row._id),
    imsProductId: row.imsProductId,
    imsVariantSku: row.imsVariantSku,
    externalProductId: row.externalProductId,
    externalVariantId: row.externalVariantId,
    externalSku: row.externalSku,
    syncEnabled: row.syncEnabled,
    lastSyncedAt: toIso(row.lastSyncedAt),
    lastSyncedQty: row.lastSyncedQty,
    notes: row.notes,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  }
}

export const integrationsService = {
  async list(tenantId: string): Promise<IntegrationDetail[]> {
    const rows = await integrationRepository.listActive(tenantId)
    const persisted = rows.map((row) => toIntegrationDetail(row))

    // Compatibility path while provider modules are still migrating.
    const legacy = await amazonIntegrationService.list(tenantId)
    const existingTypes = new Set(persisted.map((item) => item.type))
    const fallback = legacy
      .filter((item) => !existingTypes.has(item.type))
      .map((item, index) => ({
        id: `${item.type}-${index + 1}`,
        type: item.type,
        status: item.status,
        lastSyncAt: item.lastSyncAt,
        errorCount: 0,
      })) as IntegrationDetail[]

    return [...persisted, ...fallback]
  },

  async getById(tenantId: string, id: string): Promise<IntegrationDetail> {
    const row = await integrationRepository.findById(tenantId, id)
    if (row) {
      return toIntegrationDetail(row)
    }

    throw new NotFoundError('Integration')
  },

  async updateSettings(
    tenantId: string,
    id: string,
    settings: IntegrationSettingsInput,
  ): Promise<{ id: string; updated: boolean }> {
    const row = await integrationRepository.updateById(tenantId, id, {
      $set: {
        settings,
      },
    })
    if (!row) {
      throw new NotFoundError('Integration')
    }
    return { id, updated: true }
  },

  async triggerSync(tenantId: string, id: string): Promise<{ id: string; queued: boolean; retryAt?: string }> {
    const integration = await integrationRepository.findById(tenantId, id)
    if (!integration) {
      throw new NotFoundError('Integration')
    }

    const now = new Date()
    if (integration.rateLimitedUntil && integration.rateLimitedUntil > now) {
      return { id, queued: false, retryAt: integration.rateLimitedUntil.toISOString() }
    }

    const log = await syncLogRepository.create({
      tenantId,
      integrationId: id,
      source: integration.type,
      eventType: 'manual.sync',
      status: 'queued',
      attemptCount: 0,
    })

    if (syncQueue) {
      await syncQueue.add(
        'sync:manual',
        {
          tenantId,
          integrationId: id,
          syncLogId: String(log._id),
          source: integration.type,
          event: 'manual.sync',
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

    void webhookService.emitWebhookEvent(tenantId, 'integration.sync.started', {
      integrationId: id,
      source: integration.type,
      syncLogId: String(log._id),
      eventType: 'manual.sync',
    })

    return { id, queued: true }
  },

  async getSyncLog(
    tenantId: string,
    id: string,
    limit: number,
    status?: string,
    cursor?: string,
  ): Promise<{ rows: IntegrationSyncLogItem[]; nextCursor?: string; total: number }> {
    const integration = await integrationRepository.findById(tenantId, id)
    if (!integration) {
      throw new NotFoundError('Integration')
    }

    const data = await syncLogRepository.listByIntegration(tenantId, id, limit, status, cursor)

    return {
      rows: data.rows.map((row) => toSyncLogItem(row)),
      nextCursor: data.nextCursor,
      total: data.total,
    }
  },

  async getErrors(tenantId: string, id: string): Promise<Array<{ code: string; message: string; at: string }>> {
    const rows = await syncLogRepository.listErrors(tenantId, id)
    return rows.map((row) => ({
      code: row.errorCode ?? 'SYNC_ERROR',
      message: row.errorMessage ?? 'Sync failed',
      at: row.createdAt.toISOString(),
    }))
  },

  async clearErrors(tenantId: string, id: string): Promise<{ id: string; cleared: boolean; count: number }> {
    const count = await syncLogRepository.clearErrors(tenantId, id)
    await integrationRepository.clearErrorsAndRateLimit(tenantId, id)
    return { id, cleared: true, count }
  },

  async reconnect(tenantId: string, id: string): Promise<{ id: string; reconnected: boolean }> {
    const row = await integrationRepository.updateById(tenantId, id, {
      $set: {
        status: 'connected',
        rateLimitedUntil: null,
      },
    })
    if (!row) {
      throw new NotFoundError('Integration')
    }

    void webhookService.emitWebhookEvent(tenantId, 'integration.connected', {
      integrationId: id,
      status: 'connected',
    })

    return { id, reconnected: true }
  },

  async disconnect(tenantId: string, id: string): Promise<{ id: string; disconnected: boolean }> {
    const integration = await integrationRepository.findById(tenantId, id)
    if (!integration) {
      throw new NotFoundError('Integration')
    }

    if (integration.type === 'shopify') {
      const settings = (integration.settings ?? {}) as Record<string, unknown>
      const topics = Array.isArray(settings.registeredWebhookTopics)
        ? settings.registeredWebhookTopics.filter((entry): entry is string => typeof entry === 'string')
        : []
      const callbackBaseUrl =
        typeof settings.callbackBaseUrl === 'string' && settings.callbackBaseUrl.length > 0
          ? settings.callbackBaseUrl
          : 'https://localhost'

      if (topics.length > 0) {
        await amazonIntegrationService.deregisterShopifyWebhooks(tenantId, {
          topics,
          callbackBaseUrl,
        })
      }
    }

    const row = await integrationRepository.updateById(tenantId, id, {
      $set: {
        status: 'disconnected',
        deletedAt: new Date(),
      },
    })
    if (!row) {
      throw new NotFoundError('Integration')
    }

    void webhookService.emitWebhookEvent(tenantId, 'integration.disconnected', {
      integrationId: id,
      status: 'disconnected',
    })

    return { id, disconnected: true }
  },

  async listMappings(tenantId: string, id: string): Promise<ProductMappingItem[]> {
    const integration = await integrationRepository.findById(tenantId, id)
    if (!integration) {
      throw new NotFoundError('Integration')
    }

    const rows = await productMappingRepository.listByIntegration(tenantId, id)
    return rows.map((row) => toProductMappingItem(row))
  },

  async createMapping(
    tenantId: string,
    id: string,
    input: CreateProductMappingInput,
  ): Promise<ProductMappingItem> {
    const integration = await integrationRepository.findById(tenantId, id)
    if (!integration) {
      throw new NotFoundError('Integration')
    }

    const existing = await productMappingRepository.findByImsProduct(tenantId, id, input.imsProductId)
    if (existing) {
      throw new AppError(409, 'DUPLICATE_ENTITY', 'A mapping already exists for this IMS product.')
    }

    const created = await productMappingRepository.create({
      tenantId,
      integrationId: id,
      imsProductId: input.imsProductId,
      imsVariantSku: input.imsVariantSku,
      externalProductId: input.externalProductId,
      externalVariantId: input.externalVariantId,
      externalSku: input.externalSku,
      syncEnabled: input.syncEnabled ?? true,
      notes: input.notes,
    })

    return toProductMappingItem(created)
  },

  async updateMapping(
    tenantId: string,
    id: string,
    mappingId: string,
    input: UpdateProductMappingInput,
  ): Promise<ProductMappingItem> {
    const integration = await integrationRepository.findById(tenantId, id)
    if (!integration) {
      throw new NotFoundError('Integration')
    }

    const updated = await productMappingRepository.updateById(tenantId, mappingId, {
      $set: {
        ...input,
      },
    })

    if (!updated || String(updated.integrationId) !== id) {
      throw new NotFoundError('Product mapping')
    }

    return toProductMappingItem(updated)
  },

  async deleteMapping(tenantId: string, id: string, mappingId: string): Promise<{ deleted: boolean }> {
    const integration = await integrationRepository.findById(tenantId, id)
    if (!integration) {
      throw new NotFoundError('Integration')
    }

    const existing = await productMappingRepository.findById(tenantId, mappingId)
    if (!existing || String(existing.integrationId) !== id) {
      throw new NotFoundError('Product mapping')
    }

    await productMappingRepository.hardDelete(tenantId, mappingId)
    return { deleted: true }
  },

  async autoMatchMappings(
    tenantId: string,
    id: string,
    input: AutoMatchMappingsInput,
  ): Promise<AutoMatchMappingsResult> {
    const integration = await integrationRepository.findById(tenantId, id)
    if (!integration) {
      throw new NotFoundError('Integration')
    }

    const normalized = input.candidates
      .filter((candidate) => Boolean(candidate.externalSku?.trim()))
      .map((candidate) => ({
        ...candidate,
        externalSku: candidate.externalSku.trim().toUpperCase(),
      }))

    const skuSet = Array.from(new Set(normalized.map((candidate) => candidate.externalSku)))
    const products = await productMappingRepository.lookupProductsBySkus(tenantId, skuSet)
    const productBySku = new Map(products.map((product) => [product.sku.toUpperCase(), String(product._id)]))

    let created = 0
    let skipped = 0

    for (const candidate of normalized) {
      const imsProductId = productBySku.get(candidate.externalSku)
      if (!imsProductId) {
        skipped += 1
        continue
      }

      const existingByIms = await productMappingRepository.findByImsProduct(tenantId, id, imsProductId)
      if (existingByIms) {
        skipped += 1
        continue
      }

      const existingByExternal = await productMappingRepository.findByExternalSku(
        tenantId,
        id,
        candidate.externalSku,
      )
      if (existingByExternal) {
        skipped += 1
        continue
      }

      await productMappingRepository.create({
        tenantId,
        integrationId: id,
        imsProductId,
        imsVariantSku: candidate.externalSku,
        externalProductId: candidate.externalProductId,
        externalVariantId: candidate.externalVariantId,
        externalSku: candidate.externalSku,
        syncEnabled: true,
        notes: candidate.notes,
      })
      created += 1
    }

    return { created, skipped }
  },

  async receiveShopifyWebhook(
    tenantId: string,
    event: string,
    payload: Record<string, unknown>,
    externalId?: string,
  ): Promise<ReceiveWebhookResult> {
    const integration = await integrationRepository.upsertByType(tenantId, 'shopify', {
      status: 'connected',
      createdBy: 'system',
    })

    const now = new Date()
    if (integration.rateLimitedUntil && integration.rateLimitedUntil > now) {
      const retryAt = integration.rateLimitedUntil.toISOString()
      await syncLogRepository.create({
        tenantId,
        integrationId: String(integration._id),
        source: 'shopify',
        eventType: event,
        externalId,
        status: 'skipped',
        errorCode: 'RATE_LIMITED',
        errorMessage: 'Sync skipped because integration is temporarily rate limited.',
        nextRetryAt: integration.rateLimitedUntil,
        attemptCount: 0,
        payloadHash: hashPayload(payload),
      })

      return {
        received: true,
        duplicate: false,
        queued: false,
        rateLimited: true,
        retryAt,
      }
    }

    if (externalId) {
      const existing = await syncLogRepository.findByExternalId(
        tenantId,
        String(integration._id),
        externalId,
      )
      if (existing) {
        return {
          received: true,
          duplicate: true,
          queued: false,
          rateLimited: false,
        }
      }
    }

    const log = await syncLogRepository.create({
      tenantId,
      integrationId: String(integration._id),
      source: 'shopify',
      eventType: event,
      externalId,
      status: 'queued',
      payloadHash: hashPayload(payload),
      attemptCount: 0,
    })

    if (!syncQueue) {
      await syncLogRepository.markFailed(tenantId, String(log._id), {
        errorCode: 'QUEUE_UNAVAILABLE',
        errorMessage: 'Sync queue is not initialized.',
        attemptCount: 1,
      })
      await integrationRepository.incrementErrorCount(tenantId, String(integration._id))
      throw new AppError(500, 'INTERNAL_ERROR', 'Sync queue is not available.')
    }

    try {
      await syncQueue.add(
        'sync:inbound:webhook',
        {
          tenantId,
          integrationId: String(integration._id),
          syncLogId: String(log._id),
          source: 'shopify',
          event,
          payload,
          externalId,
          receivedAt: new Date().toISOString(),
        },
        {
          attempts: 5,
          backoff: { type: 'exponential', delay: 10000 },
          removeOnComplete: true,
          removeOnFail: 100,
        },
      )

      return {
        received: true,
        duplicate: false,
        queued: true,
        rateLimited: false,
      }
    } catch {
      const nextRetryAt = new Date(Date.now() + 5 * 60 * 1000)
      await syncLogRepository.markFailed(tenantId, String(log._id), {
        errorCode: 'QUEUE_ENQUEUE_FAILED',
        errorMessage: 'Unable to enqueue sync job.',
        attemptCount: 1,
        nextRetryAt,
      })
      await integrationRepository.incrementErrorCount(tenantId, String(integration._id))

      void webhookService.emitWebhookEvent(tenantId, 'integration.sync.failed', {
        integrationId: String(integration._id),
        source: 'shopify',
        eventType: event,
        syncLogId: String(log._id),
        errorCode: 'QUEUE_ENQUEUE_FAILED',
      })

      return {
        received: true,
        duplicate: false,
        queued: false,
        rateLimited: false,
      }
    }
  },
}
