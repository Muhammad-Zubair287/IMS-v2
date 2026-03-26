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
  emailDomainStatus?: 'pending' | 'verified' | 'error' | 'not_configured'
  emailDomainLastCheckedAt?: Date
  customDomain?: string
  customDomainStatus?: 'pending' | 'active' | 'error' | 'not_configured'
  customDomainTlsArn?: string
  hideStockraBranding: boolean
  hideUpgradePrompts: boolean
  customCss?: string
  activatedAt?: Date
  configuredBy?: string
}

export interface TenantWhiteLabelState {
  addOns?: {
    whiteLabel?: boolean
    dedicatedDb?: boolean
  }
  whiteLabelConfig?: WhiteLabelConfig
}

export interface WhiteLabelResponse {
  isAddOnActive: boolean
  config: WhiteLabelConfig | null
}
