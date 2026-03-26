import apiClient from '@/lib/axios'
import { PRODUCT_ENDPOINTS } from '@/constants/endpoints'
import type { ApiSuccess } from '@/types'
import type { Product, CreateProductRequest } from '@/types/product.types'
import type { ApiMeta } from '@/types'
import type { ProductListParams } from '../types/types'

export interface ProductListResponse {
  products: Product[]
  meta: ApiMeta
}

export async function fetchProducts(params: ProductListParams): Promise<ProductListResponse> {
  const res = await apiClient.get<ApiSuccess<Product[]>>(PRODUCT_ENDPOINTS.LIST, { params })
  return {
    products: res.data.data,
    meta: res.data.meta ?? {},
  }
}

export async function fetchProduct(id: string): Promise<Product> {
  const res = await apiClient.get<ApiSuccess<Product>>(PRODUCT_ENDPOINTS.DETAIL(id))
  return res.data.data
}

export async function createProduct(body: CreateProductRequest): Promise<Product> {
  const res = await apiClient.post<ApiSuccess<Product>>(PRODUCT_ENDPOINTS.CREATE, body, {
    headers: {
      'X-Idempotency-Key': `create-product-${Date.now()}-${Math.random().toString(36).slice(2)}`,
    },
  })
  return res.data.data
}

export async function updateProduct(id: string, body: Partial<CreateProductRequest> & { status?: string }): Promise<Product> {
  const res = await apiClient.put<ApiSuccess<Product>>(PRODUCT_ENDPOINTS.UPDATE(id), body)
  return res.data.data
}

export async function deleteProduct(id: string): Promise<void> {
  await apiClient.delete(PRODUCT_ENDPOINTS.DELETE(id))
}
