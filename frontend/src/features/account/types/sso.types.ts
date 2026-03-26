export type SsoProtocol = 'saml' | 'oidc'
export type SsoProvider = 'okta' | 'azure_ad' | 'google' | 'auth0' | 'ping' | 'custom'

export interface SsoAttributeMap {
  email?: string
  name?: string
  role?: string
}

export interface SsoConfigResponse {
  protocol: SsoProtocol
  provider: SsoProvider
  entityId: string
  acsUrl: string
  ssoUrl: string
  sloUrl?: string
  certificate?: string
  clientId?: string
  attributeMap?: SsoAttributeMap
  defaultRole?: 'owner' | 'admin' | 'manager' | 'staff' | 'viewer'
  jitProvisioning?: boolean
  forceSso?: boolean
  mfaFromIdp?: boolean
  clientSecretConfigured?: boolean
}

export interface SsoConfigUpdateInput {
  protocol: SsoProtocol
  provider: SsoProvider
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

export interface SsoTestInput {
  email: string
  name: string
  ssoSubject: string
}

export interface SsoTestResponse {
  ok: boolean
  message: string
}

export interface SsoFormValues {
  protocol: SsoProtocol
  provider: SsoProvider
  entityId: string
  acsUrl: string
  ssoUrl: string
  sloUrl?: string
  certificateOrSecret?: string
  jitProvisioning?: boolean
  forceSso?: boolean
  mfaFromIdp?: boolean
}
