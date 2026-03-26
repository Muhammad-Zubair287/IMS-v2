import type { FilterQuery } from 'mongoose'
import { BaseRepository } from '@/repositories/BaseRepository'
import { User } from '@/models'
import type { IUser } from '@/models/User'

export interface NotificationTargetUser {
  id: string
  email: string
}

export class NotificationTargetRepository extends BaseRepository<IUser> {
  constructor() {
    super(User as any)
  }

  async listActiveRecipients(tenantId: string): Promise<NotificationTargetUser[]> {
    const users = await this.find(
      tenantId,
      {
        deletedAt: { $exists: false },
        status: 'active',
      } as FilterQuery<IUser>,
      { sort: { _id: 1 }, limit: 5000 },
      {
        _id: 1,
        email: 1,
      },
    )

    return users
      .filter((user) => !!user.email)
      .map((user) => ({
        id: String(user._id),
        email: String(user.email),
      }))
  }
}

export const notificationTargetRepository = new NotificationTargetRepository()
