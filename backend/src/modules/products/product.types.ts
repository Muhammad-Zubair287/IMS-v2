export interface ProductResponse {
  id: string
  tenantId: string
  sku: string
  name: string
  description?: string
  category?: string
  tags: string[]
  status: string
  unitOfMeasure: string
  weight?: number
  costPrice: number    // integer cents
  sellingPrice: number // integer cents
  reorderPoint: number
  reorderQuantity: number
  barcode?: string
  supplierId?: string
  images: string[]
  totalQuantity: number
  warehouseStock: {
    warehouseId: string
    quantity: number
    reservedQuantity: number
    location?: string
  }[]
  amazonAsin?: string
  shopifyProductId?: string
  customFields?: Record<string, string | number | boolean>
  createdBy: string
  updatedBy?: string
  createdAt: string
  updatedAt: string
}

export interface ListProductsQuery {
  cursor?: string
  limit?: number
  search?: string
  status?: 'active' | 'inactive' | 'discontinued'
  category?: string
  sort?: 'name' | 'sku' | 'createdAt' | 'costPrice'
  order?: 'asc' | 'desc'
  lowStock?: boolean
}

export interface CreateProductBody {
  name: string
  sku?: string
  category?: string
  unitOfMeasure?: string
  costPrice: number
  sellingPrice?: number
  reorderPoint?: number
  reorderQuantity?: number
  description?: string
  barcode?: string
  tags?: string[]
  warehouseId?: string
  initialQuantity?: number
  supplierId?: string
}

export interface UpdateProductBody {
  name?: string
  description?: string
  category?: string
  unitOfMeasure?: string
  costPrice?: number
  sellingPrice?: number
  reorderPoint?: number
  reorderQuantity?: number
  barcode?: string
  tags?: string[]
  status?: 'active' | 'inactive' | 'discontinued'
  supplierId?: string
}
