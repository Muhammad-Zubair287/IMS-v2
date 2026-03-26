import { AppError } from '@/utils/errors'
import { assertFeatureEnabled } from '@/utils/featureAccess'
import { FEATURES, type Feature } from '@/constants'
import { getRedisClient } from '@/config/redis'
import { syncQueue } from '@/queues'
import { whiteLabelRepository } from './whiteLabel.repository'
import type { PatchWhiteLabelInput } from './whiteLabel.schema'
import type { TenantWhiteLabelState, WhiteLabelResponse } from './whiteLabel.types'

type RequesterContext = {
  features: Partial<Record<Feature, boolean>>
  tier: string
}

function ensureWhiteLabelEntitlement(tenant: TenantWhiteLabelState): void {
  if (!tenant.addOns?.whiteLabel) {
    throw new AppError(403, 'FEATURE_LOCKED', 'White-label add-on is not active for this tenant.')
  }
}

function toSrgb(value: number): number {
  const normalized = value / 255
  return normalized <= 0.03928 ? normalized / 12.92 : ((normalized + 0.055) / 1.055) ** 2.4
}

function luminance(hexColour: string): number {
  const hex = hexColour.replace('#', '')
  const red = Number.parseInt(hex.slice(0, 2), 16)
  const green = Number.parseInt(hex.slice(2, 4), 16)
  const blue = Number.parseInt(hex.slice(4, 6), 16)

  return 0.2126 * toSrgb(red) + 0.7152 * toSrgb(green) + 0.0722 * toSrgb(blue)
}

function contrastRatio(foregroundHex: string, backgroundHex: string): number {
  const l1 = luminance(foregroundHex)
  const l2 = luminance(backgroundHex)
  const lighter = Math.max(l1, l2)
  const darker = Math.min(l1, l2)
  return (lighter + 0.05) / (darker + 0.05)
}

function validateWhiteLabelInput(input: PatchWhiteLabelInput): void {
  if (input.platformName && /stockra/i.test(input.platformName)) {
    throw new AppError(400, 'VALIDATION_ERROR', 'platformName must not contain Stockra')
  }

  if (input.primaryColour) {
    const ratio = contrastRatio(input.primaryColour, '#FFFFFF')
    if (ratio < 4.5) {
      throw new AppError(
        400,
        'CONTRAST_TOO_LOW',
        'Primary colour does not meet minimum contrast ratio against white.',
        { ratio: Number(ratio.toFixed(2)), minimum: 4.5 },
      )
    }
  }

  if (input.customCss) {
    const css = input.customCss.toLowerCase()
    if (css.includes('<script') || css.includes('javascript:') || css.includes('@import')) {
      throw new AppError(400, 'VALIDATION_ERROR', 'customCss contains disallowed patterns')
    }
  }
}

function sanitizeCssValue(value: string | undefined): string | undefined {
  if (!value) return undefined
  return value.replace(/[\n\r;{}]/g, '').trim()
}

function normalizeHost(value: string): string {
  return value.split(':')[0].toLowerCase()
}

async function getCachedThemeCss(cacheKey: string): Promise<string | null> {
  try {
    return await getRedisClient().get(cacheKey)
  } catch {
    return null
  }
}

async function setCachedThemeCss(cacheKey: string, css: string): Promise<void> {
  try {
    await getRedisClient().set(cacheKey, css, 'EX', 300)
  } catch {
    // best effort cache write
  }
}

async function invalidateThemeCache(tenantId: string): Promise<void> {
  try {
    await getRedisClient().del(`theme-css:tenant:${tenantId}`)
  } catch {
    // best effort cache invalidation
  }
}

function buildThemeCss(config: TenantWhiteLabelState['whiteLabelConfig']): string {
  if (!config?.isActive) {
    return ''
  }

  const primary = sanitizeCssValue(config.primaryColour) ?? '#2563EB'
  const primaryHover = sanitizeCssValue(config.primaryHoverColour) ?? '#1D4ED8'
  const primaryText = sanitizeCssValue(config.primaryTextOnColour) ?? '#FFFFFF'
  const brand = sanitizeCssValue(config.loginBgColour) ?? '#0A1628'
  const loginBg = sanitizeCssValue(config.loginBgColour) ?? '#0A1628'

  return `:root {\n  --color-primary: ${primary};\n  --color-primary-hover: ${primaryHover};\n  --color-primary-text: ${primaryText};\n  --color-brand: ${brand};\n  --color-login-bg: ${loginBg};\n}`
}

export const whiteLabelService = {
  async getWhiteLabelConfig(tenantId: string, requester: RequesterContext): Promise<WhiteLabelResponse> {
    assertFeatureEnabled(requester.features, FEATURES.WHITE_LABEL, requester.tier)

    const tenant = await whiteLabelRepository.getTenantWhiteLabelState(tenantId)
    if (!tenant) {
      throw new AppError(404, 'NOT_FOUND', 'Tenant not found')
    }

    ensureWhiteLabelEntitlement(tenant)

    return {
      isAddOnActive: Boolean(tenant.addOns?.whiteLabel),
      config: tenant.whiteLabelConfig ?? null,
    }
  },

  async patchWhiteLabelConfig(
    tenantId: string,
    input: PatchWhiteLabelInput,
    configuredBy: string,
    requester: RequesterContext,
  ): Promise<WhiteLabelResponse> {
    assertFeatureEnabled(requester.features, FEATURES.WHITE_LABEL, requester.tier)

    validateWhiteLabelInput(input)

    const existingTenant = await whiteLabelRepository.getTenantWhiteLabelState(tenantId)
    if (!existingTenant) {
      throw new AppError(404, 'NOT_FOUND', 'Tenant not found')
    }

    ensureWhiteLabelEntitlement(existingTenant)

    const updates: PatchWhiteLabelInput & {
      configuredBy: string
      activatedAt?: Date
      customDomainStatus?: 'pending' | 'active' | 'error' | 'not_configured'
      customDomainTlsArn?: string
    } = {
      ...input,
      configuredBy,
    }

    const customDomainChanged =
      typeof input.customDomain === 'string' &&
      input.customDomain.trim().toLowerCase() !==
        (existingTenant.whiteLabelConfig?.customDomain ?? '').toLowerCase()

    if (customDomainChanged) {
      updates.customDomainStatus = 'pending'
      updates.customDomainTlsArn = undefined
    }

    if (input.isActive === true) {
      updates.activatedAt = new Date()
    }

    const updated = await whiteLabelRepository.updateWhiteLabelConfig(tenantId, updates)
    await invalidateThemeCache(tenantId)

    if (customDomainChanged) {
      try {
        if (syncQueue) {
          await syncQueue.add('white-label-domain-check', {
            tenantId,
            customDomain: input.customDomain,
          })
        }
      } catch {
        // best effort enqueue
      }
    }

    return {
      isAddOnActive: Boolean(updated?.addOns?.whiteLabel),
      config: updated?.whiteLabelConfig ?? null,
    }
  },

  async getThemeCss(tenantSlugHeader: string | undefined, hostHeader: string | undefined): Promise<string> {
    const tenantSlug = tenantSlugHeader?.trim().toLowerCase()
    const host = hostHeader ? normalizeHost(hostHeader) : ''

    const tenantLookup = tenantSlug
      ? await whiteLabelRepository.getThemeLookupBySlug(tenantSlug)
      : host
        ? await whiteLabelRepository.getThemeLookupByDomain(host)
        : null

    if (!tenantLookup) {
      return ''
    }

    const cacheKey = `theme-css:tenant:${tenantLookup._id}`
    const cached = await getCachedThemeCss(cacheKey)
    if (cached !== null) {
      return cached
    }

    const css = buildThemeCss(tenantLookup.whiteLabelConfig)
    await setCachedThemeCss(cacheKey, css)
    return css
  },

  async getDomainStatus(tenantId: string, requester: RequesterContext): Promise<{
    customDomain: string | null
    customDomainStatus: 'pending' | 'active' | 'error' | 'not_configured'
    customDomainTlsArn: string | null
  }> {
    assertFeatureEnabled(requester.features, FEATURES.WHITE_LABEL, requester.tier)

    const tenant = await whiteLabelRepository.getTenantWhiteLabelState(tenantId)
    if (!tenant) {
      throw new AppError(404, 'NOT_FOUND', 'Tenant not found')
    }

    ensureWhiteLabelEntitlement(tenant)

    return {
      customDomain: tenant.whiteLabelConfig?.customDomain ?? null,
      customDomainStatus: tenant.whiteLabelConfig?.customDomainStatus ?? 'not_configured',
      customDomainTlsArn: tenant.whiteLabelConfig?.customDomainTlsArn ?? null,
    }
  },

  async verifyEmailDomain(tenantId: string, requester: RequesterContext): Promise<{
    queued: boolean
    message: string
  }> {
    assertFeatureEnabled(requester.features, FEATURES.WHITE_LABEL, requester.tier)

    const tenant = await whiteLabelRepository.getTenantWhiteLabelState(tenantId)
    if (!tenant) {
      throw new AppError(404, 'NOT_FOUND', 'Tenant not found')
    }

    ensureWhiteLabelEntitlement(tenant)

    const fromAddress = tenant.whiteLabelConfig?.emailFromAddress
    if (!fromAddress) {
      throw new AppError(
        400,
        'VALIDATION_ERROR',
        'emailFromAddress must be configured before verifying email domain.',
      )
    }

    await whiteLabelRepository.updateWhiteLabelStatusFields(tenantId, {
      emailDomainStatus: 'pending',
      emailDomainLastCheckedAt: new Date(),
    })

    try {
      if (syncQueue) {
        await syncQueue.add('white-label-email-domain-verify', {
          tenantId,
          emailFromAddress: fromAddress,
        })
      }
    } catch {
      // best-effort enqueue; return accepted for async processing contract
    }

    return {
      queued: true,
      message: 'Email domain verification has been queued.',
    }
  },
}
