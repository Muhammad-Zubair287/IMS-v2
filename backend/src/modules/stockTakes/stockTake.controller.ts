import { Request, Response } from 'express'
import stockTakeService from './stockTake.service'
import { sendSuccess } from '@/utils/apiResponse'

class StockTakeController {
  /**
   * GET /stock-takes — List stock takes
   */
  async listStockTakes(req: Request, res: Response) {
    const tenantId = req.user!.tenantId
    const params = {
      cursor: req.query.cursor as string,
      limit: req.query.limit ? parseInt(req.query.limit as string) : 20,
      status: req.query.status as string,
      warehouseId: req.query.warehouseId as string,
      type: req.query.type as string,
      search: req.query.search as string,
    }

    const result = await stockTakeService.listStockTakes(tenantId, params, { features: req.user!.features, tier: req.user!.tier })
    const meta: { cursor?: string; total?: number } = { total: result.total }
    if (result.nextCursor) meta.cursor = result.nextCursor
    
    return sendSuccess(res, result.stockTakes, 200, meta)
  }

  /**
   * POST /stock-takes — Create stock take
   */
  async createStockTake(req: Request, res: Response) {
    const tenantId = req.user!.tenantId
    const userId = req.user!.sub

    const result = await stockTakeService.createStockTake(tenantId, req.body, userId, { features: req.user!.features, tier: req.user!.tier })
    return sendSuccess(res, result, 201)
  }

  /**
   * GET /stock-takes/:id — Get stock take detail
   */
  async getStockTake(req: Request, res: Response) {
    const { id } = req.params
    const tenantId = req.user!.tenantId

    const result = await stockTakeService.getStockTake(tenantId, id, { features: req.user!.features, tier: req.user!.tier })
    return sendSuccess(res, result)
  }

  /**
   * PATCH /stock-takes/:id — Update stock take metadata
   */
  async updateStockTake(req: Request, res: Response) {
    const { id } = req.params
    const tenantId = req.user!.tenantId

    const result = await stockTakeService.updateStockTake(tenantId, id, req.body, { features: req.user!.features, tier: req.user!.tier })
    return sendSuccess(res, result)
  }

  /**
   * DELETE /stock-takes/:id — Cancel stock take
   */
  async deleteStockTake(req: Request, res: Response) {
    const { id } = req.params
    const tenantId = req.user!.tenantId

    await stockTakeService.deleteStockTake(tenantId, id, { features: req.user!.features, tier: req.user!.tier })
    return sendSuccess(res, { message: 'Stock take cancelled' })
  }

  /**
   * PATCH /stock-takes/:id/start — Start stock take
   */
  async startStockTake(req: Request, res: Response) {
    const { id } = req.params
    const tenantId = req.user!.tenantId

    const result = await stockTakeService.startStockTake(tenantId, id, { features: req.user!.features, tier: req.user!.tier })
    return sendSuccess(res, result)
  }

  /**
   * PATCH /stock-takes/:id/lines/:lineIndex — Update count line
   */
  async updateCountLine(req: Request, res: Response) {
    const { id, lineIndex } = req.params
    const tenantId = req.user!.tenantId

    const result = await stockTakeService.updateCountLine(tenantId, id, parseInt(lineIndex), req.body, { features: req.user!.features, tier: req.user!.tier })
    return sendSuccess(res, result)
  }

  /**
   * GET /stock-takes/:id/discrepancies — Get discrepancy lines
   */
  async getDiscrepancies(req: Request, res: Response) {
    const { id } = req.params
    const tenantId = req.user!.tenantId

    const result = await stockTakeService.getDiscrepancies(tenantId, id, { features: req.user!.features, tier: req.user!.tier })
    return sendSuccess(res, result)
  }

  /**
   * POST /stock-takes/:id/approve — Approve discrepancies
   */
  async approveDiscrepancies(req: Request, res: Response) {
    const { id } = req.params
    const tenantId = req.user!.tenantId

    const result = await stockTakeService.approveDiscrepancies(tenantId, id, req.body.lineIndices, { features: req.user!.features, tier: req.user!.tier })
    return sendSuccess(res, result)
  }

  /**
   * POST /stock-takes/:id/submit-for-review — Move stock take from counting to review
   */
  async submitForReview(req: Request, res: Response) {
    const { id } = req.params
    const tenantId = req.user!.tenantId

    const result = await stockTakeService.submitForReview(tenantId, id, { features: req.user!.features, tier: req.user!.tier })
    return sendSuccess(res, result)
  }

  /**
   * POST /stock-takes/:id/freeze — Freeze outbound transactions for warehouse
   */
  async freezeStockTake(req: Request, res: Response) {
    const { id } = req.params
    const tenantId = req.user!.tenantId

    const result = await stockTakeService.freezeStockTake(tenantId, id, { features: req.user!.features, tier: req.user!.tier })
    return sendSuccess(res, result)
  }

  /**
   * POST /stock-takes/:id/unfreeze — Unfreeze outbound transactions for warehouse
   */
  async unfreezeStockTake(req: Request, res: Response) {
    const { id } = req.params
    const tenantId = req.user!.tenantId

    const result = await stockTakeService.unfreezeStockTake(tenantId, id, { features: req.user!.features, tier: req.user!.tier })
    return sendSuccess(res, result)
  }

  /**
   * POST /stock-takes/:id/complete — Complete and finalize stock take
   */
  async completeStockTake(req: Request, res: Response) {
    const { id } = req.params
    const tenantId = req.user!.tenantId
    const userId = req.user!.sub

    const result = await stockTakeService.completeStockTake(tenantId, id, userId, { features: req.user!.features, tier: req.user!.tier })
    return sendSuccess(res, result)
  }

  /**
   * POST /stock-takes/:id/reveal — Reveal blind count variance values
   */
  async revealStockTake(req: Request, res: Response) {
    const { id } = req.params
    const tenantId = req.user!.tenantId

    const result = await stockTakeService.revealStockTake(tenantId, id, { features: req.user!.features, tier: req.user!.tier })
    return sendSuccess(res, result)
  }

  /**
   * POST /stock-takes/:id/reopen — Reopen a reviewed/completed stock take
   */
  async reopenStockTake(req: Request, res: Response) {
    const { id } = req.params
    const tenantId = req.user!.tenantId

    const result = await stockTakeService.reopenStockTake(tenantId, id, { features: req.user!.features, tier: req.user!.tier })
    return sendSuccess(res, result)
  }

  /**
   * POST /stock-takes/:id/lines/ignore — Ignore discrepancy line
   */
  async ignoreDiscrepancyLine(req: Request, res: Response) {
    const { id } = req.params
    const tenantId = req.user!.tenantId
    const { lineIndex } = req.body as { lineIndex: number }

    const result = await stockTakeService.ignoreDiscrepancyLine(tenantId, id, lineIndex, { features: req.user!.features, tier: req.user!.tier })
    return sendSuccess(res, result)
  }

  /**
   * POST /stock-takes/:id/assign — Assign users
   */
  async assignStockTake(req: Request, res: Response) {
    const { id } = req.params
    const tenantId = req.user!.tenantId
    const { userIds } = req.body as { userIds: string[] }

    const result = await stockTakeService.assignUsers(tenantId, id, userIds, { features: req.user!.features, tier: req.user!.tier })
    return sendSuccess(res, result)
  }

  /**
   * POST /stock-takes/:id/unassign — Unassign users
   */
  async unassignStockTake(req: Request, res: Response) {
    const { id } = req.params
    const tenantId = req.user!.tenantId
    const { userIds } = req.body as { userIds: string[] }

    const result = await stockTakeService.unassignUsers(tenantId, id, userIds, { features: req.user!.features, tier: req.user!.tier })
    return sendSuccess(res, result)
  }

  /**
   * GET /stock-takes/:id/progress — Stock take progress summary
   */
  async getStockTakeProgress(req: Request, res: Response) {
    const { id } = req.params
    const tenantId = req.user!.tenantId

    const result = await stockTakeService.getProgress(tenantId, id, { features: req.user!.features, tier: req.user!.tier })
    return sendSuccess(res, result)
  }

  /**
   * GET /stock-takes/:id/accuracy — Stock take accuracy summary
   */
  async getStockTakeAccuracy(req: Request, res: Response) {
    const { id } = req.params
    const tenantId = req.user!.tenantId

    const result = await stockTakeService.getAccuracy(tenantId, id, { features: req.user!.features, tier: req.user!.tier })
    return sendSuccess(res, result)
  }

  /**
   * GET /stock-takes/:id/export — Export count lines as CSV content
   */
  async exportStockTake(req: Request, res: Response) {
    const { id } = req.params
    const tenantId = req.user!.tenantId

    const result = await stockTakeService.exportStockTake(tenantId, id, { features: req.user!.features, tier: req.user!.tier })
    return sendSuccess(res, result)
  }

  /**
   * GET /stock-takes/:id/history — Stock take audit-like timeline
   */
  async getStockTakeHistory(req: Request, res: Response) {
    const { id } = req.params
    const tenantId = req.user!.tenantId

    const result = await stockTakeService.getHistory(tenantId, id, { features: req.user!.features, tier: req.user!.tier })
    return sendSuccess(res, result)
  }
}

export default new StockTakeController()
