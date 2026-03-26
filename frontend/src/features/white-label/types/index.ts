export type DomainStatus = 'pending' | 'active' | 'error' | 'not_configured'
export type EmailDomainStatus = 'pending' | 'verified' | 'error' | 'not_configured'

export interface WhiteLabelConfig {
  isActive: boolean
  platformName?: string
  supportEmail?: string
  helpUrl?: string
  logoUrl?: string
  logoUrlDark?: string
  faviconUrl?: string
  primaryColour?: string
  primaryHoverColour?: string
  primaryTextOnColour?: string
  loginBgColour?: string
  loginBgImageUrl?: string
  loginTagline?: string
  emailHeaderColour?: string
  emailFooterText?: string
  emailFromName?: string
  emailFromAddress?: string
  emailDomainStatus?: EmailDomainStatus
  customDomain?: string
  customDomainStatus?: DomainStatus
  customDomainTlsArn?: string
  hideStockraBranding: boolean
  hideUpgradePrompts: boolean
  customCss?: string
  activatedAt?: string
}

export interface WhiteLabelConfigResponse {
  config: WhiteLabelConfig
  entitlement: {
    planEligible: boolean
    addOnActive: boolean
  }
}

export interface WhiteLabelPreviewResponse {
  css: string
}

export interface WhiteLabelDomainStatusResponse {
  domain?: string
  status: DomainStatus
  message?: string
  requiredRecords?: Array<{
    type: string
    host: string
    value: string
  }>
  lastCheckedAt?: string
}

export interface WhiteLabelVerifyEmailDomainResponse {
  status: EmailDomainStatus
  requiredRecords?: Array<{
    type: string
    host: string
    value: string
  }>
  message?: string
}

export interface WhiteLabelUploadResponse {
  url: string
}

export interface WhiteLabelAccessResult {
  hasFeature: boolean
  hasAddOn: boolean
  canAccess: boolean
}
