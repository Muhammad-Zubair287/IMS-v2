import { z } from 'zod'

export const createSupplierSchema = z.object({
  name: z.string().min(1).max(100),
  code: z.string().min(1).max(20),
  contactName: z.string().optional(),
  contactEmail: z.string().email().optional(),
  contactPhone: z.string().optional(),
  address: z.object({
    line1: z.string().optional(),
    city: z.string().optional(),
    state: z.string().optional(),
    postalCode: z.string().optional(),
    country: z.string().length(2).toUpperCase().optional(),
  }).optional(),
  website: z.string().url().optional(),
  paymentTerms: z.string().optional(),
  currency: z.string().length(3).toUpperCase().default('GBP'),
  leadTimeDays: z.number().int().positive().optional(),
  notes: z.string().optional(),
  customFields: z.record(z.unknown()).optional(),
})

export const updateSupplierSchema = createSupplierSchema.partial()

export const listSuppliersSchema = z.object({
  cursor: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50),
  status: z.enum(['active', 'inactive']).optional(),
  search: z.string().optional(),
})

export type CreateSupplierInput = z.infer<typeof createSupplierSchema>
export type UpdateSupplierInput = z.infer<typeof updateSupplierSchema>
export type ListSuppliersInput = z.infer<typeof listSuppliersSchema>
