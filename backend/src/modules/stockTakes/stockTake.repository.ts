import { BaseRepository } from '@/repositories/BaseRepository'
import { StockTake, IStockTake, STOCK_TAKE_STATUSES } from '@/models'
import { Types } from 'mongoose'

class StockTakeRepository extends BaseRepository<IStockTake> {
  constructor() {
    super(StockTake)
  }

  /**
   * Find stock takes by warehouse, scoped to tenant
   */
  async findByWarehouse(tenantId: string, warehouseId: string, status?: string) {
    const filter: any = { tenantId: new Types.ObjectId(tenantId), deletedAt: null }

    if (warehouseId) {
      filter.warehouseId = new Types.ObjectId(warehouseId)
    }

    if (status) {
      filter.status = status
    }

    const scope = this.scopeToTenant(tenantId, filter)
    return StockTake.find(scope)
      .sort({ createdAt: -1 })
      .exec()
  }

  /**
   * Find count lines with discrepancies
   */
  async findDiscrepancies(tenantId: string, stockTakeId: string) {
    const stockTake = await this.findById(tenantId, stockTakeId)
    if (!stockTake) return []

    return stockTake.countLines.filter((line: any) => line.varianceQty !== 0 && line.varianceQty !== undefined)
  }

  /**
   * Compute stock take summary after all counts are done
   */
  computeSummary(countLines: any[]) {
    const productsExpected = countLines.length
    const productsCounted = countLines.filter((line) => line.countedQty !== null && line.countedQty !== undefined).length
    const discrepancies = countLines.filter((line) => line.varianceQty !== 0 && line.varianceQty !== undefined).length
    const totalVarianceValue = countLines.reduce((sum, line) => sum + (line.varianceValue || 0), 0)
    const accuracyPct = productsExpected > 0 ? ((productsCounted - discrepancies) / productsExpected) * 100 : 0

    return {
      productsExpected,
      productsCounted,
      discrepancies,
      totalVarianceValue,
      accuracyPct: Math.round(accuracyPct * 100) / 100,
    }
  }

  /**
   * Update a single count line in the stock take
   */
  async updateCountLine(tenantId: string, stockTakeId: string, lineIndex: number, update: any) {
    const stockTake = await this.findById(tenantId, stockTakeId)
    if (!stockTake || lineIndex < 0 || lineIndex >= stockTake.countLines.length) {
      return null
    }

    const line = stockTake.countLines[lineIndex]

    if (update.countedQty !== undefined) {
      line.countedQty = update.countedQty
      line.varianceQty = update.countedQty - line.expectedQty
      line.varianceValue = line.varianceQty * (line.expectedQty * 100) // placeholder: should use product.purchasePrice
      line.status = line.varianceQty === 0 ? 'counted' : 'discrepancy'
    }

    if (update.recount !== undefined) {
      line.recount = update.recount
    }

    if (update.notes !== undefined) {
      line.notes = update.notes
    }

    if (update.countedQty !== undefined) {
      line.countedAt = new Date()
    }

    await stockTake.save()
    return stockTake
  }

  /**
   * Approve specific discrepancy lines for adjustment
   */
  async approveDiscrepancyLines(tenantId: string, stockTakeId: string, lineIndices: number[]) {
    const stockTake = await this.findById(tenantId, stockTakeId)
    if (!stockTake) return null

    lineIndices.forEach((idx) => {
      if (idx >= 0 && idx < stockTake.countLines.length) {
        stockTake.countLines[idx].status = 'approved'
      }
    })

    await stockTake.save()
    return stockTake
  }

  /**
   * Complete a stock take (set status to completed, compute summary)
   */
  async completeStockTake(tenantId: string, stockTakeId: string, approvedBy: string) {
    const stockTake = await this.findById(tenantId, stockTakeId)
    if (!stockTake) return null

    stockTake.status = STOCK_TAKE_STATUSES.COMPLETED
    stockTake.completedAt = new Date()
    stockTake.approvedBy = new Types.ObjectId(approvedBy)
    stockTake.summary = this.computeSummary(stockTake.countLines)

    await stockTake.save()
    return stockTake
  }
}

export default new StockTakeRepository()
