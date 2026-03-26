import { z } from 'zod'

const addressSchema = z.object({
  line1: z.string().min(1, 'Address line 1 is required'),
  line2: z.string().optional(),
  city: z.string().min(1, 'City is required'),
  state: z.string().optional(),
  postalCode: z.string().optional(),
  country: z.string().length(2, 'Must be a 2-letter ISO country code').toUpperCase(),
})

export const createWarehouseSchema = z.object({
  name: z.string().min(1).max(100),
  code: z.string().min(1).max(20),
  warehouseType: z.enum(['owned', 'leased', '3pl']).default('owned'),
  address: addressSchema,
  capacityUnits: z.number().int().positive().optional(),
  managerId: z.string().optional(),
  isDefault: z.boolean().optional().default(false),
  customFields: z.record(z.unknown()).optional(),
})

export const updateWarehouseSchema = createWarehouseSchema.partial()

export const listWarehousesSchema = z.object({
  cursor: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50),
  status: z.enum(['active', 'inactive']).optional(),
  search: z.string().optional(),
})

export type CreateWarehouseInput = z.infer<typeof createWarehouseSchema>
export type UpdateWarehouseInput = z.infer<typeof updateWarehouseSchema>
export type ListWarehousesInput = z.infer<typeof listWarehousesSchema>
