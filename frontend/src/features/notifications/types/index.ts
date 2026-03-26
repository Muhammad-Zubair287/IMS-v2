export interface NotificationResponse {
  id: string
  tenantId: string
  userId?: string
  type: string
  severity: string
  title: string
  message: string
  entityType?: string
  entityId?: string
  actionLabel?: string
  actionUrl?: string
  isRead: boolean
  readAt?: string
  isDismissed?: boolean
  dismissedAt?: string
  createdAt: string
}

export interface ListNotificationsParams {
  cursor?: string
  limit?: number
  unreadOnly?: boolean
  severity?: string
  type?: string
}

export interface PaginatedNotifications {
  notifications: NotificationResponse[]
  nextCursor?: string
  total: number
  unreadCount: number
}

export interface NotificationUnreadCountResponse {
  unreadCount: number
}

export interface NotificationPreferencesResponse {
  tenantId: string
  userId: string
  inAppEnabled: boolean
  emailEnabled: boolean
  pushEnabled: boolean
  smsEnabled: boolean
  mutedTypes: string[]
}

export interface UpdateNotificationPreferencesPayload {
  inAppEnabled?: boolean
  emailEnabled?: boolean
  pushEnabled?: boolean
  smsEnabled?: boolean
  mutedTypes?: string[]
}

export interface UpsertDeviceTokenPayload {
  token: string
  platform: 'ios' | 'android' | 'web'
}

export interface DeleteDeviceTokenPayload {
  token: string
}

export interface BroadcastNotificationPayload {
  type: string
  severity: string
  title: string
  message: string
  channels: Array<'inApp' | 'email' | 'push' | 'sms'>
  targetRoles?: string[]
  targetUserIds?: string[]
  actionLabel?: string
  actionUrl?: string
}

export interface NotificationDeliveryStatsResponse {
  tenantId: string
  totals: {
    total: number
    delivered: number
    failed: number
    pending: number
  }
  byChannel: Array<{
    channel: string
    total: number
    delivered: number
    failed: number
    pending: number
  }>
  bySeverity: Array<{
    severity: string
    total: number
  }>
}
