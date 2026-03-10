import type { Feature } from '@/constants'

declare global {
  namespace Express {
    interface User {
      sub: string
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
      requestId?: string
    }
  }
}
