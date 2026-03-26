import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supplierApi } from '../api/supplierApi'
import type { CreateSupplierInput, ListSuppliersParams, UpdateSupplierInput } from '../types'

export function useSuppliers(params?: ListSuppliersParams) {
  return useQuery({
    queryKey: ['suppliers', params],
    queryFn: () => supplierApi.list(params),
    staleTime: 5 * 60 * 1_000,
    retry: 1,
  })
}

export function useSupplier(id: string) {
  return useQuery({
    queryKey: ['suppliers', id],
    queryFn: () => supplierApi.getById(id),
    enabled: !!id,
    staleTime: 5 * 60 * 1_000,
    retry: 1,
  })
}

export function useSupplierScorecard(id: string) {
  return useQuery({
    queryKey: ['suppliers', id, 'scorecard'],
    queryFn: () => supplierApi.getScorecard(id),
    enabled: !!id,
    staleTime: 5 * 60 * 1_000,
    retry: 1,
  })
}

function useSupplierMutation<TInput>(mutationFn: (input: TInput) => Promise<unknown>) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['suppliers'] })
    },
  })
}

export function useCreateSupplier() {
  return useSupplierMutation<CreateSupplierInput>(supplierApi.create)
}

export function useUpdateSupplier() {
  return useSupplierMutation<{ id: string; payload: UpdateSupplierInput }>(({ id, payload }) =>
    supplierApi.update(id, payload),
  )
}

export function useApproveSupplier() {
  return useSupplierMutation<string>(supplierApi.approve)
}

export function useBlacklistSupplier() {
  return useSupplierMutation<string>(supplierApi.blacklist)
}

export function useUnblacklistSupplier() {
  return useSupplierMutation<string>(supplierApi.unblacklist)
}
