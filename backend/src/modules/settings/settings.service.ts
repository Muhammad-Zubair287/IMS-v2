import { AppError } from '@/utils/errors'
import { SettingsRepository } from './settings.repository'
import type { SsoConfigResponse } from './settings.types'
import type { UpdateSsoInput, TestSsoInput } from './settings.schema'

const repo = new SettingsRepository()

function toSsoResponse(config: Record<string, unknown> | undefined): SsoConfigResponse | null {
  if (!config) return null

  const clientSecret = typeof config.clientSecret === 'string' ? config.clientSecret : ''
  return {
    protocol: String(config.protocol ?? 'saml') as 'saml' | 'oidc',
    provider: String(config.provider ?? 'custom') as 'okta' | 'azure_ad' | 'google' | 'auth0' | 'ping' | 'custom',
    entityId: String(config.entityId ?? ''),
    acsUrl: String(config.acsUrl ?? ''),
    ssoUrl: String(config.ssoUrl ?? ''),
    sloUrl: typeof config.sloUrl === 'string' ? config.sloUrl : undefined,
    certificate: typeof config.certificate === 'string' ? config.certificate : undefined,
    clientId: typeof config.clientId === 'string' ? config.clientId : undefined,
    attributeMap: (config.attributeMap ?? undefined) as SsoConfigResponse['attributeMap'],
    defaultRole: (config.defaultRole ?? undefined) as SsoConfigResponse['defaultRole'],
    jitProvisioning: (config.jitProvisioning ?? undefined) as boolean | undefined,
    forceSso: (config.forceSso ?? undefined) as boolean | undefined,
    mfaFromIdp: (config.mfaFromIdp ?? undefined) as boolean | undefined,
    clientSecretConfigured: Boolean(clientSecret),
  }
}

export const settingsService = {
  async getSsoConfig(tenantId: string): Promise<SsoConfigResponse | null> {
    const tenant = await repo.getTenantById(tenantId)
    if (!tenant) {
      throw new AppError(404, 'NOT_FOUND', 'Tenant not found')
    }

    return toSsoResponse((tenant.ssoConfig ?? undefined) as Record<string, unknown> | undefined)
  },

  async updateSsoConfig(tenantId: string, input: UpdateSsoInput): Promise<SsoConfigResponse> {
    const tenant = await repo.getTenantById(tenantId)
    if (!tenant) {
      throw new AppError(404, 'NOT_FOUND', 'Tenant not found')
    }

    await repo.updateSsoConfig(tenantId, {
      protocol: input.protocol,
      provider: input.provider,
      entityId: input.entityId,
      acsUrl: input.acsUrl,
      ssoUrl: input.ssoUrl,
      sloUrl: input.sloUrl,
      certificate: input.certificate,
      clientId: input.clientId,
      clientSecret: input.clientSecret,
      attributeMap: input.attributeMap,
      defaultRole: input.defaultRole ?? 'staff',
      jitProvisioning: input.jitProvisioning ?? true,
      forceSso: input.forceSso ?? false,
      mfaFromIdp: input.mfaFromIdp ?? false,
    })

    const updated = await repo.getTenantById(tenantId)
    return toSsoResponse((updated?.ssoConfig ?? undefined) as Record<string, unknown> | undefined) as SsoConfigResponse
  },

  async deleteSsoConfig(tenantId: string): Promise<void> {
    const tenant = await repo.getTenantById(tenantId)
    if (!tenant) {
      throw new AppError(404, 'NOT_FOUND', 'Tenant not found')
    }

    await repo.clearSsoConfig(tenantId)
  },

  async testSsoConfig(tenantId: string, input: TestSsoInput): Promise<{ ok: true; message: string }> {
    const tenant = await repo.getTenantById(tenantId)
    if (!tenant) {
      throw new AppError(404, 'NOT_FOUND', 'Tenant not found')
    }

    const ssoConfig = (tenant.ssoConfig ?? {}) as Record<string, unknown>
    if (!ssoConfig.ssoUrl || !ssoConfig.protocol || !ssoConfig.provider) {
      throw new AppError(400, 'SSO_NOT_CONFIGURED', 'SSO must be configured before running a test.')
    }

    return {
      ok: true,
      message: `SSO test payload validated for ${input.email}`,
    }
  },
}
