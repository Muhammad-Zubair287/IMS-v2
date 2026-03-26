export interface PurchaseOrderListItem {
  poId: string
  poNumber: string
  supplierId: string
  status: string
  totalCents: number
  incomingQty: number
  createdAt: string
}

export interface PurchaseOrderLine {
  productId: string
  sku: string
  quantity: number
  unitPrice: number
  totalPrice: number
  receivedQty: number
  status: string
}

export interface PurchaseOrderDetail {
  poId: string
  poNumber: string
  status: string
  supplierId: string
  warehouseId: string
  lines: PurchaseOrderLine[]
  subtotal: number
  tax: number
  shipping: number
  total: number
  incomingQty: number
  orderDate: string
  expectedDeliveryDate: string
  actualDeliveryDate?: string
  sentAt?: string
  acknowledgedAt?: string
  cancelledAt?: string
  createdBy: string
  sentBy?: string
  approvedBy?: string
  cancelledBy?: string
  notes?: string
  attachments: string[]
  createdAt: string
  updatedAt: string
}

export interface ListPurchaseOrdersParams {
  cursor?: string
  limit?: number
  status?: string
  supplierId?: string
  warehouseId?: string
  search?: string
}

export interface PaginatedPurchaseOrders {
  purchaseOrders: PurchaseOrderListItem[]
  nextCursor?: string
  total: number
}

export interface CreatePurchaseOrderInput {
  supplierId: string
  warehouseId: string
  lines: Array<{
    productId: string
    sku: string
    quantity: number
    unitPrice: number
  }>
  orderDate?: string
  expectedDeliveryDate: string
  attachments?: string[]
  notes?: string
}

export interface ReceivePurchaseOrderInput {
  lines: Array<{
    lineIndex: number
    receivedQty: number
    notes?: string
  }>
  grn: {
    grnNumber?: string
    notes?: string
    attachments?: string[]
  }
}
