/// <reference path="../../types/express.d.ts" />
import type { Request, Response } from 'express'
import { notificationService } from './notification.service'
import { sendSuccess } from '@/utils/apiResponse'
import type {
  BroadcastNotificationInput,
  DeleteDeviceTokenInput,
  ListNotificationsInput,
  UpdateNotificationPreferencesInput,
  UpsertDeviceTokenInput,
} from './notification.schema'

export const listNotifications = async (req: Request, res: Response): Promise<void> => {
  const query = req.query as unknown as ListNotificationsInput
  const tenantId = req.user!.tenantId
  const userId = req.user!.sub
  const result = await notificationService.list(tenantId, userId, query)
  sendSuccess(res, result.notifications, 200, {
    cursor: result.nextCursor,
    total: result.total,
    unreadCount: result.unreadCount,
  } as any)
}

export const markNotificationRead = async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.user!.tenantId
  const { id } = req.params
  const notification = await notificationService.markRead(tenantId, id)
  sendSuccess(res, notification)
}

export const getNotification = async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.user!.tenantId
  const { id } = req.params
  const notification = await notificationService.getById(tenantId, id)
  sendSuccess(res, notification)
}

export const getUnreadCount = async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.user!.tenantId
  const userId = req.user!.sub
  const unreadCount = await notificationService.getUnreadCount(tenantId, userId)
  sendSuccess(res, { unreadCount })
}

export const markAllNotificationsRead = async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.user!.tenantId
  const userId = req.user!.sub
  await notificationService.markAllRead(tenantId, userId)
  sendSuccess(res, { success: true })
}

export const dismissNotification = async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.user!.tenantId
  const { id } = req.params
  const notification = await notificationService.dismiss(tenantId, id)
  sendSuccess(res, notification)
}

export const deleteNotification = async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.user!.tenantId
  const { id } = req.params
  await notificationService.delete(tenantId, id)
  sendSuccess(res, { success: true })
}

export const getNotificationPreferences = async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.user!.tenantId
  const userId = req.user!.sub
  const preferences = await notificationService.getPreferences(tenantId, userId)
  sendSuccess(res, preferences)
}

export const updateNotificationPreferences = async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.user!.tenantId
  const userId = req.user!.sub
  const input = req.body as UpdateNotificationPreferencesInput
  const preferences = await notificationService.updatePreferences(tenantId, userId, input, req.user!.tier)
  sendSuccess(res, preferences)
}

export const upsertNotificationDeviceToken = async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.user!.tenantId
  const userId = req.user!.sub
  const input = req.body as UpsertDeviceTokenInput
  const token = await notificationService.upsertDeviceToken(tenantId, userId, input, req.user!.tier)
  sendSuccess(res, token)
}

export const deleteNotificationDeviceToken = async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.user!.tenantId
  const userId = req.user!.sub
  const input = req.body as DeleteDeviceTokenInput
  await notificationService.deleteDeviceToken(tenantId, userId, input.token, req.user!.tier)
  sendSuccess(res, { success: true })
}

export const broadcastNotification = async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.user!.tenantId
  const input = req.body as BroadcastNotificationInput
  const notification = await notificationService.broadcast(tenantId, input, req.user!.tier)
  sendSuccess(res, notification, 201)
}

export const getNotificationDeliveryStats = async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.user!.tenantId
  const stats = await notificationService.deliveryStats(tenantId)
  sendSuccess(res, stats)
}
