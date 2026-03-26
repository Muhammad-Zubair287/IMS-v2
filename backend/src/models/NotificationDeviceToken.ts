import mongoose, { Document, Schema } from 'mongoose'

export interface INotificationDeviceToken extends Document {
  tenantId: string
  userId: string
  token: string
  platform: 'ios' | 'android' | 'web'
  createdAt: Date
  updatedAt: Date
}

const NotificationDeviceTokenSchema = new Schema<INotificationDeviceToken>(
  {
    tenantId: { type: String, required: true, index: true },
    userId: { type: String, required: true, index: true },
    token: { type: String, required: true },
    platform: {
      type: String,
      enum: ['ios', 'android', 'web'],
      required: true,
    },
  },
  {
    timestamps: true,
    collection: 'notification_device_tokens',
  },
)

NotificationDeviceTokenSchema.index({ tenantId: 1, userId: 1, token: 1 }, { unique: true })
NotificationDeviceTokenSchema.index({ tenantId: 1, token: 1 }, { unique: true })

export const NotificationDeviceToken = mongoose.model<INotificationDeviceToken>(
  'NotificationDeviceToken',
  NotificationDeviceTokenSchema,
)
