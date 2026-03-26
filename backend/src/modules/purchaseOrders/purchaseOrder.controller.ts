import type { Request, Response } from 'express'
import { sendSuccess } from '@/utils/apiResponse'
import { PurchaseOrderService } from './purchaseOrder.service'
import type { ListPurchaseOrdersInput } from './purchaseOrder.types'

const service = new PurchaseOrderService()

export const purchaseOrderController = {
  async createPurchaseOrder(req: Request, res: Response) {
    const tenantId = req.user!.tenantId
    const userId = req.user!.sub
    const result = await service.create(tenantId, userId, req.body, { features: req.user!.features, tier: req.user!.tier })
    sendSuccess(res, result, 201)
  },

  async updatePurchaseOrder(req: Request, res: Response) {
    const tenantId = req.user!.tenantId
    const { poId } = req.params
    const result = await service.update(tenantId, poId, req.body, { features: req.user!.features, tier: req.user!.tier })
    sendSuccess(res, result)
  },

  async listPurchaseOrders(req: Request, res: Response) {
    const tenantId = req.user!.tenantId
    const result = await service.list(tenantId, req.query as unknown as ListPurchaseOrdersInput, { features: req.user!.features, tier: req.user!.tier })
    sendSuccess(res, result)
  },

  async getPurchaseOrder(req: Request, res: Response) {
    const tenantId = req.user!.tenantId
    const { poId } = req.params
    const result = await service.get(tenantId, poId, { features: req.user!.features, tier: req.user!.tier })
    sendSuccess(res, result)
  },

  async submitPurchaseOrder(req: Request, res: Response) {
    const tenantId = req.user!.tenantId
    const { poId } = req.params
    const result = await service.submit(tenantId, poId, req.body, { features: req.user!.features, tier: req.user!.tier })
    sendSuccess(res, result)
  },

  async approvePurchaseOrder(req: Request, res: Response) {
    const tenantId = req.user!.tenantId
    const userId = req.user!.sub
    const { poId } = req.params
    const result = await service.approve(tenantId, poId, userId, req.body, { features: req.user!.features, tier: req.user!.tier })
    sendSuccess(res, result)
  },

  async rejectPurchaseOrder(req: Request, res: Response) {
    const tenantId = req.user!.tenantId
    const { poId } = req.params
    const result = await service.reject(tenantId, poId, req.body, { features: req.user!.features, tier: req.user!.tier })
    sendSuccess(res, result)
  },

  async sendPurchaseOrder(req: Request, res: Response) {
    const tenantId = req.user!.tenantId
    const userId = req.user!.sub
    const { poId } = req.params
    const result = await service.send(tenantId, poId, userId, req.body, { features: req.user!.features, tier: req.user!.tier })
    sendSuccess(res, result)
  },

  async acknowledgePurchaseOrder(req: Request, res: Response) {
    const tenantId = req.user!.tenantId
    const { poId } = req.params
    const result = await service.acknowledge(tenantId, poId, req.body, { features: req.user!.features, tier: req.user!.tier })
    sendSuccess(res, result)
  },

  async receiveGoods(req: Request, res: Response) {
    const tenantId = req.user!.tenantId
    const userId = req.user!.sub
    const { poId } = req.params
    const result = await service.receiveGoods(tenantId, poId, userId, req.body, { features: req.user!.features, tier: req.user!.tier })
    sendSuccess(res, result)
  },

  async markInvoiced(req: Request, res: Response) {
    const tenantId = req.user!.tenantId
    const { poId } = req.params
    const result = await service.markInvoiced(tenantId, poId, req.body, { features: req.user!.features, tier: req.user!.tier })
    sendSuccess(res, result)
  },

  async markPaid(req: Request, res: Response) {
    const tenantId = req.user!.tenantId
    const { poId } = req.params
    const result = await service.markPaid(tenantId, poId, req.body, { features: req.user!.features, tier: req.user!.tier })
    sendSuccess(res, result)
  },

  async cancelPurchaseOrder(req: Request, res: Response) {
    const tenantId = req.user!.tenantId
    const userId = req.user!.sub
    const { poId } = req.params
    const result = await service.cancel(tenantId, poId, userId, req.body, { features: req.user!.features, tier: req.user!.tier })
    sendSuccess(res, result)
  },

  async deletePurchaseOrder(req: Request, res: Response) {
    const tenantId = req.user!.tenantId
    const { poId } = req.params
    await service.delete(tenantId, poId, { features: req.user!.features, tier: req.user!.tier })
    sendSuccess(res, { success: true })
  },

  async listOverduePurchaseOrders(req: Request, res: Response) {
    const tenantId = req.user!.tenantId
    const result = await service.listOverdue(tenantId, { features: req.user!.features, tier: req.user!.tier })
    sendSuccess(res, result)
  },

  async duplicatePurchaseOrder(req: Request, res: Response) {
    const tenantId = req.user!.tenantId
    const userId = req.user!.sub
    const { poId } = req.params
    const result = await service.duplicate(tenantId, poId, userId, { features: req.user!.features, tier: req.user!.tier })
    sendSuccess(res, result, 201)
  },

  async getPurchaseOrderPdf(req: Request, res: Response) {
    const tenantId = req.user!.tenantId
    const { poId } = req.params
    const result = await service.getPdf(tenantId, poId, { features: req.user!.features, tier: req.user!.tier })
    sendSuccess(res, result)
  },
}
