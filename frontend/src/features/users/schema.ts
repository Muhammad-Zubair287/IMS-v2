import { z } from 'zod'

export const inviteUserSchema = z.object({
  email: z.string().email('Invalid email address'),
  firstName: z.string().min(1, 'First name required'),
  lastName: z.string().min(1, 'Last name required'),
  role: z.enum(['admin', 'manager', 'staff', 'viewer']),
  warehouseIds: z.array(z.string()).optional(),
  customPermissions: z.record(z.unknown()).optional(),
  enforceMfa: z.boolean().optional(),
})

export const updateUserSchema = z.object({
  firstName: z.string().min(1).optional(),
  lastName: z.string().min(1).optional(),
  role: z.enum(['admin', 'manager', 'staff', 'viewer']).optional(),
  warehouseIds: z.array(z.string()).optional(),
})

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(8, 'Current password required'),
  newPassword: z.string().min(8, 'Password must be at least 8 characters'),
  confirmPassword: z.string(),
}).refine((data) => data.newPassword === data.confirmPassword, {
  message: 'Passwords do not match',
  path: ['confirmPassword'],
})
