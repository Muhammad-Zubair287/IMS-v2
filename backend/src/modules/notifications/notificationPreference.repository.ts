import type { FilterQuery } from 'mongoose'
import { BaseRepository } from '@/repositories/BaseRepository'
import { NotificationPreferences } from '@/models'
import type { INotificationPreferences } from '@/models/NotificationPreference'

export class NotificationPreferenceRepository extends BaseRepository<INotificationPreferences> {
  constructor() {
    super(NotificationPreferences as any)
  }

  async getOrCreateDefaults(tenantId: string, userId: string): Promise<INotificationPreferences> {
    const existing = await this.findOne(tenantId, { userId } as FilterQuery<INotificationPreferences>)
    if (existing) return existing

    return this.create({
      tenantId,
      userId,
      inAppEnabled: true,
      emailEnabled: true,
      pushEnabled: false,
      smsEnabled: false,
      mutedTypes: [],
    } as any)
  }
}

export const notificationPreferenceRepository = new NotificationPreferenceRepository()
