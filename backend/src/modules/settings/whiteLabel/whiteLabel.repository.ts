import { Tenant } from '@/models/Tenant'
import type { TenantWhiteLabelState, WhiteLabelConfig } from './whiteLabel.types'

type ThemeLookup = {
  _id: string
  slug: string
  whiteLabelConfig?: WhiteLabelConfig
}

export class WhiteLabelRepository {
  async getTenantWhiteLabelState(tenantId: string): Promise<TenantWhiteLabelState | null> {
    return Tenant.findOne(
      { _id: tenantId, deletedAt: { $exists: false } },
      { addOns: 1, whiteLabelConfig: 1 },
    ).lean() as Promise<TenantWhiteLabelState | null>
  }

  async updateWhiteLabelConfig(
    tenantId: string,
    updates: Partial<WhiteLabelConfig>,
  ): Promise<TenantWhiteLabelState | null> {
    return Tenant.findOneAndUpdate(
      { _id: tenantId, deletedAt: { $exists: false } },
      {
        $set: {
          ...Object.entries(updates).reduce<Record<string, unknown>>((acc, [key, value]) => {
            acc[`whiteLabelConfig.${key}`] = value
            return acc
          }, {}),
        },
      },
      { new: true, projection: { addOns: 1, whiteLabelConfig: 1 } },
    ).lean() as Promise<TenantWhiteLabelState | null>
  }

  async updateWhiteLabelStatusFields(
    tenantId: string,
    updates: Record<string, unknown>,
  ): Promise<void> {
    await Tenant.updateOne(
      { _id: tenantId, deletedAt: { $exists: false } },
      {
        $set: Object.entries(updates).reduce<Record<string, unknown>>((acc, [key, value]) => {
          acc[`whiteLabelConfig.${key}`] = value
          return acc
        }, {}),
      },
    )
  }

  async getThemeLookupBySlug(slug: string): Promise<ThemeLookup | null> {
    return Tenant.findOne(
      { slug: slug.toLowerCase(), deletedAt: { $exists: false } },
      { slug: 1, whiteLabelConfig: 1 },
    ).lean() as Promise<ThemeLookup | null>
  }

  async getThemeLookupByDomain(domain: string): Promise<ThemeLookup | null> {
    return Tenant.findOne(
      { 'whiteLabelConfig.customDomain': domain.toLowerCase(), deletedAt: { $exists: false } },
      { slug: 1, whiteLabelConfig: 1 },
    ).lean() as Promise<ThemeLookup | null>
  }
}

export const whiteLabelRepository = new WhiteLabelRepository()
