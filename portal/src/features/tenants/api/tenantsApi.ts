import api from '@/lib/axios'
import { PLATFORM_ENDPOINTS } from '@/constants/endpoints'
import type { ApiSuccess, Tenant, TenantUsage } from '@/types'

export interface TenantListResponse {
  tenants: Tenant[]
}

export interface TenantDetailResponse {
  tenant: Tenant
  usage: TenantUsage
}

export interface ImpersonateResponse {
  impersonationToken: string
  expiresAt: string
  tenantId: string
  tenantName: string
  sessionId?: string
}

export interface CreateTenantInput {
  name: string
  slug: string
  ownerEmail: string
  adminFirstName: string
  adminLastName: string
  tier: 'starter' | 'growth' | 'enterprise'
  industry: 'retail' | 'manufacturing' | 'wholesale' | 'ecommerce' | 'healthcare' | 'distribution' | 'other'
  trialDays?: number
}

export const tenantsApi = {
  listTenants: async (params: {
    status?: string
    tier?: string
    search?: string
    cursor?: string
    limit?: number
  }) => {
    const { data } = await api.get<ApiSuccess<TenantListResponse>>(PLATFORM_ENDPOINTS.TENANTS, {
      params,
    })
    return { tenants: data.data.tenants, meta: data.meta }
  },

  searchTenants: async (params: { q: string; limit?: number }) => {
    const { data } = await api.get<ApiSuccess<{ tenants: Tenant[] }>>(PLATFORM_ENDPOINTS.TENANTS_SEARCH, {
      params,
    })
    return data.data.tenants
  },

  getTenant: async (tenantId: string): Promise<TenantDetailResponse> => {
    const { data } = await api.get<ApiSuccess<TenantDetailResponse>>(
      PLATFORM_ENDPOINTS.TENANT(tenantId),
    )
    return data.data
  },

  updateStatus: async (tenantId: string, status: string, reason: string) => {
    const { data } = await api.patch<ApiSuccess<{ tenant: Tenant }>>(
      PLATFORM_ENDPOINTS.TENANT_STATUS(tenantId),
      { status, reason },
    )
    return data.data
  },

  extendTrial: async (tenantId: string, days: number, reason: string) => {
    const { data } = await api.post<ApiSuccess<{ tenant: Tenant }>>(
      PLATFORM_ENDPOINTS.TENANT_EXTEND_TRIAL(tenantId),
      { days, reason },
    )
    return data.data
  },

  overridePlan: async (tenantId: string, tier: string, reason: string) => {
    const { data } = await api.patch<ApiSuccess<{ tenant: Tenant }>>(
      PLATFORM_ENDPOINTS.TENANT_PLAN(tenantId),
      { tier, reason },
    )
    return data.data
  },

  createTenant: async (payload: CreateTenantInput) => {
    const { data } = await api.post<ApiSuccess<{ tenant: Tenant }>>(PLATFORM_ENDPOINTS.TENANTS, payload)
    return data.data.tenant
  },

  listTenantUsers: async (tenantId: string) => {
    const { data } = await api.get<ApiSuccess<{ users: Array<Record<string, unknown>> }>>(
      PLATFORM_ENDPOINTS.TENANT_USERS(tenantId),
    )
    return data.data.users
  },

  listTenantActivity: async (tenantId: string) => {
    const { data } = await api.get<ApiSuccess<{ activity: Array<Record<string, unknown>> }>>(
      PLATFORM_ENDPOINTS.TENANT_ACTIVITY(tenantId),
    )
    return data.data.activity
  },

  listTenantNotes: async (tenantId: string) => {
    const { data } = await api.get<ApiSuccess<{ notes: Array<Record<string, unknown>> }>>(
      PLATFORM_ENDPOINTS.TENANT_NOTES(tenantId),
    )
    return data.data.notes
  },

  createTenantNote: async (tenantId: string, note: string) => {
    const { data } = await api.post<ApiSuccess<{ note: Record<string, unknown> }>>(
      PLATFORM_ENDPOINTS.TENANT_NOTES(tenantId),
      { note },
    )
    return data.data.note
  },

  sendTenantMessage: async (tenantId: string, subject: string, message: string) => {
    const { data } = await api.post<ApiSuccess<{ delivered: boolean }>>(
      PLATFORM_ENDPOINTS.TENANT_MESSAGE(tenantId),
      { subject, message },
    )
    return data.data
  },

  impersonate: async (tenantId: string): Promise<ImpersonateResponse> => {
    const { data } = await api.post<ApiSuccess<ImpersonateResponse>>(
      PLATFORM_ENDPOINTS.TENANT_IMPERSONATE(tenantId),
    )
    return data.data
  },

  startImpersonation: async (payload: { tenantId: string; role: string; reason: string; reasonNotes?: string }): Promise<ImpersonateResponse> => {
    const { data } = await api.post<ApiSuccess<ImpersonateResponse>>(PLATFORM_ENDPOINTS.IMPERSONATION_START, payload)
    return data.data
  },

  endImpersonation: async (sessionId: string) => {
    const { data } = await api.delete<ApiSuccess<{ session: Record<string, unknown> }>>(PLATFORM_ENDPOINTS.IMPERSONATION_END(sessionId))
    return data.data.session
  },
}
