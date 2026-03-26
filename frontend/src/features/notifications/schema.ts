import { z } from 'zod'

export const notificationPreferencesSchema = z.object({
  inAppEnabled: z.boolean(),
  emailEnabled: z.boolean(),
  pushEnabled: z.boolean(),
  smsEnabled: z.boolean(),
  mutedTypesInput: z.string().default(''),
})

export type NotificationPreferencesFormInput = z.input<typeof notificationPreferencesSchema>
export type NotificationPreferencesFormOutput = z.output<typeof notificationPreferencesSchema>

export const broadcastNotificationSchema = z.object({
  type: z.string().min(1, 'Type is required'),
  severity: z.enum(['info', 'warning', 'error', 'success']),
  title: z.string().min(3, 'Title must be at least 3 characters'),
  message: z.string().min(5, 'Message must be at least 5 characters'),
  actionLabel: z.string().optional(),
  actionUrl: z.string().url('Action URL must be a valid URL').optional().or(z.literal('')),
  channels: z.array(z.enum(['inApp', 'email', 'push', 'sms'])).min(1, 'Select at least one channel'),
})

export type BroadcastNotificationFormInput = z.input<typeof broadcastNotificationSchema>
export type BroadcastNotificationFormOutput = z.output<typeof broadcastNotificationSchema>
