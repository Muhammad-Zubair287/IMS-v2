export type ProductStatus = 'active' | 'inactive' | 'discontinued'
export type BarcodeType = 'ean13' | 'upc' | 'code128' | 'qr' | 'custom'

export interface WarehouseStock {
  warehouseId: string
  quantity: number
  location?: string
  minLevel?: number
}

export interface Product {
  id: string
  tenantId: string
  sku: string
  name: string
  description?: string
  category?: string
  tags: string[]
  status: ProductStatus
  unitOfMeasure: string
  weight?: number
  costPrice: number        // integer cents
  sellingPrice: number     // integer cents
  reorderPoint: number
  reorderQuantity: number
  barcode?: string
  supplierId?: string
  images: string[]
  totalQuantity: number
  warehouseStock: Array<{
    warehouseId: string
    quantity: number
    reservedQuantity: number
    location?: string
  }>
  amazonAsin?: string
  shopifyProductId?: string
  customFields?: Record<string, string | number | boolean>
  createdBy: string
  updatedBy?: string
  createdAt: string
  updatedAt: string
}

export interface CreateProductRequest {
  name: string
  sku?: string
  category?: string
  unitOfMeasure?: string
  costPrice: number
  sellingPrice?: number
  reorderPoint?: number
  reorderQuantity?: number
  initialQuantity?: number
  warehouseId?: string
  description?: string
  barcode?: string
  tags?: string[]
  supplierId?: string
  customFields?: Record<string, unknown>
}
