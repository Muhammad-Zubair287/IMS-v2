import { z } from 'zod'

export const ssoConfigSchema = z.object({
  protocol: z.enum(['saml', 'oidc']),
  provider: z.enum(['okta', 'azure_ad', 'google', 'auth0', 'ping', 'custom']),
  entityId: z.string().min(1, 'Entity ID is required'),
  acsUrl: z.string().url('Invalid ACS URL'),
  ssoUrl: z.string().url('Invalid SSO URL'),
  sloUrl: z.string().url('Invalid SLO URL').optional().or(z.literal('')),
  certificateOrSecret: z.string().optional(),
  jitProvisioning: z.boolean().optional(),
  forceSso: z.boolean().optional(),
  mfaFromIdp: z.boolean().optional(),
})

export type SsoFormInput = z.input<typeof ssoConfigSchema>
