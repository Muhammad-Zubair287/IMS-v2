import { Router } from 'express'
import { authenticate } from '@/middleware/authenticate'
import { authorize } from '@/middleware/authorize'
import { featureGuard } from '@/middleware/featureGuard'
import { validate } from '@/middleware/validate'
import { asyncHandler } from '@/utils/asyncHandler'
import { ROLES, FEATURES } from '@/constants'
import { purchaseOrderController } from '@/modules/purchaseOrders/purchaseOrder.controller'
import {
  createPurchaseOrderSchema,
  updatePurchaseOrderSchema,
  listPurchaseOrdersSchema,
  submitPurchaseOrderSchema,
  approvePurchaseOrderSchema,
  rejectPurchaseOrderSchema,
  sendPurchaseOrderSchema,
  acknowledgePurchaseOrderSchema,
  receivePurchaseOrderSchema,
  markInvoicedSchema,
  markPaidSchema,
  cancelPurchaseOrderSchema,
} from './purchaseOrder.schema'

const router = Router()

router.use(authenticate())
router.use(featureGuard(FEATURES.SUPPLIER_MANAGEMENT))

// List Purchase Orders
router.get(
  '/',
  authorize([ROLES.ADMIN, ROLES.MANAGER, ROLES.STAFF]),
  validate(listPurchaseOrdersSchema, 'query'),
  asyncHandler(purchaseOrderController.listPurchaseOrders)
)

router.get(
  '/overdue',
  authorize([ROLES.ADMIN, ROLES.MANAGER, ROLES.STAFF]),
  asyncHandler(purchaseOrderController.listOverduePurchaseOrders)
)

// Create Purchase Order
router.post(
  '/',
  authorize([ROLES.ADMIN, ROLES.MANAGER]),
  validate(createPurchaseOrderSchema, 'body'),
  asyncHandler(purchaseOrderController.createPurchaseOrder)
)

// Get Purchase Order by ID
router.get(
  '/:poId',
  authorize([ROLES.ADMIN, ROLES.MANAGER, ROLES.STAFF]),
  asyncHandler(purchaseOrderController.getPurchaseOrder)
)

// Update Purchase Order
router.patch(
  '/:poId',
  authorize([ROLES.ADMIN, ROLES.MANAGER]),
  validate(updatePurchaseOrderSchema, 'body'),
  asyncHandler(purchaseOrderController.updatePurchaseOrder)
)

// Submit Purchase Order for Approval
router.post(
  '/:poId/submit',
  authorize([ROLES.ADMIN, ROLES.MANAGER]),
  validate(submitPurchaseOrderSchema, 'body'),
  asyncHandler(purchaseOrderController.submitPurchaseOrder)
)

// Approve Purchase Order
router.post(
  '/:poId/approve',
  authorize([ROLES.ADMIN]),
  validate(approvePurchaseOrderSchema, 'body'),
  asyncHandler(purchaseOrderController.approvePurchaseOrder)
)

// Reject Purchase Order
router.post(
  '/:poId/reject',
  authorize([ROLES.ADMIN]),
  validate(rejectPurchaseOrderSchema, 'body'),
  asyncHandler(purchaseOrderController.rejectPurchaseOrder)
)

// Send Purchase Order
router.post(
  '/:poId/send',
  authorize([ROLES.ADMIN, ROLES.MANAGER]),
  validate(sendPurchaseOrderSchema, 'body'),
  asyncHandler(purchaseOrderController.sendPurchaseOrder)
)

// Acknowledge Purchase Order
router.post(
  '/:poId/acknowledge',
  authorize([ROLES.ADMIN, ROLES.MANAGER, ROLES.STAFF]),
  validate(acknowledgePurchaseOrderSchema, 'body'),
  asyncHandler(purchaseOrderController.acknowledgePurchaseOrder)
)

// Receive Goods (Create GRN)
router.post(
  '/:poId/receive',
  authorize([ROLES.ADMIN, ROLES.MANAGER, ROLES.STAFF]),
  validate(receivePurchaseOrderSchema, 'body'),
  asyncHandler(purchaseOrderController.receiveGoods)
)

router.post(
  '/:poId/duplicate',
  authorize([ROLES.ADMIN, ROLES.MANAGER]),
  asyncHandler(purchaseOrderController.duplicatePurchaseOrder)
)

router.get(
  '/:poId/pdf',
  authorize([ROLES.ADMIN, ROLES.MANAGER, ROLES.STAFF]),
  asyncHandler(purchaseOrderController.getPurchaseOrderPdf)
)

// Mark as Invoiced
router.post(
  '/:poId/mark-invoiced',
  authorize([ROLES.ADMIN, ROLES.MANAGER]),
  validate(markInvoicedSchema, 'body'),
  asyncHandler(purchaseOrderController.markInvoiced)
)

// Mark as Paid
router.post(
  '/:poId/mark-paid',
  authorize([ROLES.ADMIN]),
  validate(markPaidSchema, 'body'),
  asyncHandler(purchaseOrderController.markPaid)
)

// Cancel Purchase Order
router.post(
  '/:poId/cancel',
  authorize([ROLES.ADMIN, ROLES.MANAGER]),
  validate(cancelPurchaseOrderSchema, 'body'),
  asyncHandler(purchaseOrderController.cancelPurchaseOrder)
)

// Delete Purchase Order
router.delete(
  '/:poId',
  authorize([ROLES.ADMIN]),
  asyncHandler(purchaseOrderController.deletePurchaseOrder)
)

export default router
