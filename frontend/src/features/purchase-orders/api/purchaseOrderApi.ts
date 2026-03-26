import apiClient from '@/lib/axios'
import { PURCHASE_ORDER_ENDPOINTS } from '@/constants/endpoints'
import type {
  CreatePurchaseOrderInput,
  ListPurchaseOrdersParams,
  PaginatedPurchaseOrders,
  PurchaseOrderDetail,
  PurchaseOrderListItem,
  ReceivePurchaseOrderInput,
} from '../types'

interface ApiResponse<T> {
  success: true
  data: T
  meta?: {
    cursor?: string
    total?: number
  }
}

export const purchaseOrderApi = {
  async list(params?: ListPurchaseOrdersParams): Promise<PaginatedPurchaseOrders> {
    const { data } = await apiClient.get<ApiResponse<{ purchaseOrders: PurchaseOrderListItem[]; pagination: { nextCursor?: string; total: number } }>>(
      PURCHASE_ORDER_ENDPOINTS.LIST,
      { params },
    )

    return {
      purchaseOrders: data.data.purchaseOrders,
      nextCursor: data.data.pagination?.nextCursor ?? data.meta?.cursor,
      total: data.data.pagination?.total ?? data.meta?.total ?? 0,
    }
  },

  async getById(poId: string): Promise<PurchaseOrderDetail> {
    const { data } = await apiClient.get<ApiResponse<PurchaseOrderDetail>>(
      PURCHASE_ORDER_ENDPOINTS.DETAIL(poId),
    )
    return data.data
  },

  async create(payload: CreatePurchaseOrderInput) {
    const { data } = await apiClient.post<ApiResponse<unknown>>(
      PURCHASE_ORDER_ENDPOINTS.CREATE,
      payload,
    )
    return data.data
  },

  async submit(poId: string) {
    const { data } = await apiClient.post<ApiResponse<unknown>>(
      PURCHASE_ORDER_ENDPOINTS.SUBMIT(poId),
      {},
    )
    return data.data
  },

  async approve(poId: string) {
    const { data } = await apiClient.post<ApiResponse<unknown>>(
      PURCHASE_ORDER_ENDPOINTS.APPROVE(poId),
      {},
    )
    return data.data
  },

  async reject(poId: string, rejectionReason: string) {
    const { data } = await apiClient.post<ApiResponse<unknown>>(
      PURCHASE_ORDER_ENDPOINTS.REJECT(poId),
      { rejectionReason },
    )
    return data.data
  },

  async send(poId: string) {
    const { data } = await apiClient.post<ApiResponse<unknown>>(
      PURCHASE_ORDER_ENDPOINTS.SEND(poId),
      { sendViaEmail: true },
    )
    return data.data
  },

  async acknowledge(poId: string, acknowledgedDate: string) {
    const { data } = await apiClient.post<ApiResponse<unknown>>(
      PURCHASE_ORDER_ENDPOINTS.ACKNOWLEDGE(poId),
      { acknowledgedDate },
    )
    return data.data
  },

  async receive(poId: string, payload: ReceivePurchaseOrderInput) {
    const { data } = await apiClient.post<ApiResponse<unknown>>(
      PURCHASE_ORDER_ENDPOINTS.RECEIVE(poId),
      payload,
    )
    return data.data
  },

  async cancel(poId: string, cancellationReason: string) {
    const { data } = await apiClient.post<ApiResponse<unknown>>(
      PURCHASE_ORDER_ENDPOINTS.CANCEL(poId),
      { cancellationReason },
    )
    return data.data
  },

  async getPdf(poId: string): Promise<{ poId: string; poNumber: string; pdfUrl: string }> {
    const { data } = await apiClient.get<ApiResponse<{ poId: string; poNumber: string; pdfUrl: string }>>(
      PURCHASE_ORDER_ENDPOINTS.PDF(poId),
    )
    return data.data
  },
}
