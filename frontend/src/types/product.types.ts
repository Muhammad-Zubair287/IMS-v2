export type ProductStatus = 'active' | 'inactive' | 'discontinued'
export type BarcodeType = 'ean13' | 'upc' | 'code128' | 'qr' | 'custom'

export interface WarehouseStock {
  warehouseId: string
  quantity: number
  location?: string
  minLevel?: number
}

export interface Product {
  productId: string
  tenantId: string
  sku: string
  name: string
  description?: string
  category: string
  subcategory?: string
  brand?: string
  unit: string
  purchasePrice: number
  sellingPrice?: number
  taxRate?: number
  barcode?: string
  barcodeType?: BarcodeType
  weight?: number
  dimensions?: { length: number; width: number; height: number }
  images?: string[]
  tags?: string[]
  status: ProductStatus
  totalQuantity: number
  minStockLevel: number
  maxStockLevel?: number
  reorderPoint?: number
  reorderQuantity?: number
  leadTimeDays?: number
  safetyStockDays?: number
  warehouseStock: WarehouseStock[]
  primarySupplierId?: string
  alternateSupplierIds?: string[]
  amazonAsin?: string
  shopifyProductId?: string
  erpProductCode?: string
  isPerishable?: boolean
  shelfLifeDays?: number
  storageRequirements?: string
  customFields?: Record<string, unknown>
  lastTransactionAt?: string
  createdBy: string
  createdAt: string
  updatedAt: string
}

export interface CreateProductRequest {
  sku?: string
  name: string
  category: string
  unit: string
  purchasePrice: number
  minStockLevel: number
  quantity?: number
  warehouseId?: string
  description?: string
  subcategory?: string
  brand?: string
  sellingPrice?: number
  barcode?: string
  tags?: string[]
}
