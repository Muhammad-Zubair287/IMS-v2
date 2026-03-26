export interface GrnListItem {
  grnId: string
  grnNumber: string
  poNumber: string
  supplierId: string
  status: string
  totalCents: number
  receivedDate?: string
  createdAt: string
}

export interface GrnDetailItem {
  poLineIndex: number
  productId: string
  sku: string
  quantity: number
  receivedQty: number
  rejectedQty: number
  status: string
  unitPrice: number
  totalPrice: number
  notes?: string
}

export interface GrnDetail {
  grnId: string
  grnNumber: string
  status: string
  poId: string
  poNumber: string
  supplierId: string
  warehouseId: string
  items: GrnDetailItem[]
  subtotal: number
  tax: number
  shipping: number
  total: number
  receivedDate?: string
  verifiedDate?: string
  rejectionReason?: string
  notes?: string
  attachments: string[]
  createdBy: string
  verifiedBy?: string
  rejectedBy?: string
  createdAt: string
  updatedAt: string
}

export interface ListGrnsParams {
  cursor?: string
  limit?: number
  status?: string
  poId?: string
  supplierId?: string
  warehouseId?: string
  search?: string
}

export interface PaginatedGrns {
  grnList: GrnListItem[]
  nextCursor?: string
  total: number
}
