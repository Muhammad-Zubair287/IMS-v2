import mongoose from 'mongoose'
import { NotFoundError, ValidationError } from '@/utils/errors'
import { PO_STATUSES } from '@/models/PurchaseOrder'
import { SUPPLIER_STATUSES } from '@/models/Supplier'
import { GRN_STATUSES, GRN_ITEM_STATUSES } from '@/models/GoodsReceiptNote'
import { TRANSACTION_STATUSES, TRANSACTION_TYPES } from '@/constants'
import { GoodsReceiptNote, Product, PurchaseOrder, Transaction } from '@/models'
import { FEATURES, type Feature } from '@/constants'
import { assertFeatureEnabled } from '@/utils/featureAccess'
import { webhookService } from '@/modules/webhooks/webhook.service'
import type { IPOLine } from '@/models/PurchaseOrder'
import { PurchaseOrderRepository } from './purchaseOrder.repository'
import { SupplierRepository } from '@/modules/suppliers/supplier.repository'
import type {
  CreatePurchaseOrderInput,
  UpdatePurchaseOrderInput,
  ListPurchaseOrdersInput,
  SubmitPurchaseOrderInput,
  ApprovePurchaseOrderInput,
  RejectPurchaseOrderInput,
  SendPurchaseOrderInput,
  AcknowledgePurchaseOrderInput,
  ReceivePurchaseOrderInput,
  MarkInvoicedInput,
  MarkPaidInput,
  CancelPurchaseOrderInput,
  CreatePurchaseOrderResponse,
  UpdatePurchaseOrderResponse,
  ListPurchaseOrdersResponse,
  GetPurchaseOrderResponse,
  SubmitPurchaseOrderResponse,
  ApprovePurchaseOrderResponse,
  RejectPurchaseOrderResponse,
  SendPurchaseOrderResponse,
  AcknowledgePurchaseOrderResponse,
  ReceiveGoodsResponse,
  MarkInvoicedResponse,
  MarkPaidResponse,
  CancelPurchaseOrderResponse,
} from './purchaseOrder.types'

const PO_ALLOWED_TRANSITIONS: Record<string, string[]> = {
  [PO_STATUSES.DRAFT]: [PO_STATUSES.SUBMITTED, PO_STATUSES.CANCELLED],
  [PO_STATUSES.SUBMITTED]: [PO_STATUSES.APPROVED, PO_STATUSES.REJECTED, PO_STATUSES.CANCELLED],
  [PO_STATUSES.APPROVED]: [PO_STATUSES.SENT, PO_STATUSES.CANCELLED],
  [PO_STATUSES.REJECTED]: [PO_STATUSES.CANCELLED],
  [PO_STATUSES.SENT]: [PO_STATUSES.ACKNOWLEDGED, PO_STATUSES.CANCELLED],
  [PO_STATUSES.ACKNOWLEDGED]: [PO_STATUSES.RECEIVING, PO_STATUSES.CANCELLED],
  [PO_STATUSES.RECEIVING]: [PO_STATUSES.RECEIVED, PO_STATUSES.CANCELLED],
  [PO_STATUSES.RECEIVED]: [PO_STATUSES.INVOICED],
  [PO_STATUSES.INVOICED]: [PO_STATUSES.PAID],
  [PO_STATUSES.PAID]: [],
  [PO_STATUSES.CANCELLED]: [],
}

function toLineStatus(receivedQty: number, orderedQty: number): string {
  if (receivedQty <= 0) return 'pending'
  if (receivedQty >= orderedQty) return 'received'
  return 'receiving'
}

export class PurchaseOrderService {
  private repo: PurchaseOrderRepository
  private supplierRepo: SupplierRepository

  private ensureFeature(requester?: { features: Partial<Record<Feature, boolean>>; tier: string }): void {
    if (!requester) return
    assertFeatureEnabled(requester.features, FEATURES.SUPPLIER_MANAGEMENT, requester.tier)
  }

  constructor() {
    this.repo = new PurchaseOrderRepository()
    this.supplierRepo = new SupplierRepository()
  }

  private assertTransition(currentStatus: string, targetStatus: string): void {
    const allowed = PO_ALLOWED_TRANSITIONS[currentStatus]
    if (!allowed || !allowed.includes(targetStatus)) {
      throw new ValidationError(`Cannot transition from ${currentStatus} to ${targetStatus}`)
    }
  }

  async create(
    tenantId: string,
    userId: string,
    input: CreatePurchaseOrderInput,
    requester?: { features: Partial<Record<Feature, boolean>>; tier: string },
  ): Promise<CreatePurchaseOrderResponse> {
    this.ensureFeature(requester)

    const supplier = await this.supplierRepo.findById(tenantId, input.supplierId)
    if (!supplier) throw new NotFoundError('Supplier')
    if (supplier.status !== SUPPLIER_STATUSES.ACTIVE) {
      throw new ValidationError('Supplier must be active to create a purchase order')
    }

    const poNumber = await this.repo.nextPoNumber(tenantId)

    let subtotalCents = 0
    const lines: IPOLine[] = input.lines.map((line) => {
      const totalPrice = line.quantity * line.unitPrice
      subtotalCents += totalPrice
      return {
        productId: line.productId,
        productName: line.sku,
        sku: line.sku,
        quantity: line.quantity,
        unitPrice: line.unitPrice,
        totalPrice,
        receivedQty: 0,
        status: 'pending',
      }
    })

    const taxCents = Math.ceil(subtotalCents * 0.1)
    const shippingCents = 0
    const totalCents = subtotalCents + taxCents + shippingCents
    const incomingQty = 0

    const po = await this.repo.create({
      tenantId,
      poNumber,
      supplierId: input.supplierId,
      warehouseId: input.warehouseId,
      lines,
      subtotalCents,
      taxCents,
      shippingCents,
      totalCents,
      incomingQty,
      orderDate: input.orderDate || new Date(),
      expectedDeliveryDate: input.expectedDeliveryDate,
      attachments: input.attachments || [],
      notes: input.notes || '',
      status: PO_STATUSES.DRAFT,
      createdBy: userId,
    })

    void webhookService.emitWebhookEvent(tenantId, 'purchase_order.created', {
      id: String(po._id),
      poNumber: po.poNumber,
      supplierId: String(po.supplierId),
      status: po.status,
      totalCents: po.totalCents,
    })

    return {
      poId: String(po._id),
      poNumber: po.poNumber,
      status: po.status,
      supplierId: String(po.supplierId),
      totalCents: po.totalCents,
      createdAt: po.createdAt,
    }
  }

  async update(
    tenantId: string,
    poId: string,
    input: UpdatePurchaseOrderInput,
    requester?: { features: Partial<Record<Feature, boolean>>; tier: string },
  ): Promise<UpdatePurchaseOrderResponse> {
    this.ensureFeature(requester)

    const po = await this.repo.findById(tenantId, poId)
    if (!po) throw new NotFoundError('Purchase order')

    if (po.status !== PO_STATUSES.DRAFT) {
      throw new ValidationError('Can only update PO in DRAFT status')
    }

    const updated = await this.repo.updateById(tenantId, poId, {
      $set: {
        ...(input.expectedDeliveryDate ? { expectedDeliveryDate: input.expectedDeliveryDate } : {}),
        ...(input.attachments ? { attachments: input.attachments } : {}),
        ...(input.notes !== undefined ? { notes: input.notes } : {}),
      },
    })

    if (!updated) throw new NotFoundError('Purchase order')

    return {
      poId: String(updated._id),
      totalCents: updated.totalCents,
      updatedAt: updated.updatedAt,
    }
  }

  async list(
    tenantId: string,
    input: ListPurchaseOrdersInput,
    requester?: { features: Partial<Record<Feature, boolean>>; tier: string },
  ): Promise<ListPurchaseOrdersResponse> {
    this.ensureFeature(requester)

    const { purchaseOrders, total, nextCursor } = await this.repo.listWithCursor(tenantId, {
      ...input,
      limit: input.limit || 50,
    })

    return {
      purchaseOrders: purchaseOrders.map((po) => ({
        poId: String(po._id),
        poNumber: po.poNumber,
        supplierId: String(po.supplierId),
        status: po.status,
        totalCents: po.totalCents,
        incomingQty: po.incomingQty,
        createdAt: po.createdAt,
      })),
      pagination: {
        total,
        nextCursor,
      },
    }
  }

  async get(
    tenantId: string,
    poId: string,
    requester?: { features: Partial<Record<Feature, boolean>>; tier: string },
  ): Promise<GetPurchaseOrderResponse> {
    this.ensureFeature(requester)

    const po = await this.repo.findById(tenantId, poId)
    if (!po) throw new NotFoundError('Purchase order')

    return {
      poId: String(po._id),
      poNumber: po.poNumber,
      status: po.status,
      supplierId: String(po.supplierId),
      warehouseId: String(po.warehouseId ?? ''),
      lines: po.lines.map((line) => ({
        productId: String(line.productId),
        sku: line.sku,
        quantity: line.quantity,
        unitPrice: line.unitPrice,
        totalPrice: line.totalPrice,
        receivedQty: line.receivedQty,
        status: line.status,
      })),
      subtotal: po.subtotalCents,
      tax: po.taxCents,
      shipping: po.shippingCents,
      total: po.totalCents,
      incomingQty: po.incomingQty,
      orderDate: po.orderDate,
      expectedDeliveryDate: po.expectedDeliveryDate ?? po.orderDate,
      actualDeliveryDate: po.actualDeliveryDate,
      sentAt: po.sentAt,
      acknowledgedAt: po.acknowledgedAt,
      cancelledAt: po.cancelledAt,
      createdBy: String(po.createdBy),
      sentBy: po.sentBy ? String(po.sentBy) : undefined,
      approvedBy: po.approvedBy ? String(po.approvedBy) : undefined,
      cancelledBy: po.cancelledBy ? String(po.cancelledBy) : undefined,
      notes: po.notes,
      attachments: po.attachments || [],
      createdAt: po.createdAt,
      updatedAt: po.updatedAt,
    }
  }

  async submit(
    tenantId: string,
    poId: string,
    _input: SubmitPurchaseOrderInput,
    requester?: { features: Partial<Record<Feature, boolean>>; tier: string },
  ): Promise<SubmitPurchaseOrderResponse> {
    this.ensureFeature(requester)

    const po = await this.repo.findById(tenantId, poId)
    if (!po) throw new NotFoundError('Purchase order')

    this.assertTransition(po.status, PO_STATUSES.SUBMITTED)

    const updated = await this.repo.updateById(tenantId, poId, {
      $set: { status: PO_STATUSES.SUBMITTED },
    })
    if (!updated) throw new NotFoundError('Purchase order')

    void webhookService.emitWebhookEvent(tenantId, 'purchase_order.updated', {
      id: String(updated._id),
      poNumber: updated.poNumber,
      status: updated.status,
    })

    return {
      poId: String(updated._id),
      poNumber: updated.poNumber,
      status: updated.status,
      updatedAt: updated.updatedAt,
    }
  }

  async approve(
    tenantId: string,
    poId: string,
    userId: string,
    _input: ApprovePurchaseOrderInput,
    requester?: { features: Partial<Record<Feature, boolean>>; tier: string },
  ): Promise<ApprovePurchaseOrderResponse> {
    this.ensureFeature(requester)

    const po = await this.repo.findById(tenantId, poId)
    if (!po) throw new NotFoundError('Purchase order')

    this.assertTransition(po.status, PO_STATUSES.APPROVED)

    const updated = await this.repo.updateById(tenantId, poId, {
      $set: { status: PO_STATUSES.APPROVED, approvedBy: userId },
    })
    if (!updated) throw new NotFoundError('Purchase order')

    void webhookService.emitWebhookEvent(tenantId, 'purchase_order.updated', {
      id: String(updated._id),
      poNumber: updated.poNumber,
      status: updated.status,
      approvedBy: String(updated.approvedBy),
    })

    return {
      poId: String(updated._id),
      poNumber: updated.poNumber,
      status: updated.status,
      approvedBy: String(updated.approvedBy),
      updatedAt: updated.updatedAt,
    }
  }

  async reject(
    tenantId: string,
    poId: string,
    input: RejectPurchaseOrderInput,
    requester?: { features: Partial<Record<Feature, boolean>>; tier: string },
  ): Promise<RejectPurchaseOrderResponse> {
    this.ensureFeature(requester)

    const po = await this.repo.findById(tenantId, poId)
    if (!po) throw new NotFoundError('Purchase order')

    this.assertTransition(po.status, PO_STATUSES.REJECTED)

    const updated = await this.repo.updateById(tenantId, poId, {
      $set: { status: PO_STATUSES.REJECTED, notes: input.rejectionReason },
    })
    if (!updated) throw new NotFoundError('Purchase order')

    void webhookService.emitWebhookEvent(tenantId, 'purchase_order.updated', {
      id: String(updated._id),
      poNumber: updated.poNumber,
      status: updated.status,
      rejectionReason: input.rejectionReason,
    })

    return {
      poId: String(updated._id),
      poNumber: updated.poNumber,
      status: updated.status,
      rejectionReason: input.rejectionReason,
      updatedAt: updated.updatedAt,
    }
  }

  async send(
    tenantId: string,
    poId: string,
    userId: string,
    _input: SendPurchaseOrderInput,
    requester?: { features: Partial<Record<Feature, boolean>>; tier: string },
  ): Promise<SendPurchaseOrderResponse> {
    this.ensureFeature(requester)

    const po = await this.repo.findById(tenantId, poId)
    if (!po) throw new NotFoundError('Purchase order')

    this.assertTransition(po.status, PO_STATUSES.SENT)

    const sentAt = new Date()
    const orderedQty = po.lines.reduce((sum, line) => sum + line.quantity, 0)
    const updated = await this.repo.updateById(tenantId, poId, {
      $set: { status: PO_STATUSES.SENT, sentAt, sentBy: userId, incomingQty: orderedQty },
    })
    if (!updated) throw new NotFoundError('Purchase order')

    void webhookService.emitWebhookEvent(tenantId, 'purchase_order.updated', {
      id: String(updated._id),
      poNumber: updated.poNumber,
      status: updated.status,
      sentAt: sentAt.toISOString(),
      sentBy: String(updated.sentBy),
    })

    void webhookService.emitWebhookEvent(tenantId, 'purchase_order.sent', {
      id: String(updated._id),
      poNumber: updated.poNumber,
      status: updated.status,
      sentAt: sentAt.toISOString(),
      sentBy: String(updated.sentBy),
    })

    return {
      poId: String(updated._id),
      poNumber: updated.poNumber,
      status: updated.status,
      sentAt,
      sentBy: String(updated.sentBy),
    }
  }

  async acknowledge(
    tenantId: string,
    poId: string,
    _input: AcknowledgePurchaseOrderInput,
    requester?: { features: Partial<Record<Feature, boolean>>; tier: string },
  ): Promise<AcknowledgePurchaseOrderResponse> {
    this.ensureFeature(requester)

    const po = await this.repo.findById(tenantId, poId)
    if (!po) throw new NotFoundError('Purchase order')

    this.assertTransition(po.status, PO_STATUSES.ACKNOWLEDGED)

    const acknowledgedAt = new Date()
    const updated = await this.repo.updateById(tenantId, poId, {
      $set: { status: PO_STATUSES.ACKNOWLEDGED, acknowledgedAt },
    })
    if (!updated) throw new NotFoundError('Purchase order')

    void webhookService.emitWebhookEvent(tenantId, 'purchase_order.updated', {
      id: String(updated._id),
      poNumber: updated.poNumber,
      status: updated.status,
      acknowledgedAt: acknowledgedAt.toISOString(),
    })

    return {
      poId: String(updated._id),
      poNumber: updated.poNumber,
      status: updated.status,
      acknowledgedAt,
    }
  }

  async receiveGoods(
    tenantId: string,
    poId: string,
    userId: string,
    input: ReceivePurchaseOrderInput,
    requester?: { features: Partial<Record<Feature, boolean>>; tier: string },
  ): Promise<ReceiveGoodsResponse> {
    this.ensureFeature(requester)

    const session = await mongoose.startSession()
    let response: ReceiveGoodsResponse | null = null

    try {
      await session.withTransaction(async () => {
        const po = await PurchaseOrder.findOne({ tenantId, _id: poId, deletedAt: null }).session(session)
        if (!po) throw new NotFoundError('Purchase order')

        if (po.status !== PO_STATUSES.ACKNOWLEDGED && po.status !== PO_STATUSES.RECEIVING) {
          throw new ValidationError('PO must be ACKNOWLEDGED or RECEIVING to receive goods')
        }

        if (!po.warehouseId) {
          throw new ValidationError('PO warehouse is required before receiving goods')
        }

        const updatedLines = po.lines.map((line) => ({ ...line }))
        const receiptLines = input.lines.filter((line) => line.receivedQty > 0)
        if (receiptLines.length === 0) {
          throw new ValidationError('At least one line with received quantity is required')
        }

        let subtotal = 0
        const grnItems: Array<{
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
        }> = []

        for (const receiveLine of receiptLines) {
          if (receiveLine.lineIndex < 0 || receiveLine.lineIndex >= updatedLines.length) {
            throw new ValidationError(`Line index ${receiveLine.lineIndex} out of bounds`)
          }

          const line = updatedLines[receiveLine.lineIndex]
          const newReceivedQty = line.receivedQty + receiveLine.receivedQty
          if (newReceivedQty > line.quantity) {
            throw new ValidationError(`Received qty exceeds ordered qty for line ${receiveLine.lineIndex}`)
          }

          line.receivedQty = newReceivedQty
          line.status = toLineStatus(line.receivedQty, line.quantity)

          const totalPrice = receiveLine.receivedQty * line.unitPrice
          subtotal += totalPrice

          grnItems.push({
            poLineIndex: receiveLine.lineIndex,
            productId: String(line.productId),
            sku: line.sku,
            quantity: line.quantity,
            receivedQty: receiveLine.receivedQty,
            rejectedQty: 0,
            status: line.receivedQty === line.quantity ? GRN_ITEM_STATUSES.RECEIVED : GRN_ITEM_STATUSES.PENDING,
            unitPrice: line.unitPrice,
            totalPrice,
            notes: receiveLine.notes,
          })

          const product = await Product.findOne({ tenantId, _id: line.productId, deletedAt: null }).session(session)
          if (!product) {
            throw new NotFoundError(`Product for SKU ${line.sku}`)
          }

          const stockEntry = product.warehouseStock.find((stock) => stock.warehouseId === po.warehouseId)
          if (stockEntry) {
            stockEntry.quantity += receiveLine.receivedQty
          } else {
            product.warehouseStock.push({
              warehouseId: po.warehouseId,
              quantity: receiveLine.receivedQty,
              reservedQuantity: 0,
            })
          }
          await product.save({ session })

          await Transaction.create(
            [
              {
                tenantId,
                type: TRANSACTION_TYPES.STOCK_IN,
                status: TRANSACTION_STATUSES.COMPLETED,
                productId: String(line.productId),
                sku: line.sku,
                productName: line.productName,
                warehouseId: po.warehouseId,
                quantity: receiveLine.receivedQty,
                unitCost: line.unitPrice,
                totalCost: totalPrice,
                supplierId: String(po.supplierId),
                reference: po.poNumber,
                notes: receiveLine.notes ?? `Goods received against ${po.poNumber}`,
                performedBy: userId,
                metadata: {
                  poId: String(po._id),
                  poNumber: po.poNumber,
                },
              },
            ],
            { session },
          )
        }

        const totalOrdered = updatedLines.reduce((sum, line) => sum + line.quantity, 0)
        const totalReceived = updatedLines.reduce((sum, line) => sum + line.receivedQty, 0)
        const incomingQty = Math.max(totalOrdered - totalReceived, 0)
        const nextStatus = incomingQty === 0 ? PO_STATUSES.RECEIVED : PO_STATUSES.RECEIVING

        po.lines = updatedLines
        po.incomingQty = incomingQty
        po.status = nextStatus
        if (nextStatus === PO_STATUSES.RECEIVED) {
          po.actualDeliveryDate = new Date()
        }
        await po.save({ session })

        let nextGrnNumber = `GRN-${new Date().getFullYear()}-0001`
        const latestGrn = await GoodsReceiptNote.findOne({ tenantId, deletedAt: null })
          .sort({ createdAt: -1 })
          .session(session)

        if (latestGrn?.grnNumber) {
          const match = latestGrn.grnNumber.match(/GRN-(\d{4})-(\d+)/)
          const currentYear = new Date().getFullYear().toString()
          if (match) {
            const [, year, num] = match
            if (year === currentYear) {
              nextGrnNumber = `GRN-${currentYear}-${(parseInt(num, 10) + 1).toString().padStart(4, '0')}`
            }
          }
        }

        const grnNumber = input.grn.grnNumber || nextGrnNumber
        const tax = Math.ceil(subtotal * 0.1)
        const shipping = 0
        const total = subtotal + tax + shipping

        const [grn] = await GoodsReceiptNote.create(
          [
            {
              tenantId,
              grnNumber,
              poId: String(po._id),
              poNumber: po.poNumber,
              supplierId: String(po.supplierId),
              warehouseId: po.warehouseId,
              items: grnItems,
              status: GRN_STATUSES.RECEIVED,
              subtotal,
              tax,
              shipping,
              total,
              receivedDate: new Date(),
              attachments: input.grn.attachments || [],
              notes: input.grn.notes,
              createdBy: userId,
            },
          ],
          { session },
        )

        response = {
          poId: String(po._id),
          poNumber: po.poNumber,
          status: po.status,
          grnId: String(grn._id),
          grnNumber: grn.grnNumber,
          incomingQty: po.incomingQty,
          updatedAt: po.updatedAt,
        }
      })
    } finally {
      await session.endSession()
    }

    if (!response) {
      throw new ValidationError('Failed to process goods receipt')
    }

    const receiveResponse = response as ReceiveGoodsResponse

    void webhookService.emitWebhookEvent(tenantId, 'purchase_order.updated', {
      id: receiveResponse.poId,
      poNumber: receiveResponse.poNumber,
      status: receiveResponse.status,
      grnId: receiveResponse.grnId,
      incomingQty: receiveResponse.incomingQty,
    })

    void webhookService.emitWebhookEvent(tenantId, 'purchase_order.received', {
      id: receiveResponse.poId,
      poNumber: receiveResponse.poNumber,
      status: receiveResponse.status,
      grnId: receiveResponse.grnId,
      incomingQty: receiveResponse.incomingQty,
    })

    return receiveResponse
  }

  async markInvoiced(
    tenantId: string,
    poId: string,
    input: MarkInvoicedInput,
    requester?: { features: Partial<Record<Feature, boolean>>; tier: string },
  ): Promise<MarkInvoicedResponse> {
    this.ensureFeature(requester)

    const po = await this.repo.findById(tenantId, poId)
    if (!po) throw new NotFoundError('Purchase order')

    this.assertTransition(po.status, PO_STATUSES.INVOICED)

    const updated = await this.repo.updateById(tenantId, poId, {
      $set: { status: PO_STATUSES.INVOICED, notes: input.invoiceNumber },
    })
    if (!updated) throw new NotFoundError('Purchase order')

    void webhookService.emitWebhookEvent(tenantId, 'purchase_order.updated', {
      id: String(updated._id),
      poNumber: updated.poNumber,
      status: updated.status,
      invoiceNumber: input.invoiceNumber,
    })

    return {
      poId: String(updated._id),
      poNumber: updated.poNumber,
      status: updated.status,
      invoiceNumber: input.invoiceNumber,
      updatedAt: updated.updatedAt,
    }
  }

  async markPaid(
    tenantId: string,
    poId: string,
    input: MarkPaidInput,
    requester?: { features: Partial<Record<Feature, boolean>>; tier: string },
  ): Promise<MarkPaidResponse> {
    this.ensureFeature(requester)

    const po = await this.repo.findById(tenantId, poId)
    if (!po) throw new NotFoundError('Purchase order')

    this.assertTransition(po.status, PO_STATUSES.PAID)

    const updated = await this.repo.updateById(tenantId, poId, {
      $set: { status: PO_STATUSES.PAID },
    })
    if (!updated) throw new NotFoundError('Purchase order')

    void webhookService.emitWebhookEvent(tenantId, 'purchase_order.updated', {
      id: String(updated._id),
      poNumber: updated.poNumber,
      status: updated.status,
      paidDate: input.paidDate,
    })

    return {
      poId: String(updated._id),
      poNumber: updated.poNumber,
      status: updated.status,
      paidDate: input.paidDate,
      updatedAt: updated.updatedAt,
    }
  }

  async cancel(
    tenantId: string,
    poId: string,
    userId: string,
    input: CancelPurchaseOrderInput,
    requester?: { features: Partial<Record<Feature, boolean>>; tier: string },
  ): Promise<CancelPurchaseOrderResponse> {
    this.ensureFeature(requester)

    const po = await this.repo.findById(tenantId, poId)
    if (!po) throw new NotFoundError('Purchase order')

    this.assertTransition(po.status, PO_STATUSES.CANCELLED)

    const cancelledAt = new Date()
    const updated = await this.repo.updateById(tenantId, poId, {
      $set: {
        status: PO_STATUSES.CANCELLED,
        cancelledAt,
        cancelledBy: userId,
        cancellationReason: input.cancellationReason,
        incomingQty: 0,
      },
    })
    if (!updated) throw new NotFoundError('Purchase order')

    void webhookService.emitWebhookEvent(tenantId, 'purchase_order.updated', {
      id: String(updated._id),
      poNumber: updated.poNumber,
      status: updated.status,
      cancelledAt: cancelledAt.toISOString(),
      cancelledBy: String(updated.cancelledBy),
      cancellationReason: input.cancellationReason,
    })

    return {
      poId: String(updated._id),
      poNumber: updated.poNumber,
      status: updated.status,
      cancelledAt,
      cancelledBy: String(updated.cancelledBy),
    }
  }

  async delete(
    tenantId: string,
    poId: string,
    requester?: { features: Partial<Record<Feature, boolean>>; tier: string },
  ): Promise<void> {
    this.ensureFeature(requester)

    const po = await this.repo.findById(tenantId, poId)
    if (!po) throw new NotFoundError('Purchase order')

    if (
      po.status !== PO_STATUSES.DRAFT
      && po.status !== PO_STATUSES.REJECTED
      && po.status !== PO_STATUSES.CANCELLED
    ) {
      throw new ValidationError('Can only delete PO in DRAFT, REJECTED or CANCELLED status')
    }

    const deleted = await this.repo.hardDelete(tenantId, poId)
    if (!deleted) throw new NotFoundError('Purchase order')
  }

  async listOverdue(
    tenantId: string,
    requester?: { features: Partial<Record<Feature, boolean>>; tier: string },
  ): Promise<Array<{
    poId: string
    poNumber: string
    supplierId: string
    expectedDeliveryDate: Date
    status: string
    incomingQty: number
  }>> {
    this.ensureFeature(requester)

    const now = new Date()
    const rows = await PurchaseOrder.find({
      tenantId,
      deletedAt: null,
      expectedDeliveryDate: { $lt: now },
      status: { $in: [PO_STATUSES.SENT, PO_STATUSES.ACKNOWLEDGED, PO_STATUSES.RECEIVING] },
    })
      .sort({ expectedDeliveryDate: 1 })
      .limit(200)
      .lean()

    return rows.map((po) => ({
      poId: String(po._id),
      poNumber: po.poNumber,
      supplierId: String(po.supplierId),
      expectedDeliveryDate: po.expectedDeliveryDate ?? po.orderDate,
      status: po.status,
      incomingQty: po.incomingQty,
    }))
  }

  async duplicate(
    tenantId: string,
    poId: string,
    userId: string,
    requester?: { features: Partial<Record<Feature, boolean>>; tier: string },
  ): Promise<CreatePurchaseOrderResponse> {
    this.ensureFeature(requester)

    const po = await this.repo.findById(tenantId, poId)
    if (!po) throw new NotFoundError('Purchase order')

    const poNumber = await this.repo.nextPoNumber(tenantId)
    const lines: IPOLine[] = po.lines.map((line) => ({
      productId: line.productId,
      productName: line.productName,
      sku: line.sku,
      quantity: line.quantity,
      unitPrice: line.unitPrice,
      totalPrice: line.totalPrice,
      receivedQty: 0,
      status: 'pending',
    }))

    const duplicated = await this.repo.create({
      tenantId,
      poNumber,
      supplierId: String(po.supplierId),
      warehouseId: po.warehouseId,
      lines,
      subtotalCents: po.subtotalCents,
      taxCents: po.taxCents,
      shippingCents: po.shippingCents,
      totalCents: po.totalCents,
      incomingQty: 0,
      orderDate: new Date(),
      expectedDeliveryDate: po.expectedDeliveryDate,
      attachments: po.attachments || [],
      notes: po.notes || '',
      status: PO_STATUSES.DRAFT,
      createdBy: userId,
    })

    return {
      poId: String(duplicated._id),
      poNumber: duplicated.poNumber,
      status: duplicated.status,
      supplierId: String(duplicated.supplierId),
      totalCents: duplicated.totalCents,
      createdAt: duplicated.createdAt,
    }
  }

  async getPdf(
    tenantId: string,
    poId: string,
    requester?: { features: Partial<Record<Feature, boolean>>; tier: string },
  ): Promise<{ poId: string; poNumber: string; pdfUrl: string }> {
    this.ensureFeature(requester)

    const po = await this.repo.findById(tenantId, poId)
    if (!po) throw new NotFoundError('Purchase order')

    return {
      poId: String(po._id),
      poNumber: po.poNumber,
      pdfUrl: `/api/v2/purchase-orders/${String(po._id)}/pdf`,
    }
  }
}
