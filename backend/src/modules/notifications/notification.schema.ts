import { z } from 'zod'

export const listNotificationsSchema = z.object({
  cursor: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(30),
  unreadOnly: z.coerce.boolean().optional(),
})

export const notificationIdParamsSchema = z.object({
  id: z.string().min(1),
})

export const updateNotificationPreferencesSchema = z.object({
  inAppEnabled: z.boolean().optional(),
  emailEnabled: z.boolean().optional(),
  pushEnabled: z.boolean().optional(),
  smsEnabled: z.boolean().optional(),
  mutedTypes: z.array(z.string().min(1)).max(100).optional(),
})

export const upsertDeviceTokenSchema = z.object({
  token: z.string().min(8).max(4096),
  platform: z.enum(['ios', 'android', 'web']),
})

export const deleteDeviceTokenSchema = z.object({
  token: z.string().min(8).max(4096),
})

export const broadcastNotificationSchema = z.object({
  type: z.string().min(1).max(100),
  severity: z.enum(['info', 'warning', 'critical']).default('info'),
  title: z.string().min(1).max(200),
  message: z.string().min(1).max(2000),
  entityType: z.string().max(100).optional(),
  entityId: z.string().max(100).optional(),
  actionLabel: z.string().max(100).optional(),
  actionUrl: z.string().max(500).optional(),
})

export type ListNotificationsInput = z.infer<typeof listNotificationsSchema>
export type UpdateNotificationPreferencesInput = z.infer<typeof updateNotificationPreferencesSchema>
export type UpsertDeviceTokenInput = z.infer<typeof upsertDeviceTokenSchema>
export type DeleteDeviceTokenInput = z.infer<typeof deleteDeviceTokenSchema>
export type BroadcastNotificationInput = z.infer<typeof broadcastNotificationSchema>
