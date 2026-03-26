import { z } from 'zod'
import { ROLES } from '@/constants'

const userStatusSchema = z.enum(['active', 'inactive', 'invited', 'suspended', 'deactivated'])

export const createUserSchema = z.object({
  email: z.string().email(),
  firstName: z.string().min(1).max(50),
  lastName: z.string().min(1).max(50),
  role: z.nativeEnum(ROLES),
  warehouseIds: z.array(z.string()).optional().default([]),
  password: z.string().min(8),
})

export const updateUserSchema = z.object({
  firstName: z.string().min(1).max(50).optional(),
  lastName: z.string().min(1).max(50).optional(),
  role: z.nativeEnum(ROLES).optional(),
  warehouseIds: z.array(z.string()).optional(),
  status: userStatusSchema.optional(),
})

export const inviteUserSchema = z.object({
  email: z.string().email(),
  firstName: z.string().min(1).max(50),
  lastName: z.string().min(1).max(50),
  role: z.nativeEnum(ROLES),
  warehouseIds: z.array(z.string()).optional().default([]),
})

export const updateMyProfileSchema = z.object({
  firstName: z.string().min(1).max(50).optional(),
  lastName: z.string().min(1).max(50).optional(),
  avatarUrl: z.string().url().optional(),
})

export const changeMyPasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(100)
    .regex(/[A-Z]/, 'Must contain at least one uppercase letter')
    .regex(/[0-9]/, 'Must contain at least one number'),
})

export const listUsersSchema = z.object({
  cursor: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50),
  role: z.nativeEnum(ROLES).optional(),
  status: userStatusSchema.optional(),
  search: z.string().optional(),
})

export const sessionParamsSchema = z.object({
  sessionId: z.string().min(1),
})

export const enforceMfaSchema = z.object({
  enforced: z.boolean().default(true),
})

export type CreateUserInput = z.infer<typeof createUserSchema>
export type UpdateUserInput = z.infer<typeof updateUserSchema>
export type InviteUserInput = z.infer<typeof inviteUserSchema>
export type ListUsersInput = z.infer<typeof listUsersSchema>
export type UpdateMyProfileInput = z.infer<typeof updateMyProfileSchema>
export type ChangeMyPasswordInput = z.infer<typeof changeMyPasswordSchema>
export type SessionParamsInput = z.infer<typeof sessionParamsSchema>
export type EnforceMfaInput = z.infer<typeof enforceMfaSchema>
