export interface TransactionResponse {
  id: string
  tenantId: string
  type: string
  status: string
  productId: string
  sku: string
  productName: string
  warehouseId: string
  warehouseName: string
  toWarehouseId?: string
  toWarehouseName?: string
  quantity: number
  unitCost: number
  totalCost: number
  reference?: string
  notes?: string
  supplierId?: string
  performedBy: string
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

export interface ListTransactionsParams {
  cursor?: string
  limit?: number
  type?: string
  status?: string
  warehouseId?: string
  search?: string
  from?: string
  to?: string
}

export interface PaginatedTransactions {
  transactions: TransactionResponse[]
  nextCursor?: string
  total: number
}

export interface CreateStockInBody {
  productId: string
  warehouseId: string
  quantity: number
  unitCost: number
  supplierId?: string
  reference?: string
  notes?: string
  batchNumber?: string
  requiresApproval?: boolean
}

export interface CreateTransferBody {
  productId: string
  fromWarehouseId: string
  toWarehouseId: string
  quantity: number
  unitCost: number
  reference?: string
  notes?: string
  requiresApproval?: boolean
}

export interface CreateStockOutBody {
  productId: string
  warehouseId: string
  quantity: number
  unitCost: number
  reference?: string
  notes?: string
  requiresApproval?: boolean
}

export interface CreateAdjustmentBody {
  productId: string
  warehouseId: string
  quantity: number
  unitCost: number
  reference?: string
  notes: string
}
