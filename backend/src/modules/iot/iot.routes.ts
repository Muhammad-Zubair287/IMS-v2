import { Router } from 'express'

import { FEATURES, ROLES } from '@/constants'
import { authenticate } from '@/middleware/authenticate'
import { authenticateOrApiKey, scopeGuard } from '@/middleware/api-key-auth'
import { authorize } from '@/middleware/authorize'
import { featureGuard } from '@/middleware/featureGuard'
import { validate } from '@/middleware/validate'
import { asyncHandler } from '@/utils/asyncHandler'

import { iotController } from './iot.controller'
import {
  alertIdParamsSchema,
  alertsHistoryQuerySchema,
  acknowledgeAlertSchema,
  createDeviceSchema,
  createEpcMappingSchema,
  deviceIdParamsSchema,
  epcParamsSchema,
  latestReadingsQuerySchema,
  listDevicesSchema,
  readingsHistoryQuerySchema,
  readingsQuerySchema,
  setDeviceIntervalSchema,
  updateDeviceSchema,
  warehouseIdParamsSchema,
  warehouseReadingsQuerySchema,
} from './iot.schema'

const router = Router()

router.use(authenticateOrApiKey(authenticate()))
router.use(featureGuard(FEATURES.IOT))

router.get(
  '/devices',
  scopeGuard(['inventory:read']),
  authorize([ROLES.ADMIN, ROLES.MANAGER]),
  validate(listDevicesSchema, 'query'),
  asyncHandler(iotController.listDevices.bind(iotController)),
)

router.get(
  '/devices/:id',
  scopeGuard(['inventory:read']),
  authorize([ROLES.ADMIN, ROLES.MANAGER]),
  validate(deviceIdParamsSchema, 'params'),
  asyncHandler(iotController.getDeviceById.bind(iotController)),
)

router.post(
  '/devices',
  scopeGuard(['inventory:write']),
  authorize([ROLES.ADMIN]),
  validate(createDeviceSchema),
  asyncHandler(iotController.createDevice.bind(iotController)),
)

router.patch(
  '/devices/:id',
  scopeGuard(['inventory:write']),
  authorize([ROLES.ADMIN]),
  validate(deviceIdParamsSchema, 'params'),
  validate(updateDeviceSchema),
  asyncHandler(iotController.updateDevice.bind(iotController)),
)

router.delete(
  '/devices/:id',
  scopeGuard(['inventory:write']),
  authorize([ROLES.ADMIN]),
  validate(deviceIdParamsSchema, 'params'),
  asyncHandler(iotController.decommissionDevice.bind(iotController)),
)

router.patch(
  '/devices/:id/restart',
  scopeGuard(['inventory:write']),
  authorize([ROLES.ADMIN]),
  validate(deviceIdParamsSchema, 'params'),
  asyncHandler(iotController.restartDevice.bind(iotController)),
)

router.patch(
  '/devices/:id/interval',
  scopeGuard(['inventory:write']),
  authorize([ROLES.ADMIN]),
  validate(deviceIdParamsSchema, 'params'),
  validate(setDeviceIntervalSchema),
  asyncHandler(iotController.setDeviceInterval.bind(iotController)),
)

router.get(
  '/readings/recent',
  scopeGuard(['inventory:read']),
  authorize([ROLES.ADMIN, ROLES.MANAGER]),
  validate(readingsQuerySchema, 'query'),
  asyncHandler(iotController.getRecentReadings.bind(iotController)),
)

router.get(
  '/readings/latest',
  scopeGuard(['inventory:read']),
  authorize([ROLES.ADMIN, ROLES.MANAGER]),
  validate(latestReadingsQuerySchema, 'query'),
  asyncHandler(iotController.getLatestReadings.bind(iotController)),
)

router.get(
  '/readings/warehouse/:warehouseId',
  scopeGuard(['inventory:read']),
  authorize([ROLES.ADMIN, ROLES.MANAGER]),
  validate(warehouseIdParamsSchema, 'params'),
  validate(warehouseReadingsQuerySchema, 'query'),
  asyncHandler(iotController.getWarehouseReadings.bind(iotController)),
)

router.get(
  '/readings/history',
  scopeGuard(['inventory:read']),
  authorize([ROLES.ADMIN, ROLES.MANAGER]),
  validate(readingsHistoryQuerySchema, 'query'),
  asyncHandler(iotController.getReadingsHistory.bind(iotController)),
)

router.post(
  '/rfid/mappings',
  scopeGuard(['inventory:write']),
  authorize([ROLES.ADMIN]),
  validate(createEpcMappingSchema),
  asyncHandler(iotController.createEpcMapping.bind(iotController)),
)

router.get(
  '/rfid/mappings/:epc',
  scopeGuard(['inventory:read']),
  authorize([ROLES.ADMIN, ROLES.MANAGER]),
  validate(epcParamsSchema, 'params'),
  asyncHandler(iotController.getEpcMapping.bind(iotController)),
)

router.delete(
  '/rfid/mappings/:epc',
  scopeGuard(['inventory:write']),
  authorize([ROLES.ADMIN]),
  validate(epcParamsSchema, 'params'),
  asyncHandler(iotController.deleteEpcMapping.bind(iotController)),
)

router.get(
  '/rfid/unmapped',
  scopeGuard(['inventory:read']),
  authorize([ROLES.ADMIN, ROLES.MANAGER]),
  asyncHandler(iotController.listUnmappedRfid.bind(iotController)),
)

router.post(
  '/rfid/unmapped/map',
  scopeGuard(['inventory:write']),
  authorize([ROLES.ADMIN]),
  validate(createEpcMappingSchema),
  asyncHandler(iotController.mapUnmappedRfid.bind(iotController)),
)

router.get(
  '/alerts',
  scopeGuard(['inventory:read']),
  authorize([ROLES.ADMIN, ROLES.MANAGER]),
  asyncHandler(iotController.listAlerts.bind(iotController)),
)

router.get(
  '/alerts/history',
  scopeGuard(['inventory:read']),
  authorize([ROLES.ADMIN, ROLES.MANAGER]),
  validate(alertsHistoryQuerySchema, 'query'),
  asyncHandler(iotController.listAlertHistory.bind(iotController)),
)

router.post(
  '/alerts/:id/acknowledge',
  scopeGuard(['inventory:write']),
  authorize([ROLES.ADMIN, ROLES.MANAGER]),
  validate(alertIdParamsSchema, 'params'),
  validate(acknowledgeAlertSchema),
  asyncHandler(iotController.acknowledgeAlert.bind(iotController)),
)

export default router
