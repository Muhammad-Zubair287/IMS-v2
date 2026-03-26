// Re-export shared types + add query/filter types specific to this feature
export type { Product, CreateProductRequest, ProductStatus, WarehouseStock } from '@/types/product.types'

export interface ProductListParams {
  cursor?: string
  limit?: number
  search?: string
  status?: 'active' | 'inactive' | 'discontinued'
  category?: string
  sort?: 'name' | 'sku' | 'createdAt' | 'costPrice'
  order?: 'asc' | 'desc'
  lowStock?: boolean
}
