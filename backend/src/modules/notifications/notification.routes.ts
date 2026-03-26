import { Router } from 'express'
import { authenticate } from '@/middleware/authenticate'
import { authorize } from '@/middleware/authorize'
import { asyncHandler } from '@/utils/asyncHandler'
import { validate } from '@/middleware/validate'
import { ROLES } from '@/constants'
import {
  broadcastNotificationSchema,
  deleteDeviceTokenSchema,
  listNotificationsSchema,
  notificationIdParamsSchema,
  updateNotificationPreferencesSchema,
  upsertDeviceTokenSchema,
} from './notification.schema'
import {
  broadcastNotification,
  deleteNotification,
  deleteNotificationDeviceToken,
  dismissNotification,
  getNotification,
  getNotificationDeliveryStats,
  getNotificationPreferences,
  getUnreadCount,
  listNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  updateNotificationPreferences,
  upsertNotificationDeviceToken,
} from './notification.controller'

const router = Router()

router.use(authenticate())

// GET /notifications
router.get('/', validate(listNotificationsSchema, 'query'), asyncHandler(listNotifications))

// GET /notifications/unread-count
router.get('/unread-count', asyncHandler(getUnreadCount))

// GET /notifications/preferences
router.get('/preferences', asyncHandler(getNotificationPreferences))

// PATCH /notifications/preferences
router.patch('/preferences', validate(updateNotificationPreferencesSchema), asyncHandler(updateNotificationPreferences))

// POST /notifications/device-token
router.post('/device-token', validate(upsertDeviceTokenSchema), asyncHandler(upsertNotificationDeviceToken))

// DELETE /notifications/device-token
router.delete('/device-token', validate(deleteDeviceTokenSchema), asyncHandler(deleteNotificationDeviceToken))

// POST /notifications/read-all
router.post('/read-all', asyncHandler(markAllNotificationsRead))

// POST /notifications/broadcast (Admin)
router.post('/broadcast', authorize([ROLES.ADMIN]), validate(broadcastNotificationSchema), asyncHandler(broadcastNotification))

// GET /notifications/admin/delivery-stats (Admin)
router.get('/admin/delivery-stats', authorize([ROLES.ADMIN]), asyncHandler(getNotificationDeliveryStats))

// GET /notifications/:id
router.get('/:id', validate(notificationIdParamsSchema, 'params'), asyncHandler(getNotification))

// PATCH /notifications/:id/read
router.patch('/:id/read', validate(notificationIdParamsSchema, 'params'), asyncHandler(markNotificationRead))

// PATCH /notifications/:id/dismiss
router.patch('/:id/dismiss', validate(notificationIdParamsSchema, 'params'), asyncHandler(dismissNotification))

// DELETE /notifications/:id
router.delete('/:id', validate(notificationIdParamsSchema, 'params'), asyncHandler(deleteNotification))

export { router as notificationRouter }
