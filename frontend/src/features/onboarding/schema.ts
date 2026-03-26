import { z } from 'zod'

export const accountStepSchema = z
  .object({
    firstName: z.string().min(1, 'First name is required').max(50),
    lastName: z.string().min(1, 'Last name is required').max(50),
    email: z.string().min(1, 'Email is required').email('Invalid email address'),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .regex(/[A-Z]/, 'Must contain at least one uppercase letter')
      .regex(/[0-9]/, 'Must contain at least one number'),
    confirmPassword: z.string().min(1, 'Please confirm your password'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  })

export const organisationStepSchema = z.object({
  orgName: z.string().min(1, 'Organisation name is required').max(100),
  industryType: z
    .enum(['retail', 'manufacturing', 'wholesale', 'ecommerce', 'healthcare', 'distribution', 'other'])
    .optional()
    .or(z.literal('')),
  timezone: z.string().min(1, 'Timezone is required'),
  currency: z.string().min(1, 'Currency is required'),
})

export const planStepSchema = z.object({
  tier: z.enum(['starter', 'growth', 'enterprise']),
})

export type AccountStepSchema = z.infer<typeof accountStepSchema>
export type OrganisationStepSchema = z.infer<typeof organisationStepSchema>
export type PlanStepSchema = z.infer<typeof planStepSchema>
