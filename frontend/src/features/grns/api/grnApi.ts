import apiClient from '@/lib/axios'
import { GRN_ENDPOINTS } from '@/constants/endpoints'
import type { GrnDetail, GrnListItem, ListGrnsParams, PaginatedGrns } from '../types'

interface ApiResponse<T> {
  success: true
  data: T
  meta?: {
    cursor?: string
    total?: number
  }
}

export const grnApi = {
  async list(params?: ListGrnsParams): Promise<PaginatedGrns> {
    const { data } = await apiClient.get<ApiResponse<{ grnList: GrnListItem[]; pagination: { nextCursor?: string; total: number } }>>(
      GRN_ENDPOINTS.LIST,
      { params },
    )

    return {
      grnList: data.data.grnList,
      nextCursor: data.data.pagination?.nextCursor ?? data.meta?.cursor,
      total: data.data.pagination?.total ?? data.meta?.total ?? 0,
    }
  },

  async getById(grnId: string): Promise<GrnDetail> {
    const { data } = await apiClient.get<ApiResponse<GrnDetail>>(GRN_ENDPOINTS.DETAIL(grnId))
    return data.data
  },

  async listByPurchaseOrder(poId: string): Promise<GrnDetail[]> {
    const { data } = await apiClient.get<ApiResponse<GrnDetail[]>>(GRN_ENDPOINTS.LIST_BY_PO(poId))
    return data.data
  },

  async verify(grnId: string) {
    const { data } = await apiClient.post<ApiResponse<unknown>>(GRN_ENDPOINTS.VERIFY(grnId), {})
    return data.data
  },

  async reject(grnId: string, rejectionReason: string) {
    const { data } = await apiClient.post<ApiResponse<unknown>>(GRN_ENDPOINTS.REJECT(grnId), { rejectionReason })
    return data.data
  },

  async archive(grnId: string) {
    const { data } = await apiClient.post<ApiResponse<unknown>>(GRN_ENDPOINTS.ARCHIVE(grnId), {})
    return data.data
  },

  async getPdf(grnId: string): Promise<{ grnId: string; grnNumber: string; pdfUrl: string }> {
    const { data } = await apiClient.get<ApiResponse<{ grnId: string; grnNumber: string; pdfUrl: string }>>(GRN_ENDPOINTS.PDF(grnId))
    return data.data
  },
}
