import { Tenant, type ITenant } from '@/models/Tenant'

export class SettingsRepository {
  async getTenantById(tenantId: string): Promise<ITenant | null> {
    return Tenant.findById(tenantId).lean() as Promise<ITenant | null>
  }

  async updateSsoConfig(tenantId: string, ssoConfig: Record<string, unknown>): Promise<void> {
    await Tenant.updateOne(
      { _id: tenantId, deletedAt: { $exists: false } },
      {
        $set: {
          ssoProvider: String(ssoConfig.protocol ?? 'saml'),
          ssoConfig,
        },
      },
    )
  }

  async clearSsoConfig(tenantId: string): Promise<void> {
    await Tenant.updateOne(
      { _id: tenantId, deletedAt: { $exists: false } },
      {
        $unset: {
          ssoProvider: '',
          ssoConfig: '',
        },
      },
    )
  }
}
