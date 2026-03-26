import mongoose, { Document, Schema } from 'mongoose'

export interface INotificationPreferences extends Document {
  tenantId: string
  userId: string
  inAppEnabled: boolean
  emailEnabled: boolean
  pushEnabled: boolean
  smsEnabled: boolean
  mutedTypes: string[]
  createdAt: Date
  updatedAt: Date
}

const NotificationPreferencesSchema = new Schema<INotificationPreferences>(
  {
    tenantId: { type: String, required: true, index: true },
    userId: { type: String, required: true, index: true },
    inAppEnabled: { type: Boolean, default: true },
    emailEnabled: { type: Boolean, default: true },
    pushEnabled: { type: Boolean, default: false },
    smsEnabled: { type: Boolean, default: false },
    mutedTypes: { type: [String], default: [] },
  },
  {
    timestamps: true,
    collection: 'notification_preferences',
  },
)

NotificationPreferencesSchema.index({ tenantId: 1, userId: 1 }, { unique: true })

export const NotificationPreferences = mongoose.model<INotificationPreferences>(
  'NotificationPreferences',
  NotificationPreferencesSchema,
)
