import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { purchaseOrderApi } from '../api/purchaseOrderApi'
import type { CreatePurchaseOrderInput, ListPurchaseOrdersParams, ReceivePurchaseOrderInput } from '../types'

export function usePurchaseOrders(params?: ListPurchaseOrdersParams) {
  return useQuery({
    queryKey: ['purchase-orders', params],
    queryFn: () => purchaseOrderApi.list(params),
    staleTime: 60_000,
    retry: 1,
  })
}

export function usePurchaseOrder(poId: string) {
  return useQuery({
    queryKey: ['purchase-orders', poId],
    queryFn: () => purchaseOrderApi.getById(poId),
    enabled: !!poId,
    staleTime: 60_000,
    retry: 1,
  })
}

function usePurchaseOrderMutation<TInput>(mutationFn: (input: TInput) => Promise<unknown>) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['purchase-orders'] })
      queryClient.invalidateQueries({ queryKey: ['grns'] })
    },
  })
}

export function useCreatePurchaseOrder() {
  return usePurchaseOrderMutation<CreatePurchaseOrderInput>(purchaseOrderApi.create)
}

export function useSubmitPurchaseOrder() {
  return usePurchaseOrderMutation<string>(purchaseOrderApi.submit)
}

export function useApprovePurchaseOrder() {
  return usePurchaseOrderMutation<string>(purchaseOrderApi.approve)
}

export function useRejectPurchaseOrder() {
  return usePurchaseOrderMutation<{ poId: string; reason: string }>(({ poId, reason }) => purchaseOrderApi.reject(poId, reason))
}

export function useSendPurchaseOrder() {
  return usePurchaseOrderMutation<string>(purchaseOrderApi.send)
}

export function useAcknowledgePurchaseOrder() {
  return usePurchaseOrderMutation<{ poId: string; acknowledgedDate: string }>(({ poId, acknowledgedDate }) =>
    purchaseOrderApi.acknowledge(poId, acknowledgedDate),
  )
}

export function useReceivePurchaseOrder() {
  return usePurchaseOrderMutation<{ poId: string; payload: ReceivePurchaseOrderInput }>(({ poId, payload }) =>
    purchaseOrderApi.receive(poId, payload),
  )
}

export function useCancelPurchaseOrder() {
  return usePurchaseOrderMutation<{ poId: string; reason: string }>(({ poId, reason }) =>
    purchaseOrderApi.cancel(poId, reason),
  )
}
