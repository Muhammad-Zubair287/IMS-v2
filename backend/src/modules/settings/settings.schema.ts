import { z } from 'zod'

const attributeMapSchema = z
  .object({
    email: z.string().min(1).optional(),
    name: z.string().min(1).optional(),
    role: z.string().min(1).optional(),
  })
  .optional()

export const updateSsoSchema = z.object({
  protocol: z.enum(['saml', 'oidc']),
  provider: z.enum(['okta', 'azure_ad', 'google', 'auth0', 'ping', 'custom']),
  entityId: z.string().min(1),
  acsUrl: z.string().url(),
  ssoUrl: z.string().url(),
  sloUrl: z.string().url().optional(),
  certificate: z.string().min(1).optional(),
  clientId: z.string().min(1).optional(),
  clientSecret: z.string().min(1).optional(),
  attributeMap: attributeMapSchema,
  defaultRole: z.enum(['owner', 'admin', 'manager', 'staff', 'viewer']).optional(),
  jitProvisioning: z.boolean().optional(),
  forceSso: z.boolean().optional(),
  mfaFromIdp: z.boolean().optional(),
})

export const testSsoSchema = z.object({
  email: z.string().email(),
  name: z.string().min(1).max(100),
  ssoSubject: z.string().min(1).max(500),
})

export type UpdateSsoInput = z.infer<typeof updateSsoSchema>
export type TestSsoInput = z.infer<typeof testSsoSchema>
