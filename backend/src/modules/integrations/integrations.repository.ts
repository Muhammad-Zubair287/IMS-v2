import type { FilterQuery, QueryOptions } from 'mongoose'
import { BaseRepository } from '@/repositories/BaseRepository'
import { Integration, SyncLog, ProductMapping, Product } from '@/models'
import type { IIntegration, ISyncLog, IProductMapping } from '@/models'

export class IntegrationRepository extends BaseRepository<IIntegration> {
  constructor() {
    super(Integration)
  }

  async findByType(tenantId: string, type: string): Promise<IIntegration | null> {
    return this.findOne(tenantId, { type, deletedAt: null } as FilterQuery<IIntegration>)
  }

  async listActive(tenantId: string): Promise<IIntegration[]> {
    return this.find(
      tenantId,
      { deletedAt: null } as FilterQuery<IIntegration>,
      { sort: { type: 1 } as QueryOptions['sort'] },
    )
  }

  async upsertByType(
    tenantId: string,
    type: string,
    update: {
      status?: string
      settings?: Record<string, unknown>
      updatedBy?: string
      createdBy?: string
      errorCount?: number
      rateLimitedUntil?: Date | null
      lastSyncAt?: Date
    },
  ): Promise<IIntegration> {
    const doc = await this.model
      .findOneAndUpdate(
        this.scopeToTenant(tenantId, { type, deletedAt: null } as FilterQuery<IIntegration>),
        {
          $set: {
            ...(update.status ? { status: update.status } : {}),
            ...(update.settings !== undefined ? { settings: update.settings } : {}),
            ...(update.updatedBy ? { updatedBy: update.updatedBy } : {}),
            ...(update.errorCount !== undefined ? { errorCount: update.errorCount } : {}),
            ...(update.lastSyncAt ? { lastSyncAt: update.lastSyncAt } : {}),
            ...(update.rateLimitedUntil !== undefined ? { rateLimitedUntil: update.rateLimitedUntil } : {}),
          },
          $setOnInsert: {
            type,
            createdBy: update.createdBy ?? 'system',
            status: update.status ?? 'disconnected',
          },
        },
        { upsert: true, new: true },
      )

    return doc as unknown as IIntegration
  }

  async incrementErrorCount(tenantId: string, id: string): Promise<void> {
    await this.model.updateOne(
      this.scopeToTenant(tenantId, { _id: id } as FilterQuery<IIntegration>),
      { $inc: { errorCount: 1 }, $set: { status: 'error' } },
    )
  }

  async clearErrorsAndRateLimit(tenantId: string, id: string): Promise<void> {
    await this.model.updateOne(
      this.scopeToTenant(tenantId, { _id: id } as FilterQuery<IIntegration>),
      {
        $set: {
          errorCount: 0,
          status: 'connected',
          rateLimitedUntil: null,
        },
      },
    )
  }

  async setRateLimited(tenantId: string, id: string, until: Date): Promise<void> {
    await this.model.updateOne(
      this.scopeToTenant(tenantId, { _id: id } as FilterQuery<IIntegration>),
      {
        $set: {
          status: 'rate_limited',
          rateLimitedUntil: until,
        },
      },
    )
  }

  async markSynced(tenantId: string, id: string): Promise<void> {
    await this.model.updateOne(
      this.scopeToTenant(tenantId, { _id: id } as FilterQuery<IIntegration>),
      {
        $set: {
          status: 'connected',
          lastSyncAt: new Date(),
          rateLimitedUntil: null,
        },
      },
    )
  }

  async listConnectedForScheduling(): Promise<Array<{ _id: unknown; tenantId: string; type: string }>> {
    const rows = await this.model.find(
      {
        status: 'connected',
        deletedAt: null,
      },
      {
        _id: 1,
        tenantId: 1,
        type: 1,
      },
      {
        sort: { updatedAt: -1 },
      },
    ).lean()

    return rows as Array<{ _id: unknown; tenantId: string; type: string }>
  }
}

export class SyncLogRepository extends BaseRepository<ISyncLog> {
  constructor() {
    super(SyncLog)
  }

  async findByExternalId(
    tenantId: string,
    integrationId: string,
    externalId: string,
  ): Promise<ISyncLog | null> {
    return this.findOne(
      tenantId,
      {
        integrationId,
        externalId,
      } as FilterQuery<ISyncLog>,
    )
  }

  async listByIntegration(
    tenantId: string,
    integrationId: string,
    limit: number,
    status?: string,
    cursor?: string,
  ): Promise<{ rows: ISyncLog[]; nextCursor?: string; total: number }> {
    const baseFilter: FilterQuery<ISyncLog> = {
      integrationId,
      ...(status ? { status } : {}),
    }

    const paginatedFilter: FilterQuery<ISyncLog> = { ...baseFilter }
    if (cursor) {
      paginatedFilter._id = { $lt: cursor } as FilterQuery<ISyncLog>['_id']
    }

    const [rows, total] = await Promise.all([
      this.find(tenantId, paginatedFilter, { sort: { _id: -1 }, limit: limit + 1 }),
      this.count(tenantId, baseFilter),
    ])

    const hasMore = rows.length > limit
    const items = hasMore ? rows.slice(0, limit) : rows

    return {
      rows: items,
      nextCursor: hasMore ? String(items[items.length - 1]._id) : undefined,
      total,
    }
  }

  async listErrors(tenantId: string, integrationId: string): Promise<ISyncLog[]> {
    return this.find(
      tenantId,
      {
        integrationId,
        status: 'failed',
        clearedAt: null,
      } as FilterQuery<ISyncLog>,
      { sort: { createdAt: -1 }, limit: 100 },
    )
  }

  async clearErrors(tenantId: string, integrationId: string): Promise<number> {
    const result = await this.model.updateMany(
      this.scopeToTenant(tenantId, {
        integrationId,
        status: 'failed',
        clearedAt: null,
      } as FilterQuery<ISyncLog>),
      {
        $set: {
          clearedAt: new Date(),
        },
      },
    )

    return result.modifiedCount ?? 0
  }

  async markFailed(
    tenantId: string,
    id: string,
    input: { errorCode: string; errorMessage: string; attemptCount: number; nextRetryAt?: Date },
  ): Promise<void> {
    await this.updateById(tenantId, id, {
      $set: {
        status: 'failed',
        errorCode: input.errorCode,
        errorMessage: input.errorMessage,
        attemptCount: input.attemptCount,
        nextRetryAt: input.nextRetryAt,
        processedAt: new Date(),
      },
    })
  }

  async markProcessing(tenantId: string, id: string, attemptCount: number): Promise<void> {
    await this.updateById(tenantId, id, {
      $set: {
        status: 'processing',
        attemptCount,
      },
    })
  }

  async markSuccess(tenantId: string, id: string, attemptCount: number): Promise<void> {
    await this.updateById(tenantId, id, {
      $set: {
        status: 'success',
        attemptCount,
        processedAt: new Date(),
        errorCode: undefined,
        errorMessage: undefined,
        nextRetryAt: undefined,
      },
    })
  }
}

export class ProductMappingRepository extends BaseRepository<IProductMapping> {
  constructor() {
    super(ProductMapping)
  }

  async listByIntegration(tenantId: string, integrationId: string): Promise<IProductMapping[]> {
    return this.find(
      tenantId,
      { integrationId } as FilterQuery<IProductMapping>,
      { sort: { createdAt: -1 } },
    )
  }

  async findByExternalSku(
    tenantId: string,
    integrationId: string,
    externalSku: string,
  ): Promise<IProductMapping | null> {
    return this.findOne(
      tenantId,
      { integrationId, externalSku } as FilterQuery<IProductMapping>,
    )
  }

  async findByExternalProduct(
    tenantId: string,
    integrationId: string,
    externalProductId: string,
  ): Promise<IProductMapping | null> {
    return this.findOne(
      tenantId,
      { integrationId, externalProductId } as FilterQuery<IProductMapping>,
    )
  }

  async findByExternalVariant(
    tenantId: string,
    integrationId: string,
    externalVariantId: string,
  ): Promise<IProductMapping | null> {
    return this.findOne(
      tenantId,
      { integrationId, externalVariantId } as FilterQuery<IProductMapping>,
    )
  }

  async findByImsProduct(
    tenantId: string,
    integrationId: string,
    imsProductId: string,
  ): Promise<IProductMapping | null> {
    return this.findOne(
      tenantId,
      { integrationId, imsProductId } as FilterQuery<IProductMapping>,
    )
  }

  async lookupProductsBySkus(
    tenantId: string,
    skus: string[],
  ): Promise<Array<{ _id: unknown; sku: string }>> {
    if (skus.length === 0) return []

    const rows = await Product.find(
      {
        tenantId,
        sku: { $in: skus },
        deletedAt: null,
      },
      { _id: 1, sku: 1 },
    ).lean()

    return rows as Array<{ _id: unknown; sku: string }>
  }
}

export const integrationRepository = new IntegrationRepository()
export const syncLogRepository = new SyncLogRepository()
export const productMappingRepository = new ProductMappingRepository()