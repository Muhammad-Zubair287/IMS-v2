import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { stockTakeApi } from '../api/stockTakeApi'
import type { CreateStockTakeBody, ListStockTakesParams } from '../types'

export function useStockTakes(params?: ListStockTakesParams) {
  return useQuery({
    queryKey: ['stock-takes', params],
    queryFn: () => stockTakeApi.list(params),
    staleTime: 60_000,
    retry: 1,
  })
}

export function useStockTake(id: string) {
  return useQuery({
    queryKey: ['stock-takes', id],
    queryFn: () => stockTakeApi.getById(id),
    enabled: !!id,
    staleTime: 60_000,
    retry: 1,
  })
}

export function useCreateStockTake() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (body: CreateStockTakeBody) => stockTakeApi.create(body),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['stock-takes'] })
    },
  })
}

function useStockTakeMutation<TData>(
  mutationFn: (id: string) => Promise<TData>,
) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['stock-takes'] })
    },
  })
}

export function useStartStockTake() {
  return useStockTakeMutation(stockTakeApi.start)
}

export function useRevealStockTake() {
  return useStockTakeMutation(stockTakeApi.reveal)
}

export function useSubmitStockTakeForReview() {
  return useStockTakeMutation(stockTakeApi.submitForReview)
}

export function useCompleteStockTake() {
  return useStockTakeMutation(stockTakeApi.complete)
}

export function useReopenStockTake() {
  return useStockTakeMutation(stockTakeApi.reopen)
}
