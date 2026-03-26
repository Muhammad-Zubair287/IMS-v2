import apiClient from '@/lib/axios'
import { STOCK_TAKE_ENDPOINTS } from '@/constants/endpoints'
import type {
  CreateStockTakeBody,
  ListStockTakesParams,
  PaginatedStockTakes,
  StockTakeAccuracy,
  StockTakeProgress,
  StockTakeResponse,
} from '../types'

interface ApiListResponse<T> {
  success: true
  data: T
  meta?: {
    cursor?: string
    total?: number
  }
}

export const stockTakeApi = {
  async create(body: CreateStockTakeBody): Promise<StockTakeResponse> {
    const { data } = await apiClient.post<ApiListResponse<StockTakeResponse>>(
      STOCK_TAKE_ENDPOINTS.CREATE,
      body,
      {
        headers: {
          'X-Idempotency-Key': `stock-take-${Date.now()}-${Math.random().toString(36).slice(2)}`,
        },
      },
    )
    return data.data
  },

  async list(params?: ListStockTakesParams): Promise<PaginatedStockTakes> {
    const { data } = await apiClient.get<ApiListResponse<StockTakeResponse[]>>(
      STOCK_TAKE_ENDPOINTS.LIST,
      { params },
    )

    return {
      stockTakes: data.data,
      nextCursor: data.meta?.cursor,
      total: data.meta?.total ?? 0,
    }
  },

  async getById(id: string): Promise<StockTakeResponse> {
    const { data } = await apiClient.get<ApiListResponse<StockTakeResponse>>(
      STOCK_TAKE_ENDPOINTS.DETAIL(id),
    )
    return data.data
  },

  async start(id: string): Promise<StockTakeResponse> {
    const { data } = await apiClient.patch<ApiListResponse<StockTakeResponse>>(
      STOCK_TAKE_ENDPOINTS.START(id),
      {},
    )
    return data.data
  },

  async reveal(id: string): Promise<StockTakeResponse> {
    const { data } = await apiClient.post<ApiListResponse<StockTakeResponse>>(
      STOCK_TAKE_ENDPOINTS.REVEAL(id),
      {},
    )
    return data.data
  },

  async submitForReview(id: string): Promise<StockTakeResponse> {
    const { data } = await apiClient.post<ApiListResponse<StockTakeResponse>>(
      STOCK_TAKE_ENDPOINTS.SUBMIT_FOR_REVIEW(id),
      {},
    )
    return data.data
  },

  async complete(id: string): Promise<StockTakeResponse> {
    const { data } = await apiClient.post<ApiListResponse<StockTakeResponse>>(
      STOCK_TAKE_ENDPOINTS.COMPLETE(id),
      {},
    )
    return data.data
  },

  async reopen(id: string): Promise<StockTakeResponse> {
    const { data } = await apiClient.post<ApiListResponse<StockTakeResponse>>(
      STOCK_TAKE_ENDPOINTS.REOPEN(id),
      {},
    )
    return data.data
  },

  async getProgress(id: string): Promise<StockTakeProgress> {
    const { data } = await apiClient.get<ApiListResponse<StockTakeProgress>>(
      STOCK_TAKE_ENDPOINTS.PROGRESS(id),
    )
    return data.data
  },

  async getAccuracy(id: string): Promise<StockTakeAccuracy> {
    const { data } = await apiClient.get<ApiListResponse<StockTakeAccuracy>>(
      STOCK_TAKE_ENDPOINTS.ACCURACY(id),
    )
    return data.data
  },
}
