import { z } from 'zod'

export const createApiKeySchema = z.object({
  name: z.string().min(1, 'Name is required').max(120),
  scopes: z.array(z.string().min(1)).min(1, 'Select at least one scope'),
  expiresAt: z.string().optional().or(z.literal('')),
  allowedIps: z.string().optional().or(z.literal('')),
})

export type CreateApiKeyForm = z.input<typeof createApiKeySchema>