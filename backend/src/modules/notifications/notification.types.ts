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
  isDismissed: boolean
  dismissedAt?: string
  createdAt: string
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
