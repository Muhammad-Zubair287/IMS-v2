import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { warehouseApi } from '../api/warehouseApi'
import type { ListWarehousesParams, CreateWarehouseBody } from '../types'

export function useWarehouses(params?: ListWarehousesParams) {
  return useQuery({
    queryKey: ['warehouses', params],
    queryFn: () => warehouseApi.list(params),
    staleTime: 5 * 60 * 1_000,
    retry: 1,
  })
}

export function useWarehousesSimple() {
  return useQuery({
    queryKey: ['warehouses', 'simple'],
    queryFn: () => warehouseApi.listSimple(),
    staleTime: 10 * 60 * 1_000,
    retry: 1,
  })
}

export function useWarehouse(id: string) {
  return useQuery({
    queryKey: ['warehouses', id],
    queryFn: () => warehouseApi.getById(id),
    enabled: !!id,
    staleTime: 5 * 60 * 1_000,
    retry: 1,
  })
}

export function useCreateWarehouse() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: CreateWarehouseBody) => warehouseApi.create(body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['warehouses'] })
      qc.invalidateQueries({ queryKey: ['dashboard'] })
    },
  })
}
