import { getRedisClient } from '@/config/redis'
import { PO_STATUSES } from '@/models'
import { NOTIFICATION_SEVERITIES, NOTIFICATION_TYPES } from '@/models/Notification'
import mongoose from 'mongoose'
import { PurchaseOrderRepository } from '@/modules/purchaseOrders/purchaseOrder.repository'
import { NotificationRepository } from '@/modules/notifications/notification.repository'

const THROTTLE_SECONDS = 24 * 60 * 60
const purchaseOrderRepository = new PurchaseOrderRepository()
const notificationRepository = new NotificationRepository()

function buildThrottleKey(tenantId: string, productId: string, warehouseId: string): string {
  return `forecast:auto-reorder:${tenantId}:${productId}:${warehouseId}`
}

export async function shouldRunAutoReorder(
  tenantId: string,
  productId: string,
  warehouseId: string,
): Promise<boolean> {
  try {
    const redis = getRedisClient()
    const key = buildThrottleKey(tenantId, productId, warehouseId)
    const exists = await redis.exists(key)
    return exists !== 1
  } catch {
    return true
  }
}

export async function markAutoReorderRun(
  tenantId: string,
  productId: string,
  warehouseId: string,
): Promise<void> {
  try {
    const redis = getRedisClient()
    const key = buildThrottleKey(tenantId, productId, warehouseId)
    await redis.set(key, '1', 'EX', THROTTLE_SECONDS)
  } catch {
    // Fail open: throttle cache should not block workflows.
  }
}

export async function createAutoReorderDraftPo(
  tenantId: string,
  productId: string,
  warehouseId: string,
  quantity: number,
): Promise<{ purchaseOrderId: string; status: 'draft'; quantity: number }> {
  // Placeholder draft contract until purchase order module integration is wired.
  return {
    purchaseOrderId: `po-draft:${tenantId}:${warehouseId}:${productId}:${Date.now()}`,
    status: 'draft',
    quantity: Math.max(0, quantity),
  }
}

const OPEN_PO_STATUSES = [
  PO_STATUSES.DRAFT,
  PO_STATUSES.SUBMITTED,
  PO_STATUSES.APPROVED,
  PO_STATUSES.SENT,
  PO_STATUSES.ACKNOWLEDGED,
  PO_STATUSES.RECEIVING,
  PO_STATUSES.INVOICED,
] as const

export async function hasOpenPurchaseOrder(
  tenantId: string,
  productId: string,
  warehouseId: string,
): Promise<boolean> {
  try {
    if (mongoose.connection.readyState !== 1) {
      return false
    }

    const count = await purchaseOrderRepository.count(tenantId, {
      warehouseId,
      status: { $in: OPEN_PO_STATUSES },
      deletedAt: null,
      lines: {
        $elemMatch: {
          productId,
        },
      },
    } as Record<string, unknown>)

    return count > 0
  } catch {
    // Fail open if DB is unavailable.
    return false
  }
}

export async function dispatchAutoReorderNotification(input: {
  tenantId: string
  productId: string
  warehouseId: string
  quantity: number
  purchaseOrderId: string
}): Promise<void> {
  try {
    if (mongoose.connection.readyState !== 1) {
      return
    }

    await notificationRepository.create({
      tenantId: input.tenantId,
      userId: null,
      type: NOTIFICATION_TYPES.REORDER_POINT_REACHED,
      severity: NOTIFICATION_SEVERITIES.WARNING,
      title: 'Auto-reorder draft created',
      message: `Draft PO ${input.purchaseOrderId} created for product ${input.productId} (qty: ${input.quantity}).`,
      entityType: 'purchase_order',
      entityId: input.purchaseOrderId,
      actionLabel: 'Review PO',
      actionUrl: `/purchase-orders/${input.purchaseOrderId}`,
      metadata: {
        source: 'ai_forecasting',
        warehouseId: input.warehouseId,
      },
      isRead: false,
      isDismissed: false,
    } as never)
  } catch {
    // Best effort; notification failure should not block reorder workflow.
  }
}
