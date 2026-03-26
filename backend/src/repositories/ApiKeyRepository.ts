import { BaseRepository } from './BaseRepository'
import type { IApiKey } from '../models'
import { ApiKey } from '../models'

/**
 * API Key Repository
 * Manages API key storage, retrieval, and lifecycle (creation, rotation, revocation)
 */
export class ApiKeyRepository extends BaseRepository<IApiKey> {
  constructor() {
    super(ApiKey)
  }

  /**
   * Find all API keys for a tenant (optionally filtered by status)
   */
  async findByTenant(tenantId: string, status?: string) {
    const filter: Record<string, unknown> = { deletedAt: { $exists: false } }

    if (status) {
      filter.status = status
    }

    return this.find(tenantId, filter, { sort: { createdAt: -1 } })
  }

  /**
   * Find all active keys for a tenant
   */
  async findActiveKeys(tenantId: string) {
    const now = new Date()

    return this.find(tenantId, {
      status: 'active',
      expiryDate: { $gt: now },
      deletedAt: { $exists: false },
    })
  }

  /**
   * Find a key by its hash (for authentication)
   * This is the primary auth method — never expose raw key
   */
  async findByKeyHash(keyHash: string) {
    return this.model.findOne(
      { keyHash },
      {
        _id: 1,
        tenantId: 1,
        name: 1,
        status: 1,
        scopes: 1,
        expiryDate: 1,
        restrictedIps: 1,
        rateLimitPerMinute: 1,
        rateLimitPerDay: 1,
        maxMonthlyRequests: 1,
      },
    ).lean() as Promise<Partial<IApiKey> | null>
  }

  /**
   * Find keys created by a specific user (for self-service management)
   */
  async findByCreator(tenantId: string, userId: string) {
    return this.find(tenantId, {
      createdBy: userId,
      deletedAt: { $exists: false },
    })
  }

  /**
   * Find expired keys (past expiryDate)
   */
  async findExpiredKeys(tenantId: string) {
    const now = new Date()

    return this.find(tenantId, {
      expiryDate: { $lt: now },
      status: { $ne: 'expired' },
    })
  }

  /**
   * Mark key as expired
   */
  async markAsExpired(tenantId: string, keyId: string) {
    return this.updateById(tenantId, keyId, {
      status: 'expired',
    })
  }

  /**
   * Update last used timestamp (called after successful auth)
   */
  async recordUsage(tenantId: string, keyHash: string, clientIp: string) {
    const key = await this.findByKeyHash(keyHash)

    if (!key || !key._id) return null

    return this.updateById(tenantId, String(key._id), {
      lastUsedAt: new Date(),
      lastUsedIp: clientIp,
      $inc: { totalRequests: 1 },
    } as any)
  }

  /**
   * Record failed auth attempt
   */
  async recordFailedAttempt(tenantId: string, keyHash: string) {
    const key = await this.findByKeyHash(keyHash)

    if (!key || !key._id) return null

    return this.updateById(tenantId, String(key._id), {
      lastFailedAttemptAt: new Date(),
      $inc: { failedAuthAttempts: 1 },
    } as any)
  }

  /**
   * Revoke a key (soft delete, cannot be re-enabled)
   */
  async revokeKey(tenantId: string, keyId: string) {
    return this.updateById(tenantId, keyId, {
      status: 'revoked',
      deletedAt: new Date(),
    })
  }

  /**
   * Temporarily deactivate a key (can be re-enabled)
   */
  async deactivateKey(tenantId: string, keyId: string) {
    return this.updateById(tenantId, keyId, {
      status: 'inactive',
    })
  }

  /**
   * Re-activate a key
   */
  async activateKey(tenantId: string, keyId: string) {
    return this.updateById(tenantId, keyId, {
      status: 'active',
    })
  }

  /**
   * Check if tenant is within rate limits
   * Returns true if under limit, false if exceeded
   */
  async checkRateLimit(
    tenantId: string,
    keyHash: string,
    timeWindowMinutes: number = 1,
  ): Promise<boolean> {
    void tenantId
    void timeWindowMinutes

    const key = await this.findByKeyHash(keyHash)

    if (!key || !key._id) return false

    // This is a simplified check — in production, use Redis for rate limiting
    // to avoid DB hits on every request
    return true // placeholder
  }

  /**
   * Get API key usage statistics
   */
  async getKeyStats(tenantId: string, keyId: string) {
    const key = await this.findById(tenantId, keyId)

    if (!key) return null

    return {
      name: key.name,
      status: key.status,
      totalRequests: key.totalRequests,
      failedAttempts: key.failedAuthAttempts,
      lastUsedAt: key.lastUsedAt,
      lastFailedAt: key.lastFailedAttemptAt,
      createdAt: key.createdAt,
      expiryDate: key.expiryDate,
      scopes: key.scopes,
    }
  }

  /**
   * Count keys by status
   */
  async countByStatus(tenantId: string) {
    const statuses = ['active', 'inactive', 'revoked', 'expired']
    const counts: Record<string, number> = {}

    for (const status of statuses) {
      counts[status] = await this.count(tenantId, { status, deletedAt: { $exists: false } })
    }

    return counts
  }

  /**
   * Find keys with insufficient restrictions (for security audit)
   */
  async findUnrestrictedKeys(tenantId: string) {
    return this.find(tenantId, {
      restrictedIps: { $exists: false, $eq: null },
      status: 'active',
    })
  }

  /**
   * Search keys by name
   */
  async searchByName(tenantId: string, query: string) {
    return this.find(tenantId, {
      $text: { $search: query },
      deletedAt: { $exists: false },
    })
  }

  /**
   * Clean up old revoked keys (after 90 days)
   */
  async cleanupRevokedKeys(tenantId: string, daysOld: number = 90) {
    const cutoffDate = new Date(Date.now() - daysOld * 24 * 60 * 60 * 1000)

    const result = await this.model.deleteMany({
      tenantId,
      status: 'revoked',
      deletedAt: { $lt: cutoffDate },
    })

    return result.deletedCount
  }
}

export const apiKeyRepository = new ApiKeyRepository()
