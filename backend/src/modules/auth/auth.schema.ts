import { z } from 'zod'

export const loginSchema = z.object({
  email: z.string().min(1, 'Email is required').email('Invalid email address').toLowerCase(),
  password: z.string().min(1, 'Password is required'),
  mfaToken: z.string().length(6).optional(),
})

export type LoginBody = z.infer<typeof loginSchema>

export const registerSchema = z.object({
  firstName: z.string().min(1, 'First name is required').max(50).trim(),
  lastName: z.string().min(1, 'Last name is required').max(50).trim(),
  email: z.string().email('Invalid email address').toLowerCase(),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(100)
    .regex(/[A-Z]/, 'Must contain at least one uppercase letter')
    .regex(/[0-9]/, 'Must contain at least one number'),
  orgName: z.string().min(1, 'Organisation name is required').max(100).trim(),
  industry: z
    .enum(['retail', 'manufacturing', 'wholesale', 'ecommerce', 'healthcare', 'distribution', 'other'])
    .default('other'),
  timezone: z.string().min(1, 'Timezone is required').default('UTC'),
  currency: z
    .string()
    .length(3, 'Currency must be a 3-letter ISO 4217 code')
    .toUpperCase()
    .default('GBP'),
  tier: z.enum(['starter', 'growth', 'enterprise']).default('starter'),
})

export type RegisterBody = z.infer<typeof registerSchema>

export const forgotPasswordSchema = z.object({
  email: z.string().min(1, 'Email is required').email('Invalid email address').toLowerCase(),
})

export type ForgotPasswordBody = z.infer<typeof forgotPasswordSchema>

export const verifyEmailSchema = z.object({
  token: z.string().min(1, 'Verification token is required'),
  email: z.string().email('Invalid email address').toLowerCase().optional(),
})

export const resendVerificationSchema = z.object({
  email: z.string().min(1, 'Email is required').email('Invalid email address').toLowerCase(),
})

export type VerifyEmailBody = z.infer<typeof verifyEmailSchema>
export type ResendVerificationBody = z.infer<typeof resendVerificationSchema>

export const resetPasswordSchema = z.object({
  token: z.string().min(1, 'Reset token is required'),
  newPassword: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(100)
    .regex(/[A-Z]/, 'Must contain at least one uppercase letter')
    .regex(/[0-9]/, 'Must contain at least one number'),
})

export type ResetPasswordBody = z.infer<typeof resetPasswordSchema>

export const verifyInviteSchema = z.object({
  token: z.string().min(1, 'Invite token is required'),
  email: z.string().email('Invalid email address').toLowerCase().optional(),
})

export const acceptInviteSchema = z.object({
  token: z.string().min(1, 'Invite token is required'),
  email: z.string().email('Invalid email address').toLowerCase().optional(),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(100)
    .regex(/[A-Z]/, 'Must contain at least one uppercase letter')
    .regex(/[0-9]/, 'Must contain at least one number'),
})

export const ssoMetadataParamsSchema = z.object({
  tenantSlug: z.string().min(1, 'Tenant slug is required').trim().toLowerCase(),
})

export const ssoInitiateQuerySchema = z.object({
  tenantSlug: z.string().min(1, 'Tenant slug is required').trim().toLowerCase(),
})

export const ssoCallbackSchema = z.object({
  tenantSlug: z.string().min(1, 'Tenant slug is required').trim().toLowerCase(),
  email: z.string().email('Invalid email address').toLowerCase(),
  name: z.string().min(1).max(100).trim(),
  ssoSubject: z.string().min(1).max(500),
  provider: z.enum(['okta', 'azure_ad', 'google', 'auth0', 'ping', 'custom']).optional(),
})

export const mfaVerifySchema = z.object({
  token: z.string().length(6, 'MFA token must be 6 digits'),
})

export const mfaDisableSchema = z.object({
  password: z.string().min(1, 'Password is required'),
  token: z.string().length(6).optional(),
})

export type MfaVerifyBody = z.infer<typeof mfaVerifySchema>
export type MfaDisableBody = z.infer<typeof mfaDisableSchema>
export type VerifyInviteBody = z.infer<typeof verifyInviteSchema>
export type AcceptInviteBody = z.infer<typeof acceptInviteSchema>
export type SsoMetadataParams = z.infer<typeof ssoMetadataParamsSchema>
export type SsoInitiateQuery = z.infer<typeof ssoInitiateQuerySchema>
export type SsoCallbackBody = z.infer<typeof ssoCallbackSchema>
