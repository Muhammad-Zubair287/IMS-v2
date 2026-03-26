import type { Feature } from '@/constants'

declare global {
  namespace Express {
    interface User {
      sub: string
      // tenantId is absent for platform admin tokens (isAdmin: true)
      tenantId: string
      role: string
      tier: string
      warehouseIds: string[]
      features: Record<Feature, boolean>
      limits: {
        maxUsers: number
        maxWarehouses: number
        maxSkus: number
        maxTransactionsPerMonth: number
      }
      iat: number
      exp: number
      // Platform admin token fields
      isAdmin?: boolean
      type?: 'platform' | 'tenant'
      email?: string
      name?: string
      permissions?: string[]
      iss?: string
      aud?: string
      // Impersonation fields (platform portal only)
      impersonatedBy?: string
      impersonationSessionId?: string
    }

    interface Request {
      user?: User
      tenant?: {
        id: string
        plan: string
        status: string
      }
      apiKeyAuth?: {
        keyId: string
        tenantId: string
        scopes: string[]
      }
      requestId?: string
    }
  }
}
