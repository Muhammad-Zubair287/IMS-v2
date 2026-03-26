import { Router } from 'express'
import { authenticate } from '@/middleware/authenticate'
import { authorize } from '@/middleware/authorize'
import { featureGuard } from '@/middleware/featureGuard'
import { asyncHandler } from '@/utils/asyncHandler'
import { validate } from '@/middleware/validate'
import { FEATURES, ROLES } from '@/constants'
import {
	getMobileStockTakeProgress,
	getMobileCatalogDelta,
	getMobileDashboard,
	getMobileMeta,
	getMobileNotifications,
	getMobileScan,
	getMobileSync,
	getMobileWarehousesMine,
	patchMobileStockTakeCount,
	postMobileAuthRefresh,
	postMobileDeviceToken,
	postMobileScanBatch,
	postMobileTransactionsBatch,
	pushMobileSync,
	deleteMobileDeviceToken,
} from './mobile.controller'
import {
	mobileDeleteDeviceTokenSchema,
	mobileScanBatchSchema,
	mobileScanParamsSchema,
	mobileStockTakeCountSchema,
	mobileStockTakeParamsSchema,
	mobileSyncPushSchema,
	mobileSyncQuerySchema,
	mobileTransactionsBatchSchema,
	mobileUpsertDeviceTokenSchema,
} from './mobile.schema'

const router = Router()

const mobileReadRoles = [ROLES.OWNER, ROLES.ADMIN, ROLES.MANAGER, ROLES.STAFF, ROLES.VIEWER]
const mobileWriteRoles = [ROLES.OWNER, ROLES.ADMIN, ROLES.MANAGER, ROLES.STAFF]

router.post('/auth/refresh', asyncHandler(postMobileAuthRefresh))

router.use(authenticate())

router.get('/meta', authorize(mobileReadRoles), asyncHandler(getMobileMeta))
router.get('/sync', authorize(mobileReadRoles), validate(mobileSyncQuerySchema, 'query'), asyncHandler(getMobileSync))
router.post('/sync/push', authorize(mobileWriteRoles), validate(mobileSyncPushSchema), asyncHandler(pushMobileSync))
router.get('/catalog/delta', authorize(mobileReadRoles), asyncHandler(getMobileCatalogDelta))
router.get('/dashboard', authorize(mobileReadRoles), asyncHandler(getMobileDashboard))
router.get('/warehouses/mine', authorize(mobileReadRoles), asyncHandler(getMobileWarehousesMine))
router.get('/notifications', authorize(mobileReadRoles), asyncHandler(getMobileNotifications))
router.post('/transactions/batch', authorize(mobileWriteRoles), validate(mobileTransactionsBatchSchema), asyncHandler(postMobileTransactionsBatch))
router.patch('/stock-take/:id/count', featureGuard(FEATURES.STOCK_TAKES), authorize(mobileWriteRoles), validate(mobileStockTakeCountSchema), asyncHandler(patchMobileStockTakeCount))
router.get('/stock-take/:id/progress', featureGuard(FEATURES.STOCK_TAKES), authorize(mobileReadRoles), validate(mobileStockTakeParamsSchema, 'params'), asyncHandler(getMobileStockTakeProgress))
router.post('/notifications/device-token', authorize(mobileWriteRoles), validate(mobileUpsertDeviceTokenSchema), asyncHandler(postMobileDeviceToken))
router.delete('/notifications/device-token', authorize(mobileWriteRoles), validate(mobileDeleteDeviceTokenSchema), asyncHandler(deleteMobileDeviceToken))
router.get('/products/scan/:barcode', authorize(mobileReadRoles), validate(mobileScanParamsSchema, 'params'), asyncHandler(getMobileScan))
router.post('/products/scan-batch', authorize(mobileReadRoles), validate(mobileScanBatchSchema), asyncHandler(postMobileScanBatch))

export { router as mobileRouter }
