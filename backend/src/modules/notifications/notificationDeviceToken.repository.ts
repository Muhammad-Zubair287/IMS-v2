import type { FilterQuery } from 'mongoose'
import { BaseRepository } from '@/repositories/BaseRepository'
import { NotificationDeviceToken } from '@/models'
import type { INotificationDeviceToken } from '@/models/NotificationDeviceToken'

export class NotificationDeviceTokenRepository extends BaseRepository<INotificationDeviceToken> {
  constructor() {
    super(NotificationDeviceToken as any)
  }

  async findByToken(tenantId: string, token: string): Promise<INotificationDeviceToken | null> {
    return this.findOne(tenantId, { token } as FilterQuery<INotificationDeviceToken>)
  }

  async deleteByToken(tenantId: string, userId: string, token: string): Promise<boolean> {
    const result = await (NotificationDeviceToken as any).deleteOne({ tenantId, userId, token })
    return result.deletedCount === 1
  }
}

export const notificationDeviceTokenRepository = new NotificationDeviceTokenRepository()
