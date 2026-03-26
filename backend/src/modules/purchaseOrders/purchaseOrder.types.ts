import type { z } from 'zod'
import type {
  createPurchaseOrderSchema,
  updatePurchaseOrderSchema,
  listPurchaseOrdersSchema,
  submitPurchaseOrderSchema,
  approvePurchaseOrderSchema,
  rejectPurchaseOrderSchema,
  sendPurchaseOrderSchema,
  acknowledgePurchaseOrderSchema,
  receivePurchaseOrderSchema,
  markInvoicedSchema,
  markPaidSchema,
  cancelPurchaseOrderSchema,
} from './purchaseOrder.schema'

export type CreatePurchaseOrderInput = z.infer<typeof createPurchaseOrderSchema>
export type UpdatePurchaseOrderInput = z.infer<typeof updatePurchaseOrderSchema>
export type ListPurchaseOrdersInput = z.infer<typeof listPurchaseOrdersSchema>
export type SubmitPurchaseOrderInput = z.infer<typeof submitPurchaseOrderSchema>
export type ApprovePurchaseOrderInput = z.infer<typeof approvePurchaseOrderSchema>
export type RejectPurchaseOrderInput = z.infer<typeof rejectPurchaseOrderSchema>
export type SendPurchaseOrderInput = z.infer<typeof sendPurchaseOrderSchema>
export type AcknowledgePurchaseOrderInput = z.infer<typeof acknowledgePurchaseOrderSchema>
export type ReceivePurchaseOrderInput = z.infer<typeof receivePurchaseOrderSchema>
export type MarkInvoicedInput = z.infer<typeof markInvoicedSchema>
export type MarkPaidInput = z.infer<typeof markPaidSchema>
export type CancelPurchaseOrderInput = z.infer<typeof cancelPurchaseOrderSchema>

export interface CreatePurchaseOrderResponse {
  poId: string
  poNumber: string
  status: string
  supplierId: string
  totalCents: number
  createdAt: Date
}

export interface UpdatePurchaseOrderResponse {
  poId: string
  totalCents: number
  updatedAt: Date
}

export interface ListPurchaseOrdersResponse {
  purchaseOrders: Array<{
    poId: string
    poNumber: string
    supplierId: string
    status: string
    totalCents: number
    incomingQty: number
    createdAt: Date
  }>
  pagination: {
    total: number
    nextCursor?: string
  }
}

export interface GetPurchaseOrderResponse {
  poId: string
  poNumber: string
  status: string
  supplierId: string
  warehouseId: string
  lines: Array<{
    productId: string
    sku: string
    quantity: number
    unitPrice: number
    totalPrice: number
    receivedQty: number
    status: string
  }>
  subtotal: number
  tax: number
  shipping: number
  total: number
  incomingQty: number
  orderDate: Date
  expectedDeliveryDate: Date
  actualDeliveryDate?: Date
  sentAt?: Date
  acknowledgedAt?: Date
  cancelledAt?: Date
  createdBy: string
  sentBy?: string
  approvedBy?: string
  cancelledBy?: string
  notes?: string
  attachments: string[]
  createdAt: Date
  updatedAt: Date
}

export interface SubmitPurchaseOrderResponse {
  poId: string
  poNumber: string
  status: string
  updatedAt: Date
}

export interface ApprovePurchaseOrderResponse {
  poId: string
  poNumber: string
  status: string
  approvedBy: string
  updatedAt: Date
}

export interface RejectPurchaseOrderResponse {
  poId: string
  poNumber: string
  status: string
  rejectionReason: string
  updatedAt: Date
}

export interface SendPurchaseOrderResponse {
  poId: string
  poNumber: string
  status: string
  sentAt: Date
  sentBy: string
}

export interface AcknowledgePurchaseOrderResponse {
  poId: string
  poNumber: string
  status: string
  acknowledgedAt: Date
}

export interface ReceiveGoodsResponse {
  poId: string
  poNumber: string
  status: string
  grnId: string
  grnNumber: string
  incomingQty: number
  updatedAt: Date
}

export interface MarkInvoicedResponse {
  poId: string
  poNumber: string
  status: string
  invoiceNumber: string
  updatedAt: Date
}

export interface MarkPaidResponse {
  poId: string
  poNumber: string
  status: string
  paidDate: Date
  updatedAt: Date
}

export interface CancelPurchaseOrderResponse {
  poId: string
  poNumber: string
  status: string
  cancelledAt: Date
  cancelledBy: string
}
