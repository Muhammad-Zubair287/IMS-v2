export interface SsoAttributeMap {
  email?: string
  name?: string
  role?: string
}

export interface SsoConfigInput {
  protocol: 'saml' | 'oidc'
  provider: 'okta' | 'azure_ad' | 'google' | 'auth0' | 'ping' | 'custom'
  entityId: string
  acsUrl: string
  ssoUrl: string
  sloUrl?: string
  certificate?: string
  clientId?: string
  clientSecret?: string
  attributeMap?: SsoAttributeMap
  defaultRole?: 'owner' | 'admin' | 'manager' | 'staff' | 'viewer'
  jitProvisioning?: boolean
  forceSso?: boolean
  mfaFromIdp?: boolean
}

export interface SsoConfigResponse extends Omit<SsoConfigInput, 'clientSecret'> {
  clientSecretConfigured?: boolean
}
