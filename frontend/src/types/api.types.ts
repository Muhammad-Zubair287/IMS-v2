// Standard API envelope types — matches backend response contracts

export interface ApiSuccess<T> {
  success: true
  data: T
  meta?: ApiMeta
}

export interface ApiError {
  success: false
  error: {
    code: string
    message: string
    field?: string
    details?: Record<string, unknown>
    feature?: string
    currentTier?: string
    requiredTier?: string
    upgradeUrl?: string
  }
}

export interface ApiMeta {
  cursor?: string
  total?: number
  page?: number
}

export type ApiResponse<T> = ApiSuccess<T> | ApiError

// Cursor-based pagination query params
export interface PaginationParams {
  cursor?: string
  limit?: number
  sort?: string
  order?: 'asc' | 'desc'
}

// Generic filter params
export interface FilterParams {
  search?: string
  [key: string]: string | number | boolean | undefined
}
