export interface MobileMetaResponse {
  plan: string
  limits: {
    maxUsers: number
    maxWarehouses: number
    maxSkus: number
    maxTransactionsPerMonth: number
  }
  features: Record<string, boolean>
  sync: {
    maxMutationsPerPush: number
    maxBarcodesPerBatchScan: number
    maxDeltaRecordsPerCollection: number
    maxBackdatedHours: number
  }
  serverTime: string
}

export interface MobileSyncQuery {
  since?: string
  warehouses?: string
  cursor?: string
}

export interface MobileSyncResponse {
  products: {
    created: any[]
    updated: any[]
    deletedIds: string[]
  }
  warehouses: {
    created: any[]
    updated: any[]
    deletedIds: string[]
  }
  stockLevels: {
    updated: any[]
  }
  transactions: {
    created: any[]
  }
  suppliers: {
    created: any[]
    updated: any[]
    deletedIds: string[]
  }
  notifications: {
    created: any[]
  }
}

export interface MobileSyncMeta {
  serverTime: string
  hasMore: boolean
  nextCursor: string | null
  totalChanges: number
}

export interface MobileMutationResult {
  id: string
  status: 'success' | 'duplicate' | 'failed' | 'rejected'
  serverEntityId?: string
  serverUpdatedAt?: string
  error?: {
    code: string
    message: string
  }
}
