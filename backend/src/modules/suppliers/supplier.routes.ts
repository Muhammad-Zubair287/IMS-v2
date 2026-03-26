import { Router } from 'express'
import { authenticate } from '@/middleware/authenticate'
import { authorize } from '@/middleware/authorize'
import { featureGuard } from '@/middleware/featureGuard'
import { validate } from '@/middleware/validate'
import { customFieldValidator } from '@/middleware/customFieldValidator'
import { asyncHandler } from '@/utils/asyncHandler'
import { ROLES, FEATURES } from '@/constants'
import { createSupplierSchema, updateSupplierSchema, listSuppliersSchema } from './supplier.schema'
import { listSuppliers, createSupplier, getSupplier, updateSupplier, approveSupplier, blacklistSupplier, unblacklistSupplier } from './supplier.controller'

const router = Router()

router.use(authenticate())
router.use(featureGuard(FEATURES.SUPPLIER_MANAGEMENT))

// GET /suppliers
router.get('/', validate(listSuppliersSchema, 'query'), asyncHandler(listSuppliers))

// POST /suppliers
router.post(
	'/',
	authorize([ROLES.ADMIN, ROLES.MANAGER]),
	validate(createSupplierSchema),
	asyncHandler(customFieldValidator('supplier')),
	asyncHandler(createSupplier),
)

// GET /suppliers/:id
router.get('/:id', asyncHandler(getSupplier))

// PUT /suppliers/:id
router.put(
	'/:id',
	authorize([ROLES.ADMIN, ROLES.MANAGER]),
	validate(updateSupplierSchema),
	asyncHandler(customFieldValidator('supplier')),
	asyncHandler(updateSupplier),
)

// POST /suppliers/:id/approve — Approve supplier (Admin only)
router.post('/:id/approve', authorize([ROLES.ADMIN]), asyncHandler(approveSupplier))

// POST /suppliers/:id/blacklist — Blacklist supplier (Admin only)
router.post('/:id/blacklist', authorize([ROLES.ADMIN]), asyncHandler(blacklistSupplier))

// POST /suppliers/:id/unblacklist — Unblacklist supplier (Admin only)
router.post('/:id/unblacklist', authorize([ROLES.ADMIN]), asyncHandler(unblacklistSupplier))

export { router as supplierRouter }
