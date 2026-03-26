import type { FilterQuery, QueryOptions } from 'mongoose'
import { BaseRepository } from '@/repositories/BaseRepository'
import { Notification } from '@/models'
import type { INotification } from '@/models/Notification'

export class NotificationRepository extends BaseRepository<INotification> {
  constructor() {
    super(Notification as any)
  }

  async listForUser(
    tenantId: string,
    userId: string,
    opts: { cursor?: string; limit: number; unreadOnly?: boolean },
  ): Promise<{ notifications: INotification[]; nextCursor: string | undefined; total: number }> {
    const baseFilter: FilterQuery<INotification> = {
      $or: [{ userId }, { userId: null }, { userId: undefined }],
      isDismissed: false,
    } as FilterQuery<INotification>

    if (opts.unreadOnly) baseFilter.isRead = false

    const paginatedFilter: FilterQuery<INotification> = { ...baseFilter }
    if (opts.cursor) {
      paginatedFilter._id = { $lt: opts.cursor } as FilterQuery<INotification>['_id']
    }

    const options: QueryOptions = { sort: { _id: -1 }, limit: opts.limit + 1 }

    const [notifications, total] = await Promise.all([
      this.find(tenantId, paginatedFilter, options),
      this.count(tenantId, baseFilter),
    ])

    const hasMore = notifications.length > opts.limit
    const items = hasMore ? notifications.slice(0, opts.limit) : notifications

    return {
      notifications: items,
      nextCursor: hasMore ? String(items[items.length - 1]._id) : undefined,
      total,
    }
  }

  async countUnread(tenantId: string, userId: string): Promise<number> {
    return this.count(tenantId, {
      isRead: false,
      $or: [{ userId }, { userId: null }],
    } as FilterQuery<INotification>)
  }

  async markRead(tenantId: string, notificationId: string): Promise<INotification | null> {
    return this.updateById(tenantId, notificationId, {
      $set: { isRead: true, readAt: new Date() },
    })
  }

  async dismiss(tenantId: string, notificationId: string): Promise<INotification | null> {
    return this.updateById(tenantId, notificationId, {
      $set: { isDismissed: true, dismissedAt: new Date() },
    })
  }

  async deleteById(tenantId: string, notificationId: string): Promise<boolean> {
    return this.hardDelete(tenantId, notificationId)
  }

  async markAllRead(tenantId: string, userId: string): Promise<void> {
    await (Notification as any).updateMany(
      {
        tenantId,
        isRead: false,
        $or: [{ userId }, { userId: null }],
      },
      { $set: { isRead: true, readAt: new Date() } },
    )
  }

  async createBroadcast(
    tenantId: string,
    payload: Pick<INotification, 'type' | 'severity' | 'title' | 'message' | 'entityType' | 'entityId' | 'actionLabel' | 'actionUrl'>,
  ): Promise<INotification> {
    return this.create({
      tenantId,
      userId: null,
      ...payload,
      isRead: false,
      isDismissed: false,
    } as any)
  }

  async getDeliveryStats(tenantId: string): Promise<{
    total: number
    unread: number
    dismissed: number
    critical: number
  }> {
    const [total, unread, dismissed, critical] = await Promise.all([
      this.count(tenantId, {}),
      this.count(tenantId, { isRead: false } as FilterQuery<INotification>),
      this.count(tenantId, { isDismissed: true } as FilterQuery<INotification>),
      this.count(tenantId, { severity: 'critical' } as FilterQuery<INotification>),
    ])

    return { total, unread, dismissed, critical }
  }
}
