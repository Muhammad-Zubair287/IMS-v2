import { z } from 'zod'

export const createSupplierSchema = z.object({
  name: z.string().min(1).max(100),
  code: z.string().min(1).max(20),
  contactName: z.string().optional(),
  contactEmail: z.string().email().optional().or(z.literal('')),
  contactPhone: z.string().optional(),
  country: z.string().length(2).optional().or(z.literal('')),
  leadTimeDays: z.number().int().positive().optional(),
  currency: z.string().length(3).default('USD'),
  paymentTerms: z.string().optional(),
  notes: z.string().max(1000).optional(),
})

export const updateSupplierSchema = createSupplierSchema.partial()

export type CreateSupplierForm = z.input<typeof createSupplierSchema>
export type UpdateSupplierForm = z.input<typeof updateSupplierSchema>
