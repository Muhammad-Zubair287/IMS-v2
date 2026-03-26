import stockTakeRepository from './stockTake.repository'
import { StockTake, STOCK_TAKE_STATUSES, STOCK_TAKE_COUNT_LINE_STATUSES, Product, Transaction } from '@/models'
import { Types } from 'mongoose'
import { StockTakeResponse, DiscrepanciesReport, DiscrepancyLineResponse } from './stockTake.types'
import { NotFoundError, ValidationError } from '@/utils/errors'
import { clearWarehouseFreeze, setWarehouseFreeze } from '@/utils/stockTakeFreeze'
import { FEATURES, TRANSACTION_STATUSES, TRANSACTION_TYPES, type Feature } from '@/constants'
import { assertFeatureEnabled } from '@/utils/featureAccess'
import { webhookService } from '@/modules/webhooks/webhook.service'

const STOCK_TAKE_ALLOWED_TRANSITIONS: Record<string, string[]> = {
  [STOCK_TAKE_STATUSES.DRAFT]: [STOCK_TAKE_STATUSES.IN_PROGRESS, STOCK_TAKE_STATUSES.CANCELLED],
  [STOCK_TAKE_STATUSES.IN_PROGRESS]: [STOCK_TAKE_STATUSES.COUNTING, STOCK_TAKE_STATUSES.REVIEW, STOCK_TAKE_STATUSES.CANCELLED],
  [STOCK_TAKE_STATUSES.COUNTING]: [STOCK_TAKE_STATUSES.REVIEW, STOCK_TAKE_STATUSES.CANCELLED],
  [STOCK_TAKE_STATUSES.REVIEW]: [STOCK_TAKE_STATUSES.COMPLETED, STOCK_TAKE_STATUSES.IN_PROGRESS, STOCK_TAKE_STATUSES.CANCELLED],
  [STOCK_TAKE_STATUSES.COMPLETED]: [],
  [STOCK_TAKE_STATUSES.CANCELLED]: [],
}

function assertTransition(currentStatus: string, nextStatus: string, action: string): void {
  if (currentStatus === nextStatus) return

  const allowed = STOCK_TAKE_ALLOWED_TRANSITIONS[currentStatus] ?? []
  if (!allowed.includes(nextStatus)) {
    throw new ValidationError(`Cannot ${action} when stock take status is ${currentStatus}.`, {
      currentStatus,
      attemptedStatus: nextStatus,
      allowedTransitions: allowed,
    })
  }
}

/**
 * Transform Mongoose document to API response
 */
function stockTakeToResponse(doc: any): StockTakeResponse {
  const shouldRevealBlindValues = !doc.isBlind
    || doc.status === STOCK_TAKE_STATUSES.REVIEW
    || doc.status === STOCK_TAKE_STATUSES.COMPLETED

  return {
    id: doc._id.toString(),
    tenantId: doc.tenantId.toString(),
    name: doc.name,
    type: doc.type,
    warehouseId: doc.warehouseId.toString(),
    zoneIds: doc.zoneIds?.map((id: any) => id.toString()) || [],
    categoryIds: doc.categoryIds?.map((id: any) => id.toString()) || [],
    productIds: doc.productIds?.map((id: any) => id.toString()) || [],
    status: doc.status,
    isBlind: doc.isBlind,
    scheduledAt: doc.scheduledAt?.toISOString(),
    recurrence: doc.recurrence,
    startedAt: doc.startedAt?.toISOString(),
    completedAt: doc.completedAt?.toISOString(),
    assignedTo: doc.assignedTo?.map((id: any) => id.toString()) || [],
    createdBy: doc.createdBy.toString(),
    approvedBy: doc.approvedBy?.toString(),
    summary: doc.summary,
    countLines: doc.countLines.map((line: any) => ({
      productId: line.productId.toString(),
      variantSku: line.variantSku,
      expectedQty: shouldRevealBlindValues ? line.expectedQty : undefined,
      countedQty: line.countedQty,
      varianceQty: shouldRevealBlindValues ? line.varianceQty : undefined,
      varianceValue: shouldRevealBlindValues ? line.varianceValue : undefined,
      status: line.status,
      countedBy: line.countedBy?.toString(),
      countedAt: line.countedAt?.toISOString(),
      recount: line.recount,
      notes: line.notes,
      photoUrls: line.photoUrls,
    })),
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  }
}

class StockTakeService {
  private ensureFeature(requester?: { features: Partial<Record<Feature, boolean>>; tier: string }): void {
    if (!requester) return
    assertFeatureEnabled(requester.features, FEATURES.STOCK_TAKES, requester.tier)
  }

  private buildAdjustmentReference(stockTakeId: string, lineIndex: number): string {
    return `ST_ADJ_${stockTakeId}_${lineIndex}`
  }

  private async applyDiscrepancyAdjustments(
    tenantId: string,
    stockTake: any,
    userId: string,
  ): Promise<void> {
    const approvedLineEntries = stockTake.countLines
      .map((line: any, index: number) => ({ line, index }))
      .filter(
        ({ line }: { line: any; index: number }) =>
          line.status === STOCK_TAKE_COUNT_LINE_STATUSES.APPROVED &&
          typeof line.varianceQty === 'number' &&
          line.varianceQty !== 0,
      )

    if (approvedLineEntries.length === 0) {
      return
    }

    for (const { line, index } of approvedLineEntries) {
      const reference = this.buildAdjustmentReference(stockTake._id.toString(), index)

      const existingTx = await Transaction.findOne({
        tenantId,
        reference,
        type: TRANSACTION_TYPES.ADJUSTMENT,
      })
        .select('_id')
        .lean()
        .exec()

      if (existingTx) {
        continue
      }

      const product = await Product.findOne({
        tenantId,
        _id: line.productId,
        deletedAt: null,
      })
        .select('_id sku name costPrice warehouseStock')
        .exec()

      if (!product) {
        continue
      }

      const unitCost = product.costPrice ?? 0
      const absQty = Math.abs(line.varianceQty)

      await Transaction.create({
        tenantId,
        type: TRANSACTION_TYPES.ADJUSTMENT,
        status: TRANSACTION_STATUSES.COMPLETED,
        productId: String(product._id),
        sku: product.sku,
        productName: product.name,
        warehouseId: String(stockTake.warehouseId),
        quantity: absQty,
        unitCost,
        totalCost: absQty * unitCost,
        reference,
        notes: `Stock take discrepancy adjustment for ${stockTake.name}`,
        performedBy: userId,
        metadata: {
          stockTakeId: String(stockTake._id),
          lineIndex: index,
          varianceQty: line.varianceQty,
        },
      })

      const warehouseId = String(stockTake.warehouseId)
      const matchedStock = product.warehouseStock.find((item: any) => item.warehouseId === warehouseId)

      if (matchedStock) {
        matchedStock.quantity += line.varianceQty
      } else if (line.varianceQty > 0) {
        product.warehouseStock.push({
          warehouseId,
          quantity: line.varianceQty,
          reservedQuantity: 0,
        })
      }

      await product.save()
    }
  }

  /**
   * Create a new stock take
   */
  async createStockTake(
    tenantId: string,
    input: any,
    userId: string,
    requester?: { features: Partial<Record<Feature, boolean>>; tier: string },
  ) {
    this.ensureFeature(requester)

    // Fetch all products matching the filters to create count lines
    let productFilter: any = { tenantId: new Types.ObjectId(tenantId), deletedAt: null }

    if (input.categoryIds && input.categoryIds.length > 0) {
      productFilter.categoryId = { $in: input.categoryIds.map((id: string) => new Types.ObjectId(id)) }
    }

    if (input.productIds && input.productIds.length > 0) {
      productFilter._id = { $in: input.productIds.map((id: string) => new Types.ObjectId(id)) }
    }

    const products = await Product.find(productFilter)
      .select('_id sku name purchasePrice warehouseStocks')
      .exec()

    // Build count lines
    const countLines = products.map((product: any) => {
      let warehouseStock = product.warehouseStocks?.find(
        (ws: any) => ws.warehouseId.toString() === input.warehouseId
      )
      const expectedQty = warehouseStock?.quantity || 0

      return {
        productId: product._id,
        expectedQty,
        varianceQty: 0,
        varianceValue: 0,
        status: STOCK_TAKE_COUNT_LINE_STATUSES.PENDING,
        recount: false,
      }
    })

    const stockTake = new StockTake({
      tenantId: new Types.ObjectId(tenantId),
      name: input.name,
      type: input.type,
      warehouseId: new Types.ObjectId(input.warehouseId),
      zoneIds: input.zoneIds?.map((id: string) => new Types.ObjectId(id)),
      categoryIds: input.categoryIds?.map((id: string) => new Types.ObjectId(id)),
      productIds: input.productIds?.map((id: string) => new Types.ObjectId(id)),
      status: STOCK_TAKE_STATUSES.DRAFT,
      isBlind: input.isBlind || false,
      scheduledAt: input.scheduledAt ? new Date(input.scheduledAt) : null,
      recurrence: input.recurrence || null,
      createdBy: new Types.ObjectId(userId),
      countLines,
    })

    await stockTake.save()
    return stockTakeToResponse(stockTake)
  }

  /**
   * Update stock take metadata (name, assigned staff, etc.)
   */
  async updateStockTake(
    tenantId: string,
    stockTakeId: string,
    input: any,
    requester?: { features: Partial<Record<Feature, boolean>>; tier: string },
  ) {
    this.ensureFeature(requester)

    const stockTake = await stockTakeRepository.findById(tenantId, stockTakeId)
    if (!stockTake) throw new NotFoundError('Stock take')

    if (input.name) stockTake.name = input.name
    if (input.assignedTo) stockTake.assignedTo = input.assignedTo.map((id: string) => new Types.ObjectId(id))
    if (input.isBlind !== undefined) stockTake.isBlind = input.isBlind
    if (input.scheduledAt) stockTake.scheduledAt = new Date(input.scheduledAt)
    if (input.recurrence) stockTake.recurrence = input.recurrence

    await stockTake.save()
    return stockTakeToResponse(stockTake)
  }

  /**
   * List stock takes, paginated
   */
  async listStockTakes(
    tenantId: string,
    params: any,
    requester?: { features: Partial<Record<Feature, boolean>>; tier: string },
  ) {
    this.ensureFeature(requester)

    const limit = Math.min(params.limit || 20, 100)
    const cursor = params.cursor ? new Types.ObjectId(params.cursor) : null

    const filter: any = { tenantId: new Types.ObjectId(tenantId), deletedAt: null }

    if (params.status) filter.status = params.status
    if (params.warehouseId) filter.warehouseId = new Types.ObjectId(params.warehouseId)
    if (params.type) filter.type = params.type
    if (params.search) filter.name = { $regex: params.search, $options: 'i' }

    if (cursor) {
      filter._id = { $lt: cursor }
    }

    const stockTakes = await StockTake.find(filter)
      .sort({ createdAt: -1 })
      .limit(limit + 1)
      .exec()

    const hasMore = stockTakes.length > limit
    const results = hasMore ? stockTakes.slice(0, -1) : stockTakes

    const nextCursor = hasMore ? results[results.length - 1]._id.toString() : undefined

    // Get total count
    const total = await StockTake.countDocuments({ ...filter, _id: { $exists: true } }).exec()

    return {
      stockTakes: results.map((st: any) => stockTakeToResponse(st)),
      nextCursor,
      total,
    }
  }

  /**
   * Get a single stock take
   */
  async getStockTake(
    tenantId: string,
    stockTakeId: string,
    requester?: { features: Partial<Record<Feature, boolean>>; tier: string },
  ) {
    this.ensureFeature(requester)

    const stockTake = await stockTakeRepository.findById(tenantId, stockTakeId)
    if (!stockTake) throw new NotFoundError('Stock take')
    return stockTakeToResponse(stockTake)
  }

  /**
   * Delete (cancel) a stock take
   */
  async deleteStockTake(
    tenantId: string,
    stockTakeId: string,
    requester?: { features: Partial<Record<Feature, boolean>>; tier: string },
  ) {
    this.ensureFeature(requester)

    const stockTake = await stockTakeRepository.findById(tenantId, stockTakeId)
    if (!stockTake) throw new NotFoundError('Stock take')

    if (stockTake.status === STOCK_TAKE_STATUSES.COMPLETED) {
      throw new ValidationError('Completed stock takes cannot be cancelled.')
    }

    assertTransition(stockTake.status, STOCK_TAKE_STATUSES.CANCELLED, 'cancel stock take')

    await stockTakeRepository.softDelete(tenantId, stockTakeId)
    await clearWarehouseFreeze(tenantId, stockTake.warehouseId.toString())
  }

  /**
   * Start the stock take (transition to in_progress, optionally freeze transactions)
   */
  async startStockTake(
    tenantId: string,
    stockTakeId: string,
    requester?: { features: Partial<Record<Feature, boolean>>; tier: string },
  ) {
    this.ensureFeature(requester)

    const stockTake = await stockTakeRepository.findById(tenantId, stockTakeId)
    if (!stockTake) throw new NotFoundError('Stock take')

    assertTransition(stockTake.status, STOCK_TAKE_STATUSES.IN_PROGRESS, 'start stock take')

    stockTake.status = STOCK_TAKE_STATUSES.IN_PROGRESS
    stockTake.startedAt = new Date()
    await stockTake.save()
    const response = stockTakeToResponse(stockTake)

    void webhookService.emitWebhookEvent(tenantId, 'stock_take.started', {
      id: response.id,
      name: response.name,
      status: response.status,
      warehouseId: response.warehouseId,
      startedAt: response.startedAt,
    })

    return response
  }

  /**
   * Update a count line
   */
  async updateCountLine(
    tenantId: string,
    stockTakeId: string,
    lineIndex: number,
    input: any,
    requester?: { features: Partial<Record<Feature, boolean>>; tier: string },
  ) {
    this.ensureFeature(requester)

    const existing = await stockTakeRepository.findById(tenantId, stockTakeId)
    if (!existing) throw new NotFoundError('Stock take')

    const canCountLines =
      existing.status === STOCK_TAKE_STATUSES.IN_PROGRESS || existing.status === STOCK_TAKE_STATUSES.COUNTING

    if (!canCountLines) {
      throw new ValidationError(`Cannot count lines when stock take status is ${existing.status}.`)
    }

    if (existing.status === STOCK_TAKE_STATUSES.IN_PROGRESS) {
      assertTransition(existing.status, STOCK_TAKE_STATUSES.COUNTING, 'begin counting')
      existing.status = STOCK_TAKE_STATUSES.COUNTING
      await existing.save()
    }

    const stockTake = await stockTakeRepository.updateCountLine(tenantId, stockTakeId, lineIndex, input)
    if (!stockTake) throw new NotFoundError('Stock take or count line')

    return stockTakeToResponse(stockTake)
  }

  /**
   * Get discrepancies (variance lines)
   */
  async getDiscrepancies(
    tenantId: string,
    stockTakeId: string,
    requester?: { features: Partial<Record<Feature, boolean>>; tier: string },
  ): Promise<DiscrepanciesReport> {
    this.ensureFeature(requester)

    const stockTake = await stockTakeRepository.findById(tenantId, stockTakeId)
    if (!stockTake) throw new NotFoundError('Stock take')

    const lines: DiscrepancyLineResponse[] = []
    let totalVarianceValue = 0

    for (const countLine of stockTake.countLines) {
      if (countLine.varianceQty !== 0 && countLine.varianceQty !== undefined) {
        const product = await Product.findOne({
          _id: countLine.productId,
          tenantId: new Types.ObjectId(tenantId),
          deletedAt: null,
        }).select('name sku').exec()

        lines.push({
          lineId: stockTake._id.toString(),
          productId: countLine.productId.toString(),
          productName: product?.name || 'Unknown',
          productSku: product?.sku || 'Unknown',
          expectedQty: countLine.expectedQty,
          countedQty: countLine.countedQty,
          varianceQty: countLine.varianceQty,
          varianceValue: countLine.varianceValue || 0,
          status: countLine.status,
          notes: countLine.notes,
        })

        totalVarianceValue += countLine.varianceValue || 0
      }
    }

    return {
      totalDiscrepancies: lines.length,
      totalVarianceValue,
      lines,
    }
  }

  /**
   * Approve discrepancies (mark lines as approved for adjustment)
   */
  async approveDiscrepancies(
    tenantId: string,
    stockTakeId: string,
    lineIndices: number[],
    requester?: { features: Partial<Record<Feature, boolean>>; tier: string },
  ) {
    this.ensureFeature(requester)

    const stockTake = await stockTakeRepository.findById(tenantId, stockTakeId)
    if (!stockTake) throw new NotFoundError('Stock take')

    const canApproveDiscrepancies =
      stockTake.status === STOCK_TAKE_STATUSES.COUNTING || stockTake.status === STOCK_TAKE_STATUSES.REVIEW

    if (!canApproveDiscrepancies) {
      throw new ValidationError(`Cannot approve discrepancies when stock take status is ${stockTake.status}.`)
    }

    if (!lineIndices.length) {
      throw new ValidationError('At least one line index is required for discrepancy approval.')
    }

    const invalidIndices = lineIndices.filter(
      (index) => !Number.isInteger(index) || index < 0 || index >= stockTake.countLines.length
    )
    if (invalidIndices.length > 0) {
      throw new ValidationError('One or more line indices are invalid.', { invalidIndices })
    }

    const nonDiscrepancyIndices = lineIndices.filter(
      (index) => stockTake.countLines[index].status !== STOCK_TAKE_COUNT_LINE_STATUSES.DISCREPANCY
    )
    if (nonDiscrepancyIndices.length > 0) {
      throw new ValidationError('Only discrepancy lines can be approved.', { nonDiscrepancyIndices })
    }

    const updated = await stockTakeRepository.approveDiscrepancyLines(tenantId, stockTakeId, lineIndices)
    if (!updated) throw new NotFoundError('Stock take')

    return stockTakeToResponse(updated)
  }

  /**
   * Submit stock take for review
   */
  async submitForReview(
    tenantId: string,
    stockTakeId: string,
    requester?: { features: Partial<Record<Feature, boolean>>; tier: string },
  ) {
    this.ensureFeature(requester)

    const stockTake = await stockTakeRepository.findById(tenantId, stockTakeId)
    if (!stockTake) throw new NotFoundError('Stock take')

    assertTransition(stockTake.status, STOCK_TAKE_STATUSES.REVIEW, 'submit stock take for review')

    const uncountedLines = stockTake.countLines.filter(
      (line) => line.status === STOCK_TAKE_COUNT_LINE_STATUSES.PENDING
    )
    if (uncountedLines.length > 0) {
      throw new ValidationError('Cannot submit for review while pending count lines exist.', {
        pendingLineCount: uncountedLines.length,
      })
    }

    stockTake.status = STOCK_TAKE_STATUSES.REVIEW
    await stockTake.save()

    return stockTakeToResponse(stockTake)
  }

  /**
   * Complete stock take and apply discrepancy adjustments
   */
  async completeStockTake(
    tenantId: string,
    stockTakeId: string,
    userId: string,
    requester?: { features: Partial<Record<Feature, boolean>>; tier: string },
  ) {
    this.ensureFeature(requester)

    const existing = await stockTakeRepository.findById(tenantId, stockTakeId)
    if (!existing) throw new NotFoundError('Stock take')

    assertTransition(existing.status, STOCK_TAKE_STATUSES.COMPLETED, 'complete stock take')

    const pendingLines = existing.countLines.filter(
      (line) => line.status === STOCK_TAKE_COUNT_LINE_STATUSES.PENDING
    )
    if (pendingLines.length > 0) {
      throw new ValidationError('Cannot complete stock take while pending count lines exist.', {
        pendingLineCount: pendingLines.length,
      })
    }

    const stockTake = await stockTakeRepository.completeStockTake(tenantId, stockTakeId, userId)
    if (!stockTake) throw new NotFoundError('Stock take')

    await this.applyDiscrepancyAdjustments(tenantId, stockTake, userId)
    await clearWarehouseFreeze(tenantId, stockTake.warehouseId.toString())
    const response = stockTakeToResponse(stockTake)

    void webhookService.emitWebhookEvent(tenantId, 'stock_take.completed', {
      id: response.id,
      name: response.name,
      status: response.status,
      warehouseId: response.warehouseId,
      completedAt: response.completedAt,
      summary: response.summary,
    })

    return response
  }

  /**
   * Freeze outbound stock movements for this stock take's warehouse
   */
  async freezeStockTake(
    tenantId: string,
    stockTakeId: string,
    requester?: { features: Partial<Record<Feature, boolean>>; tier: string },
  ) {
    this.ensureFeature(requester)

    const stockTake = await stockTakeRepository.findById(tenantId, stockTakeId)
    if (!stockTake) throw new NotFoundError('Stock take')

    const isTerminalState =
      stockTake.status === STOCK_TAKE_STATUSES.COMPLETED ||
      stockTake.status === STOCK_TAKE_STATUSES.CANCELLED

    if (isTerminalState) {
      throw new ValidationError(`Cannot freeze warehouse when stock take status is ${stockTake.status}.`)
    }

    await setWarehouseFreeze(tenantId, stockTake.warehouseId.toString(), stockTake._id.toString())
    return stockTakeToResponse(stockTake)
  }

  /**
   * Unfreeze outbound stock movements for this stock take's warehouse
   */
  async unfreezeStockTake(
    tenantId: string,
    stockTakeId: string,
    requester?: { features: Partial<Record<Feature, boolean>>; tier: string },
  ) {
    this.ensureFeature(requester)

    const stockTake = await stockTakeRepository.findById(tenantId, stockTakeId)
    if (!stockTake) throw new NotFoundError('Stock take')

    await clearWarehouseFreeze(tenantId, stockTake.warehouseId.toString())
    return stockTakeToResponse(stockTake)
  }

  async revealStockTake(
    tenantId: string,
    stockTakeId: string,
    requester?: { features: Partial<Record<Feature, boolean>>; tier: string },
  ) {
    this.ensureFeature(requester)

    const stockTake = await stockTakeRepository.findById(tenantId, stockTakeId)
    if (!stockTake) throw new NotFoundError('Stock take')

    if (!stockTake.isBlind) {
      return stockTakeToResponse(stockTake)
    }

    if (
      stockTake.status !== STOCK_TAKE_STATUSES.COUNTING
      && stockTake.status !== STOCK_TAKE_STATUSES.REVIEW
      && stockTake.status !== STOCK_TAKE_STATUSES.COMPLETED
    ) {
      throw new ValidationError(`Cannot reveal blind values when stock take status is ${stockTake.status}.`)
    }

    // Blind values are masked at response transformation time; this endpoint
    // explicitly transitions to REVIEW if still in COUNTING to allow reveal.
    if (stockTake.status === STOCK_TAKE_STATUSES.COUNTING) {
      stockTake.status = STOCK_TAKE_STATUSES.REVIEW
      await stockTake.save()
    }

    return stockTakeToResponse(stockTake)
  }

  async reopenStockTake(
    tenantId: string,
    stockTakeId: string,
    requester?: { features: Partial<Record<Feature, boolean>>; tier: string },
  ) {
    this.ensureFeature(requester)

    const stockTake = await stockTakeRepository.findById(tenantId, stockTakeId)
    if (!stockTake) throw new NotFoundError('Stock take')

    if (
      stockTake.status !== STOCK_TAKE_STATUSES.REVIEW
      && stockTake.status !== STOCK_TAKE_STATUSES.COMPLETED
    ) {
      throw new ValidationError(`Cannot reopen stock take when status is ${stockTake.status}.`)
    }

    stockTake.status = STOCK_TAKE_STATUSES.IN_PROGRESS
    stockTake.completedAt = undefined
    await stockTake.save()

    return stockTakeToResponse(stockTake)
  }

  async ignoreDiscrepancyLine(
    tenantId: string,
    stockTakeId: string,
    lineIndex: number,
    requester?: { features: Partial<Record<Feature, boolean>>; tier: string },
  ) {
    this.ensureFeature(requester)

    const stockTake = await stockTakeRepository.findById(tenantId, stockTakeId)
    if (!stockTake) throw new NotFoundError('Stock take')
    if (lineIndex < 0 || lineIndex >= stockTake.countLines.length) {
      throw new ValidationError('Invalid line index')
    }

    const line = stockTake.countLines[lineIndex]
    line.status = STOCK_TAKE_COUNT_LINE_STATUSES.IGNORED
    await stockTake.save()

    return stockTakeToResponse(stockTake)
  }

  async assignUsers(
    tenantId: string,
    stockTakeId: string,
    userIds: string[],
    requester?: { features: Partial<Record<Feature, boolean>>; tier: string },
  ) {
    this.ensureFeature(requester)

    const stockTake = await stockTakeRepository.findById(tenantId, stockTakeId)
    if (!stockTake) throw new NotFoundError('Stock take')

    stockTake.assignedTo = userIds.map((id) => new Types.ObjectId(id))
    await stockTake.save()

    return stockTakeToResponse(stockTake)
  }

  async unassignUsers(
    tenantId: string,
    stockTakeId: string,
    userIds: string[],
    requester?: { features: Partial<Record<Feature, boolean>>; tier: string },
  ) {
    this.ensureFeature(requester)

    const stockTake = await stockTakeRepository.findById(tenantId, stockTakeId)
    if (!stockTake) throw new NotFoundError('Stock take')

    const toRemove = new Set(userIds)
    stockTake.assignedTo = (stockTake.assignedTo ?? []).filter((id) => !toRemove.has(String(id))) as any
    await stockTake.save()

    return stockTakeToResponse(stockTake)
  }

  async getProgress(
    tenantId: string,
    stockTakeId: string,
    requester?: { features: Partial<Record<Feature, boolean>>; tier: string },
  ) {
    this.ensureFeature(requester)

    const stockTake = await stockTakeRepository.findById(tenantId, stockTakeId)
    if (!stockTake) throw new NotFoundError('Stock take')

    const total = stockTake.countLines.length
    const counted = stockTake.countLines.filter((line) => line.countedQty !== undefined && line.countedQty !== null).length
    const discrepancies = stockTake.countLines.filter((line) => line.status === STOCK_TAKE_COUNT_LINE_STATUSES.DISCREPANCY).length
    const pct = total > 0 ? Math.round((counted / total) * 100) : 0

    return {
      stockTakeId,
      status: stockTake.status,
      totalLines: total,
      countedLines: counted,
      discrepancyLines: discrepancies,
      progressPct: pct,
    }
  }

  async getAccuracy(
    tenantId: string,
    stockTakeId: string,
    requester?: { features: Partial<Record<Feature, boolean>>; tier: string },
  ) {
    this.ensureFeature(requester)

    const stockTake = await stockTakeRepository.findById(tenantId, stockTakeId)
    if (!stockTake) throw new NotFoundError('Stock take')

    const summary = stockTake.summary ?? stockTakeRepository.computeSummary(stockTake.countLines as any)
    return {
      stockTakeId,
      accuracyPct: summary.accuracyPct,
      discrepancies: summary.discrepancies,
      totalVarianceValue: summary.totalVarianceValue,
    }
  }

  async exportStockTake(
    tenantId: string,
    stockTakeId: string,
    requester?: { features: Partial<Record<Feature, boolean>>; tier: string },
  ) {
    this.ensureFeature(requester)

    const stockTake = await stockTakeRepository.findById(tenantId, stockTakeId)
    if (!stockTake) throw new NotFoundError('Stock take')

    const header = 'productId,expectedQty,countedQty,varianceQty,varianceValue,status'
    const rows = stockTake.countLines.map((line) => [
      String(line.productId),
      String(line.expectedQty ?? ''),
      String(line.countedQty ?? ''),
      String(line.varianceQty ?? ''),
      String(line.varianceValue ?? ''),
      String(line.status ?? ''),
    ].join(','))

    return {
      fileName: `stock_take_${stockTakeId}_${Date.now()}.csv`,
      content: [header, ...rows].join('\n'),
    }
  }

  async getHistory(
    tenantId: string,
    stockTakeId: string,
    requester?: { features: Partial<Record<Feature, boolean>>; tier: string },
  ) {
    this.ensureFeature(requester)

    const stockTake = await stockTakeRepository.findById(tenantId, stockTakeId)
    if (!stockTake) throw new NotFoundError('Stock take')

    return {
      stockTakeId,
      createdAt: stockTake.createdAt,
      updatedAt: stockTake.updatedAt,
      startedAt: stockTake.startedAt,
      completedAt: stockTake.completedAt,
      status: stockTake.status,
      events: [
        { type: 'created', at: stockTake.createdAt },
        ...(stockTake.startedAt ? [{ type: 'started', at: stockTake.startedAt }] : []),
        ...(stockTake.completedAt ? [{ type: 'completed', at: stockTake.completedAt }] : []),
      ],
    }
  }

  /**
   * Find stock takes for a specific event (used by webhooks, etc.)
   */
  async findStockTakesForEvent(tenantId: string, warehouseId: string) {
    const statuses = [STOCK_TAKE_STATUSES.IN_PROGRESS, STOCK_TAKE_STATUSES.COUNTING]
    const filter: any = {
      tenantId: new Types.ObjectId(tenantId),
      warehouseId: new Types.ObjectId(warehouseId),
      status: { $in: statuses },
      deletedAt: null,
    }

    return StockTake.find(filter).exec()
  }
}

export default new StockTakeService()
