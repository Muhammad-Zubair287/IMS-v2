import apiClient from '@/lib/axios'
import { TRANSACTION_ENDPOINTS } from '@/constants/endpoints'
import type {
  TransactionResponse,
  TransactionStats,
  ListTransactionsParams,
  PaginatedTransactions,
  CreateStockInBody,
  CreateStockOutBody,
  CreateTransferBody,
  CreateAdjustmentBody,
} from '../types'

export const transactionApi = {
  list: async (params?: ListTransactionsParams): Promise<PaginatedTransactions> => {
    const { data } = await apiClient.get<{
      success: true
      data: TransactionResponse[]
      meta: { cursor?: string; total: number }
    }>(TRANSACTION_ENDPOINTS.LIST, { params })
    return {
      transactions: data.data,
      nextCursor: data.meta?.cursor,
      total: data.meta?.total ?? 0,
    }
  },

  getStats: async (): Promise<TransactionStats> => {
    const { data } = await apiClient.get<{ success: true; data: TransactionStats }>(
      TRANSACTION_ENDPOINTS.STATS,
    )
    return data.data
  },

  getById: async (id: string): Promise<TransactionResponse> => {
    const { data } = await apiClient.get<{ success: true; data: TransactionResponse }>(
      TRANSACTION_ENDPOINTS.DETAIL(id),
    )
    return data.data
  },

  createStockIn: async (body: CreateStockInBody): Promise<TransactionResponse> => {
    const { data } = await apiClient.post<{ success: true; data: TransactionResponse }>(
      TRANSACTION_ENDPOINTS.STOCK_IN,
      body,
      {
        headers: {
          'X-Idempotency-Key': `stock-in-${Date.now()}-${Math.random().toString(36).slice(2)}`,
        },
      },
    )
    return data.data
  },

  createTransfer: async (body: CreateTransferBody): Promise<TransactionResponse> => {
    const { data } = await apiClient.post<{ success: true; data: TransactionResponse }>(
      TRANSACTION_ENDPOINTS.TRANSFER,
      body,
      {
        headers: {
          'X-Idempotency-Key': `transfer-${Date.now()}-${Math.random().toString(36).slice(2)}`,
        },
      },
    )
    return data.data
  },

  createStockOut: async (body: CreateStockOutBody): Promise<TransactionResponse> => {
    const { data } = await apiClient.post<{ success: true; data: TransactionResponse }>(
      TRANSACTION_ENDPOINTS.STOCK_OUT,
      body,
      {
        headers: {
          'X-Idempotency-Key': `stock-out-${Date.now()}-${Math.random().toString(36).slice(2)}`,
        },
      },
    )
    return data.data
  },

  createAdjustment: async (body: CreateAdjustmentBody): Promise<TransactionResponse> => {
    const { data } = await apiClient.post<{ success: true; data: TransactionResponse }>(
      TRANSACTION_ENDPOINTS.ADJUSTMENT,
      body,
      {
        headers: {
          'X-Idempotency-Key': `adjustment-${Date.now()}-${Math.random().toString(36).slice(2)}`,
        },
      },
    )
    return data.data
  },
}
