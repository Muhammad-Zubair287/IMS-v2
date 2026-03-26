import { Router } from 'express'
import { authenticate } from '@/middleware/authenticate'
import { authorize } from '@/middleware/authorize'
import { featureGuard } from '@/middleware/featureGuard'
import { validate } from '@/middleware/validate'
import { asyncHandler } from '@/utils/asyncHandler'
import { ROLES, FEATURES } from '@/constants'
import { goodsReceiptNoteController } from '@/modules/goodsReceiptNotes/goodsReceiptNote.controller'
import {
  listGoodsReceiptNotesSchema,
  verifyGoodsReceiptNoteSchema,
  rejectGoodsReceiptNoteSchema,
  archiveGoodsReceiptNoteSchema,
} from './goodsReceiptNote.schema'

const router = Router()

router.use(authenticate())
router.use(featureGuard(FEATURES.SUPPLIER_MANAGEMENT))

// List Goods Receipt Notes
router.get(
  '/',
  authorize([ROLES.ADMIN, ROLES.MANAGER, ROLES.STAFF]),
  validate(listGoodsReceiptNotesSchema, 'query'),
  asyncHandler(goodsReceiptNoteController.listGoodsReceiptNotes)
)

router.get(
  '/purchase-order/:poId',
  authorize([ROLES.ADMIN, ROLES.MANAGER, ROLES.STAFF]),
  asyncHandler(goodsReceiptNoteController.listByPurchaseOrder)
)

// Get Goods Receipt Note by ID
router.get(
  '/:grnId',
  authorize([ROLES.ADMIN, ROLES.MANAGER, ROLES.STAFF]),
  asyncHandler(goodsReceiptNoteController.getGoodsReceiptNote)
)

router.get(
  '/:grnId/pdf',
  authorize([ROLES.ADMIN, ROLES.MANAGER, ROLES.STAFF]),
  asyncHandler(goodsReceiptNoteController.getGoodsReceiptNotePdf)
)

// Verify Goods Receipt Note
router.post(
  '/:grnId/verify',
  authorize([ROLES.ADMIN, ROLES.MANAGER]),
  validate(verifyGoodsReceiptNoteSchema, 'body'),
  asyncHandler(goodsReceiptNoteController.verifyGoodsReceiptNote)
)

// Reject Goods Receipt Note
router.post(
  '/:grnId/reject',
  authorize([ROLES.ADMIN, ROLES.MANAGER]),
  validate(rejectGoodsReceiptNoteSchema, 'body'),
  asyncHandler(goodsReceiptNoteController.rejectGoodsReceiptNote)
)

// Archive Goods Receipt Note
router.post(
  '/:grnId/archive',
  authorize([ROLES.ADMIN, ROLES.MANAGER]),
  validate(archiveGoodsReceiptNoteSchema, 'body'),
  asyncHandler(goodsReceiptNoteController.archiveGoodsReceiptNote)
)

// Delete Goods Receipt Note
router.delete(
  '/:grnId',
  authorize([ROLES.ADMIN]),
  asyncHandler(goodsReceiptNoteController.deleteGoodsReceiptNote)
)

export default router
