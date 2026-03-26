import { z } from 'zod'
import { CUSTOM_FIELD_ENTITY_TYPES, CUSTOM_FIELD_TYPES } from './customField.types'

const customFieldOptionSchema = z.object({
  label: z.string().min(1).max(100),
  value: z.string().min(1).max(100),
})

export const listCustomFieldsSchema = z.object({
  entityType: z.enum(CUSTOM_FIELD_ENTITY_TYPES),
  includeInactive: z.coerce.boolean().optional().default(false),
})

export const customFieldIdParamsSchema = z.object({
  id: z.string().min(1),
})

export const createCustomFieldSchema = z.object({
  entityType: z.enum(CUSTOM_FIELD_ENTITY_TYPES),
  key: z
    .string()
    .min(2)
    .max(64)
    .regex(/^[a-z][a-z0-9_]*$/, 'Key must be snake_case and start with a letter'),
  label: z.string().min(1).max(120),
  type: z.enum(CUSTOM_FIELD_TYPES),
  required: z.boolean().optional().default(false),
  searchable: z.boolean().optional().default(false),
  showInList: z.boolean().optional().default(false),
  options: z.array(customFieldOptionSchema).max(100).optional(),
  order: z.coerce.number().int().min(0).optional(),
})

export const updateCustomFieldSchema = z
  .object({
    label: z.string().min(1).max(120).optional(),
    type: z.enum(CUSTOM_FIELD_TYPES).optional(),
    required: z.boolean().optional(),
    searchable: z.boolean().optional(),
    showInList: z.boolean().optional(),
    options: z.array(customFieldOptionSchema).max(100).optional(),
    isActive: z.boolean().optional(),
  })
  .strict()

export const reorderCustomFieldsSchema = z.object({
  ids: z.array(z.string().min(1)).min(1).max(50),
})

export type ListCustomFieldsInput = z.infer<typeof listCustomFieldsSchema>
export type CreateCustomFieldInputSchema = z.infer<typeof createCustomFieldSchema>
export type UpdateCustomFieldInputSchema = z.infer<typeof updateCustomFieldSchema>
export type ReorderCustomFieldsInputSchema = z.infer<typeof reorderCustomFieldsSchema>
