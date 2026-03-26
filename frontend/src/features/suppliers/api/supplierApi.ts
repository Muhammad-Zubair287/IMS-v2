import apiClient from '@/lib/axios'
import { SUPPLIER_ENDPOINTS } from '@/constants/endpoints'
import type {
  CreateSupplierInput,
  ListSuppliersParams,
  PaginatedSuppliers,
  SupplierResponse,
  SupplierScorecard,
  UpdateSupplierInput,
} from '../types'

export const supplierApi = {
  list: async (params?: ListSuppliersParams): Promise<PaginatedSuppliers> => {
    const { data } = await apiClient.get<{
      success: true
      data: SupplierResponse[]
      meta: { cursor?: string; total: number }
    }>(SUPPLIER_ENDPOINTS.LIST, { params })
    return { suppliers: data.data, nextCursor: data.meta?.cursor, total: data.meta?.total ?? 0 }
  },

  getById: async (id: string): Promise<SupplierResponse> => {
    const { data } = await apiClient.get<{ success: true; data: SupplierResponse }>(
      SUPPLIER_ENDPOINTS.DETAIL(id),
    )
    return data.data
  },

  create: async (payload: CreateSupplierInput): Promise<SupplierResponse> => {
    const { data } = await apiClient.post<{ success: true; data: SupplierResponse }>(
      SUPPLIER_ENDPOINTS.CREATE,
      payload,
    )
    return data.data
  },

  update: async (id: string, payload: UpdateSupplierInput): Promise<SupplierResponse> => {
    const { data } = await apiClient.patch<{ success: true; data: SupplierResponse }>(
      SUPPLIER_ENDPOINTS.UPDATE(id),
      payload,
    )
    return data.data
  },

  approve: async (id: string): Promise<SupplierResponse> => {
    const { data } = await apiClient.post<{ success: true; data: SupplierResponse }>(
      SUPPLIER_ENDPOINTS.APPROVE(id),
      {},
    )
    return data.data
  },

  blacklist: async (id: string): Promise<SupplierResponse> => {
    const { data } = await apiClient.post<{ success: true; data: SupplierResponse }>(
      SUPPLIER_ENDPOINTS.BLACKLIST(id),
      {},
    )
    return data.data
  },

  unblacklist: async (id: string): Promise<SupplierResponse> => {
    const { data } = await apiClient.post<{ success: true; data: SupplierResponse }>(
      SUPPLIER_ENDPOINTS.UNBLACKLIST(id),
      {},
    )
    return data.data
  },

  getScorecard: async (id: string): Promise<SupplierScorecard> => {
    const { data } = await apiClient.get<{ success: true; data: SupplierScorecard }>(
      SUPPLIER_ENDPOINTS.SCORECARD(id),
    )
    return data.data
  },
}
