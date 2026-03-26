import { Router } from 'express'
import { authenticate } from '@/middleware/authenticate'
import { authorize } from '@/middleware/authorize'
import { validate } from '@/middleware/validate'
import { customFieldValidator } from '@/middleware/customFieldValidator'
import { asyncHandler } from '@/utils/asyncHandler'
import { ROLES } from '@/constants'
import { createProductSchema, updateProductSchema, listProductsSchema } from './product.schema'
import {
  listProducts,
  createProduct,
  getProduct,
  updateProduct,
  deleteProduct,
  getLowStockProducts,
  getOutOfStockProducts,
} from './product.controller'

const router = Router()

// All product routes require authentication
router.use(authenticate())

// GET /products — list with filters & cursor pagination (all roles)
router.get(
  '/',
  validate(listProductsSchema, 'query'),
  asyncHandler(listProducts),
)

// GET /products/low-stock — low stock products (all roles)
router.get('/low-stock', asyncHandler(getLowStockProducts))

// GET /products/out-of-stock — out of stock products (all roles)
router.get('/out-of-stock', asyncHandler(getOutOfStockProducts))

// POST /products — create product (admin + manager only)
router.post(
  '/',
  authorize([ROLES.ADMIN, ROLES.MANAGER]),
  validate(createProductSchema),
  asyncHandler(customFieldValidator('product')),
  asyncHandler(createProduct),
)

// GET /products/:id — get single product (all roles)
router.get('/:id', asyncHandler(getProduct))

// PUT /products/:id — update product (admin + manager only)
router.put(
  '/:id',
  authorize([ROLES.ADMIN, ROLES.MANAGER]),
  validate(updateProductSchema),
  asyncHandler(customFieldValidator('product')),
  asyncHandler(updateProduct),
)

// DELETE /products/:id — soft delete (admin only)
router.delete(
  '/:id',
  authorize([ROLES.ADMIN]),
  asyncHandler(deleteProduct),
)

export { router as productRouter }

