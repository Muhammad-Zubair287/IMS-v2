import mongoose, { Document, Schema } from 'mongoose'
import { TIERS, TENANT_STATUSES, INDUSTRIES } from '@/constants'

export interface ITenant extends Document {
  // Identity
  name: string
  slug: string
  ownerEmail: string
  industry: string

  // Subscription
  tier: string
  status: string
  stripeCustomerId?: string
  stripeSubscriptionId?: string
  stripePriceId?: string
  trialEndsAt?: Date
  currentPeriodStart?: Date
  currentPeriodEnd?: Date
  cancelAtPeriodEnd: boolean

  // Plan limits (cached from tier config; overrideable per tenant)
  limits: {
    maxUsers: number
    maxWarehouses: number
    maxSkus: number
    maxTransactionsPerMonth: number
  }

  // Settings
  settings: {
    timezone: string
    currency: string    // ISO 4217 e.g. "USD"
    dateFormat: string
    locale: string
  }

  // Branding
  logoUrl?: string
  customDomain?: string

  // Add-ons
  addOns?: {
    whiteLabel?: boolean
    dedicatedDb?: boolean
  }

  // White-label
  whiteLabelConfig?: {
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

  // SSO (Enterprise)
  ssoProvider?: string   // 'saml' | 'oidc'
  ssoConfig?: Record<string, unknown>

  // Lifecycle
  createdAt: Date
  updatedAt: Date
  suspendedAt?: Date
  terminatedAt?: Date
  deletedAt?: Date

  // Platform health analytics
  healthScore: number
  churnRisk: number
  churnRiskFactors: string[]
}

const TenantSchema = new Schema<ITenant>(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, lowercase: true, trim: true },
    ownerEmail: { type: String, required: true, lowercase: true, trim: true },
    industry: {
      type: String,
      enum: Object.values(INDUSTRIES),
      required: true,
      default: INDUSTRIES.OTHER,
    },

    tier: {
      type: String,
      enum: Object.values(TIERS),
      required: true,
      default: TIERS.STARTER,
    },
    status: {
      type: String,
      enum: Object.values(TENANT_STATUSES),
      required: true,
      default: TENANT_STATUSES.TRIAL,
    },
    stripeCustomerId: { type: String },
    stripeSubscriptionId: { type: String },
    stripePriceId: { type: String },
    trialEndsAt: { type: Date },
    currentPeriodStart: { type: Date },
    currentPeriodEnd: { type: Date },
    cancelAtPeriodEnd: { type: Boolean, default: false },

    limits: {
      maxUsers: { type: Number, required: true, default: 5 },
      maxWarehouses: { type: Number, required: true, default: 1 },
      maxSkus: { type: Number, required: true, default: 500 },
      maxTransactionsPerMonth: { type: Number, required: true, default: 1000 },
    },

    settings: {
      timezone: { type: String, default: 'UTC' },
      currency: { type: String, default: 'USD' },
      dateFormat: { type: String, default: 'MM/DD/YYYY' },
      locale: { type: String, default: 'en-US' },
    },

    logoUrl: { type: String },
    customDomain: { type: String, sparse: true },

    addOns: {
      whiteLabel: { type: Boolean, default: false },
      dedicatedDb: { type: Boolean, default: false },
    },

    whiteLabelConfig: {
      isActive: { type: Boolean, default: false },
      platformName: { type: String, maxlength: 50 },
      supportEmail: { type: String },
      helpUrl: { type: String },
      logoUrl: { type: String },
      logoUrlDark: { type: String },
      faviconUrl: { type: String },
      primaryColour: { type: String },
      primaryHoverColour: { type: String },
      primaryTextOnColour: { type: String, default: '#FFFFFF' },
      loginBgColour: { type: String },
      loginBgImageUrl: { type: String },
      loginTagline: { type: String, maxlength: 100 },
      emailHeaderColour: { type: String },
      emailFooterText: { type: String, maxlength: 300 },
      emailFromName: { type: String, maxlength: 100 },
      emailFromAddress: { type: String },
      emailDomainStatus: {
        type: String,
        enum: ['pending', 'verified', 'error', 'not_configured'],
        default: 'not_configured',
      },
      emailDomainLastCheckedAt: { type: Date },
      customDomain: { type: String },
      customDomainStatus: {
        type: String,
        enum: ['pending', 'active', 'error', 'not_configured'],
        default: 'not_configured',
      },
      customDomainTlsArn: { type: String },
      hideStockraBranding: { type: Boolean, default: false },
      hideUpgradePrompts: { type: Boolean, default: false },
      customCss: { type: String, maxlength: 50000 },
      activatedAt: { type: Date },
      configuredBy: { type: Schema.Types.ObjectId, ref: 'User' },
    },

    ssoProvider: { type: String },
    ssoConfig: { type: Schema.Types.Mixed },

    suspendedAt: { type: Date },
    terminatedAt: { type: Date },
    deletedAt: { type: Date },

    healthScore: { type: Number, default: 100, min: 0, max: 100 },
    churnRisk: { type: Number, default: 0, min: 0, max: 100 },
    churnRiskFactors: [{ type: String }],
  },
  {
    timestamps: true,
    collection: 'tenants',
  },
)

// Indexes
TenantSchema.index({ slug: 1 }, { unique: true })
TenantSchema.index({ ownerEmail: 1 })
TenantSchema.index({ status: 1 })
TenantSchema.index({ deletedAt: 1 })
TenantSchema.index({ healthScore: 1 })
TenantSchema.index({ churnRisk: 1 })
TenantSchema.index({ stripeCustomerId: 1 }, { sparse: true })
TenantSchema.index({ stripeSubscriptionId: 1 }, { sparse: true })
TenantSchema.index({ 'whiteLabelConfig.customDomain': 1 }, { unique: true, sparse: true })

export const Tenant = mongoose.model<ITenant>('Tenant', TenantSchema)
