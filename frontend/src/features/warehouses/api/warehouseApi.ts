import apiClient from '@/lib/axios'
import { WAREHOUSE_ENDPOINTS } from '@/constants/endpoints'
import type {
  WarehouseResponse,
  WarehouseSimple,
  ListWarehousesParams,
  PaginatedWarehouses,
  CreateWarehouseBody,
} from '../types'

export const warehouseApi = {
  list: async (params?: ListWarehousesParams): Promise<PaginatedWarehouses> => {
    const { data } = await apiClient.get<{
      success: true
      data: WarehouseResponse[]
      meta: { cursor?: string; total: number }
    }>(WAREHOUSE_ENDPOINTS.LIST, { params })
    return { warehouses: data.data, nextCursor: data.meta?.cursor, total: data.meta?.total ?? 0 }
  },

  listSimple: async (): Promise<WarehouseSimple[]> => {
    const { data } = await apiClient.get<{ success: true; data: WarehouseSimple[] }>(
      WAREHOUSE_ENDPOINTS.SIMPLE,
    )
    return data.data
  },

  getById: async (id: string): Promise<WarehouseResponse> => {
    const { data } = await apiClient.get<{ success: true; data: WarehouseResponse }>(
      WAREHOUSE_ENDPOINTS.DETAIL(id),
    )
    return data.data
  },

  create: async (body: CreateWarehouseBody): Promise<WarehouseResponse> => {
    const { data } = await apiClient.post<{ success: true; data: WarehouseResponse }>(
      WAREHOUSE_ENDPOINTS.CREATE,
      body,
      {
        headers: {
          'X-Idempotency-Key': `create-wh-${Date.now()}-${Math.random().toString(36).slice(2)}`,
        },
      },
    )
    return data.data
  },
}
