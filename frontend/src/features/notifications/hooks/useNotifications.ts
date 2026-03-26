import { useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { notificationApi } from '../api/notificationApi'
import { useNotificationStore } from '@/store/notificationStore'
import { getDashboardSocket } from '@/lib/socket'
import type {
  BroadcastNotificationPayload,
  DeleteDeviceTokenPayload,
  ListNotificationsParams,
  UpdateNotificationPreferencesPayload,
  UpsertDeviceTokenPayload,
} from '../types'

export function useNotifications(params?: ListNotificationsParams) {
  const setUnreadCount = useNotificationStore((s) => s.setUnreadCount)

  return useQuery({
    queryKey: ['notifications', params],
    queryFn: async () => {
      const result = await notificationApi.list(params)
      setUnreadCount(result.unreadCount)
      return result
    },
    staleTime: 60 * 1_000,
    retry: 1,
  })
}

export function useUnreadCount(enabled = true, refetchIntervalMs?: number) {
  const setUnreadCount = useNotificationStore((s) => s.setUnreadCount)

  return useQuery({
    queryKey: ['notifications', 'unreadCount'],
    queryFn: async () => {
      const result = await notificationApi.getUnreadCount()
      setUnreadCount(result.unreadCount)
      return result
    },
    enabled,
    staleTime: 60 * 1_000,
    refetchInterval: refetchIntervalMs,
    retry: 1,
  })
}

export function useNotification(id?: string) {
  return useQuery({
    queryKey: ['notifications', 'detail', id],
    queryFn: () => notificationApi.getById(id as string),
    enabled: Boolean(id),
    staleTime: 60 * 1_000,
    retry: 1,
  })
}

export function useMarkNotificationRead() {
  const queryClient = useQueryClient()
  const setUnreadCount = useNotificationStore((s) => s.setUnreadCount)
  return useMutation({
    mutationFn: (id: string) => notificationApi.markRead(id),
    onSuccess: async () => {
      const unread = await notificationApi.getUnreadCount()
      setUnreadCount(unread.unreadCount)
      queryClient.invalidateQueries({ queryKey: ['notifications'] })
    },
  })
}

export function useMarkAllNotificationsRead() {
  const queryClient = useQueryClient()
  const setUnreadCount = useNotificationStore((s) => s.setUnreadCount)
  return useMutation({
    mutationFn: () => notificationApi.markAllRead(),
    onSuccess: () => {
      setUnreadCount(0)
      queryClient.invalidateQueries({ queryKey: ['notifications'] })
    },
  })
}

export function useDismissNotification() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => notificationApi.dismiss(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] })
    },
  })
}

export function useDeleteNotification() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => notificationApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] })
    },
  })
}

export function useNotificationPreferences(enabled = true) {
  return useQuery({
    queryKey: ['notifications', 'preferences'],
    queryFn: () => notificationApi.getPreferences(),
    enabled,
    staleTime: 60 * 1_000,
    retry: 1,
  })
}

export function useUpdateNotificationPreferences() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: UpdateNotificationPreferencesPayload) => notificationApi.updatePreferences(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications', 'preferences'] })
    },
  })
}

export function useRegisterDeviceToken() {
  return useMutation({
    mutationFn: (payload: UpsertDeviceTokenPayload) => notificationApi.registerDeviceToken(payload),
  })
}

export function useUnregisterDeviceToken() {
  return useMutation({
    mutationFn: (payload: DeleteDeviceTokenPayload) => notificationApi.unregisterDeviceToken(payload),
  })
}

export function useNotificationBroadcast() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: BroadcastNotificationPayload) => notificationApi.broadcast(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] })
    },
  })
}

export function useNotificationDeliveryStats(enabled = true) {
  return useQuery({
    queryKey: ['notifications', 'deliveryStats'],
    queryFn: () => notificationApi.getDeliveryStats(),
    enabled,
    staleTime: 60 * 1_000,
    retry: 1,
  })
}

export function useNotificationsRealtimeSync(accessToken?: string | null, tenantId?: string) {
  const queryClient = useQueryClient()

  useEffect(() => {
    if (!accessToken || !tenantId) return

    const socket = getDashboardSocket(accessToken, tenantId)

    const sync = () => {
      void queryClient.invalidateQueries({ queryKey: ['notifications'] })
      void queryClient.invalidateQueries({ queryKey: ['notifications', 'unreadCount'] })
    }

    socket.on('notification:new', sync)
    socket.on('notification:updated', sync)

    return () => {
      socket.off('notification:new', sync)
      socket.off('notification:updated', sync)
    }
  }, [accessToken, tenantId, queryClient])
}
