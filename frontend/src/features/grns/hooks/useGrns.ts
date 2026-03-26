import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { grnApi } from '../api/grnApi'
import type { ListGrnsParams } from '../types'

export function useGrns(params?: ListGrnsParams) {
  return useQuery({
    queryKey: ['grns', params],
    queryFn: () => grnApi.list(params),
    staleTime: 60_000,
    retry: 1,
  })
}

export function useGrn(grnId: string) {
  return useQuery({
    queryKey: ['grns', grnId],
    queryFn: () => grnApi.getById(grnId),
    enabled: !!grnId,
    staleTime: 60_000,
    retry: 1,
  })
}

export function useGrnsByPurchaseOrder(poId: string) {
  return useQuery({
    queryKey: ['grns', 'po', poId],
    queryFn: () => grnApi.listByPurchaseOrder(poId),
    enabled: !!poId,
    staleTime: 60_000,
    retry: 1,
  })
}

function useGrnMutation<TInput>(mutationFn: (input: TInput) => Promise<unknown>) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['grns'] })
      queryClient.invalidateQueries({ queryKey: ['purchase-orders'] })
    },
  })
}

export function useVerifyGrn() {
  return useGrnMutation<string>(grnApi.verify)
}

export function useRejectGrn() {
  return useGrnMutation<{ grnId: string; reason: string }>(({ grnId, reason }) => grnApi.reject(grnId, reason))
}

export function useArchiveGrn() {
  return useGrnMutation<string>(grnApi.archive)
}
