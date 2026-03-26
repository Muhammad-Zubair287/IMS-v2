import { NotificationRepository } from './notification.repository'
import { NotFoundError } from '@/utils/errors'
import { AppError } from '@/utils/errors'
import type { INotification } from '@/models/Notification'
import { notificationPreferenceRepository } from './notificationPreference.repository'
import { notificationDeviceTokenRepository } from './notificationDeviceToken.repository'
import { notificationTargetRepository } from './notificationTarget.repository'
import { getRedisClient } from '@/config/redis'
import { getSocketServer } from '@/socket/socketServer'
import { TIERS } from '@/constants'
import { emailQueue, pushQueue, smsQueue } from '@/queues'
import type { NotificationPreferencesResponse, NotificationResponse } from './notification.types'
import type { ListNotificationsInput } from './notification.schema'
import type {
  BroadcastNotificationInput,
  UpdateNotificationPreferencesInput,
  UpsertDeviceTokenInput,
} from './notification.schema'

const repo = new NotificationRepository()

const TIER_RANK: Record<string, number> = {
  [TIERS.STARTER]: 1,
  [TIERS.GROWTH]: 2,
  [TIERS.ENTERPRISE]: 3,
}

function unreadCacheKey(tenantId: string, userId: string): string {
  return `notif:unread:${tenantId}:${userId}`
}

function canAccessTier(currentTier: string, requiredTier: string): boolean {
  return (TIER_RANK[currentTier] ?? 0) >= (TIER_RANK[requiredTier] ?? 99)
}

async function getUnreadCountCached(tenantId: string, userId: string): Promise<number> {
  try {
    const redis = getRedisClient()
    const key = unreadCacheKey(tenantId, userId)
    const cached = await redis.get(key)
    if (cached !== null) return Number(cached)

    const computed = await repo.countUnread(tenantId, userId)
    await redis.set(key, String(computed), 'EX', 300)
    return computed
  } catch {
    return repo.countUnread(tenantId, userId)
  }
}

async function refreshUnreadCountCache(tenantId: string, userId: string): Promise<void> {
  try {
    const redis = getRedisClient()
    const computed = await repo.countUnread(tenantId, userId)
    await redis.set(unreadCacheKey(tenantId, userId), String(computed), 'EX', 300)
  } catch {
    // best-effort cache update
  }
}

function toNotificationResponse(n: INotification): NotificationResponse {
  return {
    id: String(n._id),
    tenantId: n.tenantId,
    userId: n.userId,
    type: n.type,
    severity: n.severity,
    title: n.title,
    message: n.message,
    entityType: n.entityType,
    entityId: n.entityId,
    actionLabel: n.actionLabel,
    actionUrl: n.actionUrl,
    isRead: n.isRead,
    readAt: n.readAt?.toISOString(),
    isDismissed: n.isDismissed,
    dismissedAt: n.dismissedAt?.toISOString(),
    createdAt: n.createdAt.toISOString(),
  }
}

function toPreferencesResponse(p: any): NotificationPreferencesResponse {
  return {
    tenantId: p.tenantId,
    userId: p.userId,
    inAppEnabled: p.inAppEnabled,
    emailEnabled: p.emailEnabled,
    pushEnabled: p.pushEnabled,
    smsEnabled: p.smsEnabled,
    mutedTypes: p.mutedTypes,
  }
}

export const notificationService = {
  async list(
    tenantId: string,
    userId: string,
    query: ListNotificationsInput,
  ): Promise<{ notifications: NotificationResponse[]; nextCursor: string | undefined; total: number; unreadCount: number }> {
    const [result, unreadCount] = await Promise.all([
      repo.listForUser(tenantId, userId, {
        cursor: query.cursor,
        limit: query.limit ?? 30,
        unreadOnly: query.unreadOnly,
      }),
      getUnreadCountCached(tenantId, userId),
    ])

    return {
      notifications: result.notifications.map(toNotificationResponse),
      nextCursor: result.nextCursor,
      total: result.total,
      unreadCount,
    }
  },

  async markRead(tenantId: string, notificationId: string): Promise<NotificationResponse> {
    const n = await repo.markRead(tenantId, notificationId)
    if (!n) throw new NotFoundError('Notification')

    if (n.userId) await refreshUnreadCountCache(tenantId, n.userId)
    const response = toNotificationResponse(n)

    try {
      if (n.userId) {
        getSocketServer().to(`tenant:${tenantId}:user:${n.userId}`).emit('notification:updated', response)
      }
    } catch {
      // socket server not available, no-op
    }

    return response
  },

  async getById(tenantId: string, notificationId: string): Promise<NotificationResponse> {
    const n = await repo.findById(tenantId, notificationId)
    if (!n) throw new NotFoundError('Notification')
    return toNotificationResponse(n)
  },

  async getUnreadCount(tenantId: string, userId: string): Promise<number> {
    return getUnreadCountCached(tenantId, userId)
  },

  async dismiss(tenantId: string, notificationId: string): Promise<NotificationResponse> {
    const n = await repo.dismiss(tenantId, notificationId)
    if (!n) throw new NotFoundError('Notification')

    if (n.userId) await refreshUnreadCountCache(tenantId, n.userId)
    const response = toNotificationResponse(n)

    try {
      if (n.userId) {
        getSocketServer().to(`tenant:${tenantId}:user:${n.userId}`).emit('notification:updated', response)
      }
    } catch {
      // socket server not available, no-op
    }

    return response
  },

  async delete(tenantId: string, notificationId: string): Promise<void> {
    const existing = await repo.findById(tenantId, notificationId)
    if (!existing) throw new NotFoundError('Notification')

    await repo.deleteById(tenantId, notificationId)
    if (existing.userId) await refreshUnreadCountCache(tenantId, existing.userId)
  },

  async markAllRead(tenantId: string, userId: string): Promise<void> {
    await repo.markAllRead(tenantId, userId)
    await refreshUnreadCountCache(tenantId, userId)
  },

  async getPreferences(tenantId: string, userId: string): Promise<NotificationPreferencesResponse> {
    const prefs = await notificationPreferenceRepository.getOrCreateDefaults(tenantId, userId)
    return toPreferencesResponse(prefs)
  },

  async updatePreferences(
    tenantId: string,
    userId: string,
    input: UpdateNotificationPreferencesInput,
    tier: string,
  ): Promise<NotificationPreferencesResponse> {
    if (input.pushEnabled === true && !canAccessTier(tier, TIERS.GROWTH)) {
      throw new AppError(403, 'FEATURE_LOCKED', 'Push notifications require Growth or higher tier')
    }
    if (input.smsEnabled === true && !canAccessTier(tier, TIERS.ENTERPRISE)) {
      throw new AppError(403, 'FEATURE_LOCKED', 'SMS notifications require Enterprise tier')
    }

    const current = await notificationPreferenceRepository.getOrCreateDefaults(tenantId, userId)
    const updated = await notificationPreferenceRepository.updateById(tenantId, String(current._id), {
      $set: input as Record<string, unknown>,
    })

    if (!updated) throw new NotFoundError('Notification preferences')
    return toPreferencesResponse(updated)
  },

  async upsertDeviceToken(
    tenantId: string,
    userId: string,
    input: UpsertDeviceTokenInput,
    tier: string,
  ) {
    if (!canAccessTier(tier, TIERS.GROWTH)) {
      throw new AppError(403, 'FEATURE_LOCKED', 'Device tokens require Growth or higher tier')
    }

    const existing = await notificationDeviceTokenRepository.findByToken(tenantId, input.token)
    if (existing) {
      const updated = await notificationDeviceTokenRepository.updateById(tenantId, String(existing._id), {
        $set: { userId, platform: input.platform },
      })
      return updated
    }

    return notificationDeviceTokenRepository.create({
      tenantId,
      userId,
      token: input.token,
      platform: input.platform,
    } as any)
  },

  async deleteDeviceToken(tenantId: string, userId: string, token: string, tier: string): Promise<void> {
    if (!canAccessTier(tier, TIERS.GROWTH)) {
      throw new AppError(403, 'FEATURE_LOCKED', 'Device tokens require Growth or higher tier')
    }

    await notificationDeviceTokenRepository.deleteByToken(tenantId, userId, token)
  },

  async broadcast(
    tenantId: string,
    input: BroadcastNotificationInput,
    tier: string,
  ): Promise<NotificationResponse> {
    const created = await repo.createBroadcast(tenantId, {
      type: input.type,
      severity: input.severity,
      title: input.title,
      message: input.message,
      entityType: input.entityType,
      entityId: input.entityId,
      actionLabel: input.actionLabel,
      actionUrl: input.actionUrl,
    } as any)
    const response = toNotificationResponse(created)

    // Queue channel deliveries by user preference and tenant tier.
    const recipients = await notificationTargetRepository.listActiveRecipients(tenantId)
    for (const recipient of recipients) {
      const preferences = await notificationPreferenceRepository.getOrCreateDefaults(tenantId, recipient.id)

      if (preferences.emailEnabled) {
        await emailQueue.add({
          type: 'notification_broadcast',
          to: recipient.email,
          subject: input.title,
          text: input.message,
          html: `<p>${input.message}</p>`,
        })
      }

      if (preferences.pushEnabled && canAccessTier(tier, TIERS.GROWTH)) {
        await pushQueue.add({
          tenantId,
          userId: recipient.id,
          title: input.title,
          message: input.message,
          actionUrl: input.actionUrl,
        })
      }

      if (preferences.smsEnabled && canAccessTier(tier, TIERS.ENTERPRISE)) {
        await smsQueue.add({
          tenantId,
          userId: recipient.id,
          title: input.title,
          message: input.message,
        })
      }
    }

    try {
      getSocketServer().to(`tenant:${tenantId}`).emit('notification:new', response)
    } catch {
      // socket server not available, no-op
    }

    return response
  },

  async deliveryStats(tenantId: string) {
    return repo.getDeliveryStats(tenantId)
  },
}
