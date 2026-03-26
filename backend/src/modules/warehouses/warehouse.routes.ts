import { Router } from 'express'
import { authenticate } from '@/middleware/authenticate'
import { authorize } from '@/middleware/authorize'
import { customFieldValidator } from '@/middleware/customFieldValidator'
import { validate } from '@/middleware/validate'
import { asyncHandler } from '@/utils/asyncHandler'
import { ROLES } from '@/constants'
import { createWarehouseSchema, updateWarehouseSchema, listWarehousesSchema } from './warehouse.schema'
import {
  listWarehouses,
  listWarehousesSimple,
  createWarehouse,
  getWarehouse,
  updateWarehouse,
} from './warehouse.controller'

const router = Router()

router.use(authenticate())

// GET /warehouses — paginated list with computed stats (all roles)
router.get('/', validate(listWarehousesSchema, 'query'), asyncHandler(listWarehouses))

// GET /warehouses/simple — id+name+code for dropdowns (all roles)
router.get('/simple', asyncHandler(listWarehousesSimple))

// POST /warehouses — create (admin + manager only)
router.post(
  '/',
  authorize([ROLES.ADMIN, ROLES.MANAGER]),
  validate(createWarehouseSchema),
  asyncHandler(customFieldValidator('warehouse')),
  asyncHandler(createWarehouse),
)

// GET /warehouses/:id
router.get('/:id', asyncHandler(getWarehouse))

// PUT /warehouses/:id — update (admin + manager only)
router.put(
  '/:id',
  authorize([ROLES.ADMIN, ROLES.MANAGER]),
  validate(updateWarehouseSchema),
  asyncHandler(customFieldValidator('warehouse')),
  asyncHandler(updateWarehouse),
)

export { router as warehouseRouter }
