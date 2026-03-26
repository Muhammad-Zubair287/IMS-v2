import { NotFoundError, ValidationError } from '@/utils/errors'
import type { IGoodsReceiptNote, IGRNItem } from '@/models/GoodsReceiptNote'
import { GRN_STATUSES, GRN_ITEM_STATUSES } from '@/models/GoodsReceiptNote'
import { FEATURES, type Feature } from '@/constants'
import { assertFeatureEnabled } from '@/utils/featureAccess'
import { GoodsReceiptNoteRepository } from './goodsReceiptNote.repository'
import type {
  CreateGoodsReceiptNoteInput,
  ListGoodsReceiptNotesInput,
  VerifyGoodsReceiptNoteInput,
  RejectGoodsReceiptNoteInput,
  ArchiveGoodsReceiptNoteInput,
  CreateGoodsReceiptNoteResponse,
  ListGoodsReceiptNotesResponse,
  GetGoodsReceiptNoteResponse,
  VerifyGoodsReceiptNoteResponse,
  RejectGoodsReceiptNoteResponse,
  ArchiveGoodsReceiptNoteResponse,
} from './goodsReceiptNote.types'

const GRN_ALLOWED_TRANSITIONS: Record<string, string[]> = {
  [GRN_STATUSES.DRAFT]: [GRN_STATUSES.RECEIVED, GRN_STATUSES.REJECTED],
  [GRN_STATUSES.RECEIVED]: [GRN_STATUSES.VERIFIED, GRN_STATUSES.REJECTED],
  [GRN_STATUSES.VERIFIED]: [GRN_STATUSES.ARCHIVED],
  [GRN_STATUSES.ARCHIVED]: [],
  [GRN_STATUSES.REJECTED]: [GRN_STATUSES.RECEIVED],
}

export class GoodsReceiptNoteService {
  private repo: GoodsReceiptNoteRepository

  private ensureFeature(requester?: { features: Partial<Record<Feature, boolean>>; tier: string }): void {
    if (!requester) return
    assertFeatureEnabled(requester.features, FEATURES.SUPPLIER_MANAGEMENT, requester.tier)
  }

  constructor() {
    this.repo = new GoodsReceiptNoteRepository()
  }

  private assertTransition(currentStatus: string, targetStatus: string): void {
    const allowed = GRN_ALLOWED_TRANSITIONS[currentStatus]
    if (!allowed || !allowed.includes(targetStatus)) {
      throw new ValidationError(`Cannot transition from ${currentStatus} to ${targetStatus}`)
    }
  }

  async create(
    tenantId: string,
    userId: string,
    input: CreateGoodsReceiptNoteInput,
    requester?: { features: Partial<Record<Feature, boolean>>; tier: string },
  ): Promise<CreateGoodsReceiptNoteResponse> {
    this.ensureFeature(requester)

    // This would be called from PurchaseOrder.receiveGoods() in practice
    // GRN is typically created as part of PO receive workflow
    const grnNumber = await this.repo.nextGrnNumber(tenantId)

    // Calculate totals from items
    let subtotal = 0
    const items: IGRNItem[] = input.items.map((item) => {
      subtotal += item.totalPrice
      return {
        poLineIndex: item.poLineIndex,
        productId: item.productId,
        sku: item.sku,
        quantity: item.quantity,
        receivedQty: item.receivedQty,
        rejectedQty: item.rejectedQty || 0,
        status: item.receivedQty === item.quantity ? GRN_ITEM_STATUSES.RECEIVED : GRN_ITEM_STATUSES.PENDING,
        unitPrice: item.unitPrice,
        totalPrice: item.totalPrice,
        notes: item.notes,
      }
    })

    const tax = Math.ceil(subtotal * 0.1)
    const shipping = 0
    const total = subtotal + tax + shipping

    const grn = await this.repo.create({
      tenantId,
      grnNumber,
      poId: input.poId,
      poNumber: '', // Will be set from PO context
      supplierId: '', // Will be set from PO context
      warehouseId: '', // Will be set from PO context
      items,
      subtotal,
      tax,
      shipping,
      total,
      status: GRN_STATUSES.DRAFT,
      createdBy: userId,
    })

    return {
      grnId: String(grn._id),
      grnNumber: grn.grnNumber,
      status: grn.status,
      poNumber: grn.poNumber,
      totalCents: grn.total,
      createdAt: grn.createdAt!,
    }
  }

  async list(
    tenantId: string,
    input: ListGoodsReceiptNotesInput,
    requester?: { features: Partial<Record<Feature, boolean>>; tier: string },
  ): Promise<ListGoodsReceiptNotesResponse> {
    this.ensureFeature(requester)

    const { grnList, total, nextCursor } = await this.repo.listWithCursor(tenantId, {
      ...input,
      limit: input.limit || 50,
    })

    return {
      grnList: grnList.map((grn) => ({
        grnId: String(grn._id),
        grnNumber: grn.grnNumber,
        poNumber: grn.poNumber,
        supplierId: grn.supplierId,
        status: grn.status,
        totalCents: grn.total,
        receivedDate: grn.receivedDate,
        createdAt: grn.createdAt!,
      })),
      pagination: {
        total,
        nextCursor,
      },
    }
  }

  async get(
    tenantId: string,
    grnId: string,
    requester?: { features: Partial<Record<Feature, boolean>>; tier: string },
  ): Promise<GetGoodsReceiptNoteResponse> {
    this.ensureFeature(requester)

    const grn = await this.repo.findById(tenantId, grnId)
    if (!grn) throw new NotFoundError('Goods receipt note')

    return {
      grnId: String(grn._id),
      grnNumber: grn.grnNumber,
      status: grn.status,
      poId: grn.poId,
      poNumber: grn.poNumber,
      supplierId: grn.supplierId,
      warehouseId: grn.warehouseId,
      items: grn.items.map((item) => ({
        poLineIndex: item.poLineIndex,
        productId: item.productId,
        sku: item.sku,
        quantity: item.quantity,
        receivedQty: item.receivedQty,
        rejectedQty: item.rejectedQty,
        status: item.status,
        unitPrice: item.unitPrice,
        totalPrice: item.totalPrice,
        notes: item.notes,
      })),
      subtotal: grn.subtotal,
      tax: grn.tax,
      shipping: grn.shipping,
      total: grn.total,
      receivedDate: grn.receivedDate,
      verifiedDate: grn.verifiedDate,
      rejectionReason: grn.rejectionReason,
      notes: grn.notes,
      attachments: grn.attachments,
      createdBy: grn.createdBy,
      verifiedBy: grn.verifiedBy,
      rejectedBy: grn.rejectedBy,
      createdAt: grn.createdAt!,
      updatedAt: grn.updatedAt!,
    }
  }

  async verify(
    tenantId: string,
    grnId: string,
    userId: string,
    _input: VerifyGoodsReceiptNoteInput,
    requester?: { features: Partial<Record<Feature, boolean>>; tier: string },
  ): Promise<VerifyGoodsReceiptNoteResponse> {
    this.ensureFeature(requester)

    const grn = await this.repo.findById(tenantId, grnId)
    if (!grn) throw new NotFoundError('Goods receipt note')

    this.assertTransition(grn.status, GRN_STATUSES.VERIFIED)

    const verifiedDate = new Date()
    const updated = await this.repo.updateById(tenantId, grnId, {
      status: GRN_STATUSES.VERIFIED,
      verifiedDate,
      verifiedBy: userId,
    })
    if (!updated) throw new NotFoundError('Goods receipt note')

    return {
      grnId: String(updated._id),
      grnNumber: updated.grnNumber,
      status: updated.status,
      verifiedBy: String(updated.verifiedBy),
      verifiedDate,
      updatedAt: updated.updatedAt!,
    }
  }

  async reject(
    tenantId: string,
    grnId: string,
    userId: string,
    input: RejectGoodsReceiptNoteInput,
    requester?: { features: Partial<Record<Feature, boolean>>; tier: string },
  ): Promise<RejectGoodsReceiptNoteResponse> {
    this.ensureFeature(requester)

    const grn = await this.repo.findById(tenantId, grnId)
    if (!grn) throw new NotFoundError('Goods receipt note')

    this.assertTransition(grn.status, GRN_STATUSES.REJECTED)

    // Mark items as rejected if specified in input
    if (input.itemsToReturn && input.itemsToReturn.length > 0) {
      for (const itemReturn of input.itemsToReturn) {
        if (itemReturn.itemIndex >= grn.items.length) {
          throw new ValidationError(`Item index ${itemReturn.itemIndex} out of bounds`)
        }

        const item = grn.items[itemReturn.itemIndex]
        item.rejectedQty = itemReturn.returnQty
        item.status = GRN_ITEM_STATUSES.REJECTED
      }
    }

    const updated = await this.repo.updateById(tenantId, grnId, {
      status: GRN_STATUSES.REJECTED,
      rejectionReason: input.rejectionReason,
      rejectedBy: userId,
      items: grn.items,
    })
    if (!updated) throw new NotFoundError('Goods receipt note')

    return {
      grnId: String(updated._id),
      grnNumber: updated.grnNumber,
      status: updated.status,
      rejectionReason: input.rejectionReason,
      rejectedBy: String(updated.rejectedBy),
      updatedAt: updated.updatedAt!,
    }
  }

  async archive(
    tenantId: string,
    grnId: string,
    _input: ArchiveGoodsReceiptNoteInput,
    requester?: { features: Partial<Record<Feature, boolean>>; tier: string },
  ): Promise<ArchiveGoodsReceiptNoteResponse> {
    this.ensureFeature(requester)

    const grn = await this.repo.findById(tenantId, grnId)
    if (!grn) throw new NotFoundError('Goods receipt note')

    this.assertTransition(grn.status, GRN_STATUSES.ARCHIVED)

    const archivedAt = new Date()
    const updated = await this.repo.updateById(tenantId, grnId, {
      status: GRN_STATUSES.ARCHIVED,
    })
    if (!updated) throw new NotFoundError('Goods receipt note')

    return {
      grnId: String(updated._id),
      grnNumber: updated.grnNumber,
      status: updated.status,
      archivedAt,
      updatedAt: updated.updatedAt!,
    }
  }

  async delete(
    tenantId: string,
    grnId: string,
    requester?: { features: Partial<Record<Feature, boolean>>; tier: string },
  ): Promise<void> {
    this.ensureFeature(requester)

    const grn = await this.repo.findById(tenantId, grnId)
    if (!grn) throw new NotFoundError('Goods receipt note')

    if (grn.status !== GRN_STATUSES.DRAFT && grn.status !== GRN_STATUSES.REJECTED) {
      throw new ValidationError('Can only delete GRN in DRAFT or REJECTED status')
    }

    const deleted = await this.repo.hardDelete(tenantId, grnId)
    if (!deleted) throw new NotFoundError('Goods receipt note')
  }

  async listByPoId(
    tenantId: string,
    poId: string,
    requester?: { features: Partial<Record<Feature, boolean>>; tier: string },
  ): Promise<IGoodsReceiptNote[]> {
    this.ensureFeature(requester)

    return this.repo.findByPoId(tenantId, poId)
  }

  async getPdf(
    tenantId: string,
    grnId: string,
    requester?: { features: Partial<Record<Feature, boolean>>; tier: string },
  ): Promise<{ grnId: string; grnNumber: string; pdfUrl: string }> {
    this.ensureFeature(requester)

    const grn = await this.repo.findById(tenantId, grnId)
    if (!grn) throw new NotFoundError('Goods receipt note')

    return {
      grnId: String(grn._id),
      grnNumber: grn.grnNumber,
      pdfUrl: `/api/v2/goods-receipt-notes/${String(grn._id)}/pdf`,
    }
  }
}
