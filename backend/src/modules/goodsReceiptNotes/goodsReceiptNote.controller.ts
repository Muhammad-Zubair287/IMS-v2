import type { Request, Response } from 'express'
import { sendSuccess } from '@/utils/apiResponse'
import { GoodsReceiptNoteService } from './goodsReceiptNote.service'
import type { ListGoodsReceiptNotesInput } from './goodsReceiptNote.types'

const service = new GoodsReceiptNoteService()

export const goodsReceiptNoteController = {
  async listGoodsReceiptNotes(req: Request, res: Response) {
    const tenantId = req.user!.tenantId
    const result = await service.list(tenantId, req.query as unknown as ListGoodsReceiptNotesInput, { features: req.user!.features, tier: req.user!.tier })
    sendSuccess(res, result)
  },

  async getGoodsReceiptNote(req: Request, res: Response) {
    const tenantId = req.user!.tenantId
    const { grnId } = req.params
    const result = await service.get(tenantId, grnId, { features: req.user!.features, tier: req.user!.tier })
    sendSuccess(res, result)
  },

  async verifyGoodsReceiptNote(req: Request, res: Response) {
    const tenantId = req.user!.tenantId
    const userId = req.user!.sub
    const { grnId } = req.params
    const result = await service.verify(tenantId, grnId, userId, req.body, { features: req.user!.features, tier: req.user!.tier })
    sendSuccess(res, result)
  },

  async rejectGoodsReceiptNote(req: Request, res: Response) {
    const tenantId = req.user!.tenantId
    const userId = req.user!.sub
    const { grnId } = req.params
    const result = await service.reject(tenantId, grnId, userId, req.body, { features: req.user!.features, tier: req.user!.tier })
    sendSuccess(res, result)
  },

  async archiveGoodsReceiptNote(req: Request, res: Response) {
    const tenantId = req.user!.tenantId
    const { grnId } = req.params
    const result = await service.archive(tenantId, grnId, req.body, { features: req.user!.features, tier: req.user!.tier })
    sendSuccess(res, result)
  },

  async deleteGoodsReceiptNote(req: Request, res: Response) {
    const tenantId = req.user!.tenantId
    const { grnId } = req.params
    await service.delete(tenantId, grnId, { features: req.user!.features, tier: req.user!.tier })
    sendSuccess(res, { success: true })
  },

  async listByPurchaseOrder(req: Request, res: Response) {
    const tenantId = req.user!.tenantId
    const { poId } = req.params
    const result = await service.listByPoId(tenantId, poId, { features: req.user!.features, tier: req.user!.tier })
    sendSuccess(res, result)
  },

  async getGoodsReceiptNotePdf(req: Request, res: Response) {
    const tenantId = req.user!.tenantId
    const { grnId } = req.params
    const result = await service.getPdf(tenantId, grnId, { features: req.user!.features, tier: req.user!.tier })
    sendSuccess(res, result)
  },
}
