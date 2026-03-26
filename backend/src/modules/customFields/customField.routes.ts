import { Router } from 'express'
import { authenticate } from '@/middleware/authenticate'
import { authorize } from '@/middleware/authorize'
import { featureGuard } from '@/middleware/featureGuard'
import { validate } from '@/middleware/validate'
import { asyncHandler } from '@/utils/asyncHandler'
import { FEATURES, ROLES } from '@/constants'
import {
  createCustomFieldSchema,
  customFieldIdParamsSchema,
  listCustomFieldsSchema,
  reorderCustomFieldsSchema,
  updateCustomFieldSchema,
} from './customField.schema'
import {
  createCustomField,
  deleteCustomField,
  getCustomField,
  listCustomFields,
  reactivateCustomField,
  reorderCustomFields,
  updateCustomField,
} from './customField.controller'

const router = Router()

router.use(authenticate())
router.use(featureGuard(FEATURES.CUSTOM_FIELDS))
router.use(authorize([ROLES.OWNER, ROLES.ADMIN]))

router.get('/', validate(listCustomFieldsSchema, 'query'), asyncHandler(listCustomFields))
router.post('/', validate(createCustomFieldSchema), asyncHandler(createCustomField))
router.get('/:id', validate(customFieldIdParamsSchema, 'params'), asyncHandler(getCustomField))
router.patch('/:id', validate(customFieldIdParamsSchema, 'params'), validate(updateCustomFieldSchema), asyncHandler(updateCustomField))
router.delete('/:id', validate(customFieldIdParamsSchema, 'params'), asyncHandler(deleteCustomField))
router.patch('/:id/reorder', validate(customFieldIdParamsSchema, 'params'), validate(listCustomFieldsSchema, 'query'), validate(reorderCustomFieldsSchema), asyncHandler(reorderCustomFields))
router.post('/:id/reactivate', validate(customFieldIdParamsSchema, 'params'), asyncHandler(reactivateCustomField))

export { router as customFieldRouter }
