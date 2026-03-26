import { useQuery, useMutation, useQueryClient, keepPreviousData } from '@tanstack/react-query'
import { fetchProducts, fetchProduct, createProduct, updateProduct, deleteProduct } from '../api/products.api'
import type { ProductListParams } from '../types/types'
import type { CreateProductRequest } from '@/types/product.types'

export const PRODUCTS_QUERY_KEY = 'products'

export function useProducts(params: ProductListParams = {}) {
  return useQuery({
    queryKey: [PRODUCTS_QUERY_KEY, params],
    queryFn: () => fetchProducts(params),
    placeholderData: keepPreviousData,
    staleTime: 1000 * 60 * 2,
  })
}

export function useProduct(id: string) {
  return useQuery({
    queryKey: [PRODUCTS_QUERY_KEY, id],
    queryFn: () => fetchProduct(id),
    enabled: !!id,
    staleTime: 1000 * 60 * 2,
  })
}

export function useCreateProduct() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: CreateProductRequest) => createProduct(body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: [PRODUCTS_QUERY_KEY] })
      qc.invalidateQueries({ queryKey: ['dashboard'] })
    },
  })
}

export function useUpdateProduct() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: Partial<CreateProductRequest> & { status?: string } }) =>
      updateProduct(id, body),
    onSuccess: (_data, { id }) => {
      qc.invalidateQueries({ queryKey: [PRODUCTS_QUERY_KEY] })
      qc.invalidateQueries({ queryKey: [PRODUCTS_QUERY_KEY, id] })
      qc.invalidateQueries({ queryKey: ['dashboard'] })
    },
  })
}

export function useDeleteProduct() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => deleteProduct(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: [PRODUCTS_QUERY_KEY] })
      qc.invalidateQueries({ queryKey: ['dashboard'] })
    },
  })
}
