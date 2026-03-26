import apiClient from '@/lib/axios'
import { NOTIFICATION_ENDPOINTS } from '@/constants/endpoints'
import type {
  BroadcastNotificationPayload,
  DeleteDeviceTokenPayload,
  ListNotificationsParams,
  NotificationDeliveryStatsResponse,
  NotificationPreferencesResponse,
  NotificationResponse,
  NotificationUnreadCountResponse,
  PaginatedNotifications,
  UpdateNotificationPreferencesPayload,
  UpsertDeviceTokenPayload,
} from '../types'

export const notificationApi = {
  list: async (params?: ListNotificationsParams): Promise<PaginatedNotifications> => {
    const { data } = await apiClient.get<{
      success: true
      data: NotificationResponse[]
      meta: { cursor?: string; total: number; unreadCount?: number }
    }>(NOTIFICATION_ENDPOINTS.LIST, { params })
    return {
      notifications: data.data,
      nextCursor: data.meta?.cursor,
      total: data.meta?.total ?? 0,
      unreadCount: (data.meta as any)?.unreadCount ?? 0,
    }
  },

  markRead: async (id: string): Promise<NotificationResponse> => {
    const { data } = await apiClient.patch<{ success: true; data: NotificationResponse }>(
      NOTIFICATION_ENDPOINTS.READ(id),
    )
    return data.data
  },

  getById: async (id: string): Promise<NotificationResponse> => {
    const { data } = await apiClient.get<{ success: true; data: NotificationResponse }>(
      NOTIFICATION_ENDPOINTS.DETAIL(id),
    )
    return data.data
  },

  getUnreadCount: async (): Promise<NotificationUnreadCountResponse> => {
    const { data } = await apiClient.get<{ success: true; data: NotificationUnreadCountResponse }>(
      NOTIFICATION_ENDPOINTS.UNREAD_COUNT,
    )
    return data.data
  },

  markAllRead: async (): Promise<void> => {
    await apiClient.post(NOTIFICATION_ENDPOINTS.READ_ALL)
  },

  dismiss: async (id: string): Promise<NotificationResponse> => {
    const { data } = await apiClient.patch<{ success: true; data: NotificationResponse }>(
      NOTIFICATION_ENDPOINTS.DISMISS(id),
    )
    return data.data
  },

  delete: async (id: string): Promise<void> => {
    await apiClient.delete(NOTIFICATION_ENDPOINTS.DELETE(id))
  },

  getPreferences: async (): Promise<NotificationPreferencesResponse> => {
    const { data } = await apiClient.get<{ success: true; data: NotificationPreferencesResponse }>(
      NOTIFICATION_ENDPOINTS.PREFERENCES,
    )
    return data.data
  },

  updatePreferences: async (
    payload: UpdateNotificationPreferencesPayload,
  ): Promise<NotificationPreferencesResponse> => {
    const { data } = await apiClient.patch<{ success: true; data: NotificationPreferencesResponse }>(
      NOTIFICATION_ENDPOINTS.PREFERENCES,
      payload,
    )
    return data.data
  },

  registerDeviceToken: async (payload: UpsertDeviceTokenPayload): Promise<void> => {
    await apiClient.post(NOTIFICATION_ENDPOINTS.DEVICE_TOKEN, payload)
  },

  unregisterDeviceToken: async (payload: DeleteDeviceTokenPayload): Promise<void> => {
    await apiClient.delete(NOTIFICATION_ENDPOINTS.DEVICE_TOKEN, { data: payload })
  },

  broadcast: async (payload: BroadcastNotificationPayload): Promise<NotificationResponse> => {
    const { data } = await apiClient.post<{ success: true; data: NotificationResponse }>(
      NOTIFICATION_ENDPOINTS.BROADCAST,
      payload,
    )
    return data.data
  },

  getDeliveryStats: async (): Promise<NotificationDeliveryStatsResponse> => {
    const { data } = await apiClient.get<{ success: true; data: NotificationDeliveryStatsResponse }>(
      NOTIFICATION_ENDPOINTS.DELIVERY_STATS,
    )
    return data.data
  },
}
