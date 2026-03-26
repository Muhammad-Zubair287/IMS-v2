export type PendingMutationStatus = 'pending' | 'pushed' | 'failed'
export type SyncPushResultStatus = 'success' | 'duplicate' | 'failed' | 'rejected'

export interface MobileSyncMeta {
  lastSyncAt?: string
  serverTime?: string
  syncCursor?: string
}

export interface MobilePendingMutation {
  id: string
  type:
    | 'transaction.create'
    | 'transaction.approve'
    | 'stock_take.line_count'
    | 'stock_take.line_recount'
    | 'product.update'
    | 'notification.mark_read'
    | 'notification.dismiss'
  idempotencyKey: string
  payload: Record<string, unknown>
  createdAt: string
  attempts: number
  lastError?: string
  status: PendingMutationStatus
}

export interface MobileSyncPushRequest {
  mutations: Array<{
    id: string
    type: MobilePendingMutation['type']
    idempotencyKey: string
    payload: Record<string, unknown>
    createdAt: string
  }>
}

export interface MobileSyncPushResponse {
  results: Array<{
    id: string
    status: SyncPushResultStatus
    error?: {
      code: string
      message: string
    }
  }>
  syncMeta: {
    accepted: number
    rejected: number
    duplicate: number
    failed: number
    totalSubmitted: number
  }
}

export interface MobileSyncPullResponse {
  products?: {
    created?: unknown[]
    updated?: unknown[]
    deletedIds?: string[]
  }
  warehouses?: {
    created?: unknown[]
    updated?: unknown[]
    deletedIds?: string[]
  }
  stockLevels?: {
    updated?: unknown[]
  }
  transactions?: {
    created?: unknown[]
  }
  suppliers?: {
    created?: unknown[]
    updated?: unknown[]
    deletedIds?: string[]
  }
  notifications?: {
    created?: unknown[]
  }
  syncMeta: {
    serverTime: string
    hasMore: boolean
    nextCursor?: string
    totalChanges: number
  }
}

export interface MobileEtagCacheEntry<TPayload> {
  etag: string
  payload: TPayload
  fetchedAt: string
}

export interface MobileDeltaPayload {
  createdIds: string[]
  updatedIds: string[]
  deletedIds: string[]
}

export interface MobileMutationQueueItem {
  idempotencyKey: string
  op: string
  entityId: string
  payload: Record<string, unknown>
  enqueuedAt: string
  attemptCount: number
}
