import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { transactionApi } from '../api/transactionApi'
import type {
  ListTransactionsParams,
  CreateStockInBody,
  CreateStockOutBody,
  CreateTransferBody,
  CreateAdjustmentBody,
} from '../types'

export function useTransactions(params?: ListTransactionsParams) {
  return useQuery({
    queryKey: ['transactions', params],
    queryFn: () => transactionApi.list(params),
    staleTime: 2 * 60 * 1_000,
    retry: 1,
  })
}

export function useTransactionStats() {
  return useQuery({
    queryKey: ['transactions', 'stats'],
    queryFn: () => transactionApi.getStats(),
    staleTime: 2 * 60 * 1_000,
    retry: 1,
  })
}

export function useTransaction(id: string) {
  return useQuery({
    queryKey: ['transactions', id],
    queryFn: () => transactionApi.getById(id),
    enabled: !!id,
    staleTime: 5 * 60 * 1_000,
    retry: 1,
  })
}

export function useCreateStockIn() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: CreateStockInBody) => transactionApi.createStockIn(body),
    onSuccess: () => {
      // Stock-in changes: product quantities, transaction list, and all dashboard KPIs
      qc.invalidateQueries({ queryKey: ['transactions'] })
      qc.invalidateQueries({ queryKey: ['products'] })
      qc.invalidateQueries({ queryKey: ['dashboard'] })
    },
  })
}

export function useCreateTransfer() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: CreateTransferBody) => transactionApi.createTransfer(body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['transactions'] })
      qc.invalidateQueries({ queryKey: ['products'] })
      qc.invalidateQueries({ queryKey: ['dashboard'] })
      qc.invalidateQueries({ queryKey: ['warehouses'] })
    },
  })
}

export function useCreateStockOut() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: CreateStockOutBody) => transactionApi.createStockOut(body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['transactions'] })
      qc.invalidateQueries({ queryKey: ['products'] })
      qc.invalidateQueries({ queryKey: ['dashboard'] })
      qc.invalidateQueries({ queryKey: ['warehouses'] })
    },
  })
}

export function useCreateAdjustment() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: CreateAdjustmentBody) => transactionApi.createAdjustment(body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['transactions'] })
      qc.invalidateQueries({ queryKey: ['products'] })
      qc.invalidateQueries({ queryKey: ['dashboard'] })
      qc.invalidateQueries({ queryKey: ['warehouses'] })
    },
  })
}
