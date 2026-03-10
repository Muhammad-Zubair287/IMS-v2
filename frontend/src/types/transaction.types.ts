export type TransactionType =
  | 'STOCK_IN'
  | 'STOCK_OUT'
  | 'TRANSFER'
  | 'ADJUSTMENT'
  | 'RETURN_IN'
  | 'RETURN_OUT'
  | 'DAMAGED'
  | 'PRODUCTION'
  | 'IOT_AUTO'

export type TransactionStatus =
  | 'completed'
  | 'pending_approval'
  | 'approved'
  | 'rejected'
  | 'reversed'

export type ReasonCode =
  | 'damaged_in_transit'
  | 'expired'
  | 'miscounted'
  | 'shrinkage'
  | 'other'

export interface Transaction {
  transactionId: string
  tenantId: string
  type: TransactionType
  status: TransactionStatus
  productId: string
  productSku: string
  quantity: number
  warehouseId: string
  fromWarehouseId?: string
  toWarehouseId?: string
  qtyBefore: number
  qtyAfter: number
  totalQtyBefore: number
  totalQtyAfter: number
  referenceType?: string
  referenceNumber?: string
  supplierId?: string
  unitCost?: number
  totalCost?: number
  reason?: string
  reasonCode?: ReasonCode
  approvedBy?: string
  approvedAt?: string
  rejectedBy?: string
  rejectedAt?: string
  rejectionReason?: string
  reversalOf?: string
  reversedBy?: string
  batchNumber?: string
  expiryDate?: string
  iotDeviceId?: string
  notes?: string
  attachments?: string[]
  createdBy: string
  createdAt: string
  ipAddress: string
  userAgent: string
}
