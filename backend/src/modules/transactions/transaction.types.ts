export interface TransactionResponse {
  id: string
  tenantId: string
  type: string
  status: string
  productId: string
  sku: string
  productName: string
  warehouseId: string
  warehouseName: string      // resolved from warehouseId
  toWarehouseId?: string
  toWarehouseName?: string   // resolved from toWarehouseId
  quantity: number
  unitCost: number           // cents
  totalCost: number          // cents
  reference?: string
  notes?: string
  supplierId?: string
  performedBy: string
  performedByName?: string   // optional: resolved user name
  approvedBy?: string
  approvedAt?: string
  rejectedBy?: string
  rejectedAt?: string
  rejectionReason?: string
  createdAt: string
  updatedAt: string
}

export interface TransactionStats {
  todayCount: number
  todayStockInValueCents: number
  todayStockOutValueCents: number
  pendingCount: number
}
