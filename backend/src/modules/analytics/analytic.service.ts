import { FEATURES } from '@/constants'
import { assertFeatureEnabled } from '@/utils/featureAccess'
import { Product, Transaction, ProductForecast } from '@/models'
import { getRedisClient } from '@/config/redis'
import { ValidationError } from '@/utils/errors'
import { ANALYTICS_CACHE, ANALYTICS_ERROR_CODES, buildKpiCacheKey } from './analytics.constants'
import type {
  ForecastAnalytics,
  DemandAnalytics,
  DashboardKpisAnalytics,
  DashboardActivityItem,
  DashboardAlertItem,
  StockMovementAnalytics,
  TopProductsAnalytics,
  TransactionBreakdownAnalytics,
  CategoryDistributionAnalytics,
  DeadStockSummaryAnalytics,
  WarehouseUtilisationAnalytics,
  WarehouseActivityAnalytics,
  TransferVolumeAnalytics,
  SupplierDeliveryAnalytics,
  PoSpendTrendAnalytics,
  StockTakeAccuracyAnalytics,
  AiForecastAnalytics,
  AiStockoutRiskAnalytics,
  AiSeasonalHeatmapAnalytics,
  AiReorderCalendarAnalytics,
  AiInsightsSummaryAnalytics,
} from './analytic.types'
import type {
  StockAnalyticsFiltersInput,
  TopProductsFiltersInput,
  AiFiltersInput,
} from './analytic.schema'

function buildDateRange(from?: Date, to?: Date): { $gte: Date; $lte: Date } {
  const now = new Date()
  const start = from ?? new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)
  const end = to ?? now
  return { $gte: start, $lte: end }
}

function granularityFormat(granularity: 'day' | 'week' | 'month'): string {
  if (granularity === 'month') return '%Y-%m'
  if (granularity === 'week') return '%Y-W%V'
  return '%Y-%m-%d'
}

function buildWarehouseMatch(
  requestedWarehouseId: string | undefined,
  requesterWarehouseIds?: string[],
): Record<string, unknown> {
  if (!requesterWarehouseIds || requesterWarehouseIds.length === 0) {
    return requestedWarehouseId ? { warehouseId: requestedWarehouseId } : {}
  }

  if (requestedWarehouseId) {
    if (!requesterWarehouseIds.includes(requestedWarehouseId)) {
      throw new ValidationError('Requested warehouse is outside user warehouse scope', {
        requestedWarehouseId,
      })
    }
    return { warehouseId: requestedWarehouseId }
  }

  return { warehouseId: { $in: requesterWarehouseIds } }
}

export const analyticsService = {
  async getDashboardKpis(
    tenantId: string,
    requesterWarehouseIds?: string[],
  ): Promise<DashboardKpisAnalytics> {
    const warehouseScopeKey =
      requesterWarehouseIds && requesterWarehouseIds.length > 0
        ? [...requesterWarehouseIds].sort().join(',')
        : 'all'

    const cacheKey = buildKpiCacheKey(tenantId, warehouseScopeKey)

    try {
      const redis = getRedisClient()
      const cached = await redis.get(cacheKey)
      if (cached) {
        const parsed = JSON.parse(cached) as DashboardKpisAnalytics
        return {
          ...parsed,
          meta: {
            ...parsed.meta,
            fromCache: true,
          },
        }
      }
    } catch {
      // Ignore cache errors and continue to compute response.
    }

    const warehouseMatch = buildWarehouseMatch(undefined, requesterWarehouseIds)
    const todayStart = new Date()
    todayStart.setHours(0, 0, 0, 0)

    const [transactionsTodayValue, pendingApprovalsValue] = await Promise.all([
      Transaction.countDocuments({ tenantId, createdAt: { $gte: todayStart }, ...warehouseMatch }),
      Transaction.countDocuments({ tenantId, status: 'pending_approval', ...warehouseMatch }),
    ])

    const result: DashboardKpisAnalytics = {
      transactionsToday: {
        value: transactionsTodayValue,
        trend: 'flat',
        changeVsYesterday: 0,
        breakdown: {
          stockIn: 0,
          stockOut: 0,
          adjustments: 0,
        },
      },
      lowStockCount: {
        value: 0,
        critical: 0,
        trend: 'flat',
        changeVs7DaysAgo: 0,
      },
      pendingApprovals: {
        value: pendingApprovalsValue,
        oldestPendingHours: 0,
      },
      totalStockValue: {
        value: 0,
        currency: 'USD',
        trend: 'flat',
        changeVsLastWeek: 0,
        productsWithNoCost: 0,
      },
      meta: {
        computedAt: new Date().toISOString(),
        fromCache: false,
        warehouseScope:
          requesterWarehouseIds && requesterWarehouseIds.length > 0
            ? requesterWarehouseIds
            : 'all',
      },
    }

    try {
      const redis = getRedisClient()
      await redis.set(
        cacheKey,
        JSON.stringify(result),
        'EX',
        ANALYTICS_CACHE.KPI_TTL_SECONDS,
      )
    } catch {
      // Ignore cache set errors.
    }

    return result
  },

  async getDashboardActivity(
    _tenantId: string,
    _limit: number,
  ): Promise<DashboardActivityItem[]> {
    return []
  },

  async getDashboardAlerts(
    _tenantId: string,
    _limit: number,
  ): Promise<DashboardAlertItem[]> {
    return []
  },

  async getForecast(
    _tenantId: string,
    requester: { features: Record<string, boolean>; tier: string },
  ): Promise<ForecastAnalytics> {
    assertFeatureEnabled(requester.features, FEATURES.PREDICTIVE_ANALYTICS, requester.tier)

    return {
      productCount: 0,
      highRiskCount: 0,
      generatedAt: new Date().toISOString(),
    }
  },

  async getDemand(
    _tenantId: string,
    groupBy: 'day' | 'week' | 'month',
    requester: { features: Record<string, boolean>; tier: string },
  ): Promise<DemandAnalytics> {
    assertFeatureEnabled(requester.features, FEATURES.PREDICTIVE_ANALYTICS, requester.tier)

    return {
      groupBy,
      points: [],
    }
  },

  async getStockMovement(
    tenantId: string,
    filters: StockAnalyticsFiltersInput,
    requesterWarehouseIds?: string[],
  ): Promise<StockMovementAnalytics> {
    const dateRange = buildDateRange(filters.from, filters.to)
    const format = granularityFormat(filters.granularity)

    const rows = await Transaction.aggregate([
      {
        $match: {
          tenantId,
          createdAt: dateRange,
          ...buildWarehouseMatch(filters.warehouseId, requesterWarehouseIds),
        },
      },
      {
        $group: {
          _id: {
            bucket: { $dateToString: { format, date: '$createdAt' } },
            type: '$type',
          },
          quantity: { $sum: '$quantity' },
        },
      },
      {
        $group: {
          _id: '$_id.bucket',
          stockIn: {
            $sum: {
              $cond: [{ $in: ['$_id.type', ['STOCK_IN', 'RETURN_IN', 'PRODUCTION']] }, '$quantity', 0],
            },
          },
          stockOut: {
            $sum: {
              $cond: [{ $in: ['$_id.type', ['STOCK_OUT', 'RETURN_OUT', 'DAMAGED']] }, '$quantity', 0],
            },
          },
        },
      },
      { $sort: { _id: 1 } },
    ])

    return {
      granularity: filters.granularity,
      points: rows.map((row) => ({
        label: String(row._id),
        stockIn: Number(row.stockIn ?? 0),
        stockOut: Number(row.stockOut ?? 0),
      })),
    }
  },

  async getStockValueTrend(
    tenantId: string,
    filters: StockAnalyticsFiltersInput,
    requesterWarehouseIds?: string[],
  ): Promise<{ granularity: 'day' | 'week' | 'month'; points: Array<{ label: string; valueCents: number }> }> {
    const dateRange = buildDateRange(filters.from, filters.to)
    const format = granularityFormat(filters.granularity)

    const rows = await Transaction.aggregate([
      {
        $match: {
          tenantId,
          createdAt: dateRange,
          ...buildWarehouseMatch(filters.warehouseId, requesterWarehouseIds),
        },
      },
      {
        $group: {
          _id: { $dateToString: { format, date: '$createdAt' } },
          valueCents: { $sum: '$totalCost' },
        },
      },
      { $sort: { _id: 1 } },
    ])

    return {
      granularity: filters.granularity,
      points: rows.map((row) => ({ label: String(row._id), valueCents: Number(row.valueCents ?? 0) })),
    }
  },

  async getTopProducts(
    tenantId: string,
    filters: TopProductsFiltersInput,
    requesterWarehouseIds?: string[],
  ): Promise<TopProductsAnalytics> {
    const dateRange = buildDateRange(filters.from, filters.to)

    const rows = await Transaction.aggregate([
      {
        $match: {
          tenantId,
          createdAt: dateRange,
          ...buildWarehouseMatch(filters.warehouseId, requesterWarehouseIds),
        },
      },
      {
        $group: {
          _id: { productId: '$productId', sku: '$sku', name: '$productName' },
          quantity: { $sum: '$quantity' },
        },
      },
      { $sort: { quantity: -1 } },
      { $limit: filters.limit },
    ])

    return {
      items: rows.map((row) => ({
        productId: String(row._id.productId),
        sku: String(row._id.sku),
        name: String(row._id.name),
        quantity: Number(row.quantity ?? 0),
      })),
    }
  },

  async getTransactionBreakdown(
    tenantId: string,
    filters: StockAnalyticsFiltersInput,
    requesterWarehouseIds?: string[],
  ): Promise<TransactionBreakdownAnalytics> {
    const dateRange = buildDateRange(filters.from, filters.to)
    const rows = await Transaction.aggregate([
      {
        $match: {
          tenantId,
          createdAt: dateRange,
          ...buildWarehouseMatch(filters.warehouseId, requesterWarehouseIds),
        },
      },
      { $group: { _id: '$type', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ])

    return {
      byType: rows.map((row) => ({ type: String(row._id), count: Number(row.count ?? 0) })),
    }
  },

  async getCategoryDistribution(tenantId: string): Promise<CategoryDistributionAnalytics> {
    const rows = await Product.aggregate([
      {
        $match: {
          tenantId,
          deletedAt: null,
        },
      },
      {
        $group: {
          _id: { $ifNull: ['$category', 'Uncategorized'] },
          count: { $sum: 1 },
        },
      },
      { $sort: { count: -1 } },
    ])

    return {
      byCategory: rows.map((row) => ({ category: String(row._id), count: Number(row.count ?? 0) })),
    }
  },

  async getDeadStockSummary(tenantId: string): Promise<DeadStockSummaryAnalytics> {
    const ninetyDaysAgo = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000)
    const movedProductRows = await Transaction.aggregate([
      {
        $match: {
          tenantId,
          createdAt: { $gte: ninetyDaysAgo },
        },
      },
      { $group: { _id: '$productId' } },
    ])

    const movedProductIds = movedProductRows.map((row) => row._id)
    const deadStockCount = await Product.countDocuments({
      tenantId,
      deletedAt: null,
      _id: { $nin: movedProductIds },
    })

    return {
      totalDeadStockProducts: deadStockCount,
    }
  },

  async getWarehouseUtilisation(
    tenantId: string,
    filters: StockAnalyticsFiltersInput,
    requesterWarehouseIds?: string[],
  ): Promise<WarehouseUtilisationAnalytics> {
    const products = await Product.find(
      {
        tenantId,
        deletedAt: null,
      },
      { warehouseStock: 1 },
    ).lean()

    const qtyByWarehouse: Record<string, number> = {}
    for (const product of products as Array<{ warehouseStock?: Array<{ warehouseId: string; quantity: number }> }>) {
      for (const stock of product.warehouseStock ?? []) {
        if (filters.warehouseId && stock.warehouseId !== filters.warehouseId) continue
        if (requesterWarehouseIds && requesterWarehouseIds.length > 0 && !requesterWarehouseIds.includes(stock.warehouseId)) continue
        qtyByWarehouse[stock.warehouseId] = (qtyByWarehouse[stock.warehouseId] ?? 0) + (stock.quantity ?? 0)
      }
    }

    const max = Math.max(1, ...Object.values(qtyByWarehouse))
    return {
      warehouses: Object.entries(qtyByWarehouse).map(([warehouseId, currentQty]) => ({
        warehouseId,
        currentQty,
        utilizationPct: Math.round((currentQty / max) * 100),
      })),
    }
  },

  async getWarehouseActivity(
    tenantId: string,
    filters: StockAnalyticsFiltersInput,
    requesterWarehouseIds?: string[],
  ): Promise<WarehouseActivityAnalytics> {
    const dateRange = buildDateRange(filters.from, filters.to)
    const rows = await Transaction.aggregate([
      {
        $match: {
          tenantId,
          createdAt: dateRange,
          ...buildWarehouseMatch(filters.warehouseId, requesterWarehouseIds),
        },
      },
      { $group: { _id: '$warehouseId', transactionCount: { $sum: 1 } } },
      { $sort: { transactionCount: -1 } },
    ])

    return {
      byWarehouse: rows.map((row) => ({
        warehouseId: String(row._id),
        transactionCount: Number(row.transactionCount ?? 0),
      })),
    }
  },

  async getTransferVolume(
    tenantId: string,
    filters: StockAnalyticsFiltersInput,
    requesterWarehouseIds?: string[],
  ): Promise<TransferVolumeAnalytics> {
    const dateRange = buildDateRange(filters.from, filters.to)
    const transferScopeMatch =
      requesterWarehouseIds && requesterWarehouseIds.length > 0
        ? {
            $or: [
              { warehouseId: { $in: requesterWarehouseIds } },
              { toWarehouseId: { $in: requesterWarehouseIds } },
            ],
          }
        : {}
    const rows = await Transaction.aggregate([
      {
        $match: {
          tenantId,
          type: 'TRANSFER',
          createdAt: dateRange,
          ...transferScopeMatch,
          ...(filters.warehouseId ? { $or: [{ warehouseId: filters.warehouseId }, { toWarehouseId: filters.warehouseId }] } : {}),
        },
      },
      {
        $group: {
          _id: null,
          totalTransfers: { $sum: 1 },
          totalQuantity: { $sum: '$quantity' },
        },
      },
    ])

    const row = rows[0]
    return {
      totalTransfers: Number(row?.totalTransfers ?? 0),
      totalQuantity: Number(row?.totalQuantity ?? 0),
    }
  },

  async getSupplierDelivery(
    tenantId: string,
    filters: StockAnalyticsFiltersInput,
    requesterWarehouseIds?: string[],
  ): Promise<SupplierDeliveryAnalytics> {
    const dateRange = buildDateRange(filters.from, filters.to)
    const rows = await Transaction.aggregate([
      {
        $match: {
          tenantId,
          type: 'STOCK_IN',
          supplierId: { $exists: true, $ne: null },
          createdAt: dateRange,
          ...buildWarehouseMatch(filters.warehouseId, requesterWarehouseIds),
        },
      },
      { $group: { _id: '$supplierId', receivedQty: { $sum: '$quantity' } } },
      { $sort: { receivedQty: -1 } },
    ])

    return {
      suppliers: rows.map((row) => ({ supplierId: String(row._id), receivedQty: Number(row.receivedQty ?? 0) })),
    }
  },

  async getPoSpendTrend(
    tenantId: string,
    filters: StockAnalyticsFiltersInput,
    requesterWarehouseIds?: string[],
  ): Promise<PoSpendTrendAnalytics> {
    const dateRange = buildDateRange(filters.from, filters.to)
    const format = granularityFormat(filters.granularity)
    const rows = await Transaction.aggregate([
      {
        $match: {
          tenantId,
          type: 'STOCK_IN',
          createdAt: dateRange,
          ...buildWarehouseMatch(filters.warehouseId, requesterWarehouseIds),
        },
      },
      {
        $group: {
          _id: { $dateToString: { format, date: '$createdAt' } },
          totalCents: { $sum: '$totalCost' },
        },
      },
      { $sort: { _id: 1 } },
    ])

    return {
      points: rows.map((row) => ({ label: String(row._id), totalCents: Number(row.totalCents ?? 0) })),
    }
  },

  async getStockTakeAccuracy(_tenantId: string): Promise<StockTakeAccuracyAnalytics> {
    return {
      accuracyPct: 0,
    }
  },

  async getAiForecast(
    tenantId: string,
    productId: string,
    requester: { features: Record<string, boolean>; tier: string },
  ): Promise<AiForecastAnalytics> {
    assertFeatureEnabled(requester.features, FEATURES.PREDICTIVE_ANALYTICS, requester.tier)

    const forecast = await ProductForecast.findOne({
      tenantId,
      productId,
      status: 'valid',
    })
      .sort({ generatedAt: -1 })
      .lean()

    if (!forecast || !Array.isArray(forecast.forecast) || forecast.forecast.length === 0) {
      return {
        available: false,
        productId,
        reason: ANALYTICS_ERROR_CODES.FORECAST_UNAVAILABLE,
      }
    }

    return {
      available: true,
      productId,
      horizonDays: forecast.horizonDays,
      generatedAt: forecast.generatedAt.toISOString(),
      points: forecast.forecast.map((point) => ({
        date: point.date.toISOString(),
        point: Number(point.point ?? 0),
        lowerBound: Number(point.lowerBound ?? 0),
        upperBound: Number(point.upperBound ?? 0),
      })),
    }
  },

  async getAiStockoutRisk(
    tenantId: string,
    _filters: AiFiltersInput,
    requester: { features: Record<string, boolean>; tier: string },
  ): Promise<AiStockoutRiskAnalytics> {
    assertFeatureEnabled(requester.features, FEATURES.PREDICTIVE_ANALYTICS, requester.tier)

    const forecasts = await ProductForecast.find({ tenantId, status: 'valid' })
      .sort({ generatedAt: -1 })
      .limit(50)
      .lean()

    const byProduct = new Map<string, (typeof forecasts)[number]>()
    for (const row of forecasts) {
      const key = String(row.productId)
      if (!byProduct.has(key)) byProduct.set(key, row)
    }

    const products = await Product.find(
      {
        tenantId,
        _id: { $in: Array.from(byProduct.keys()) },
        deletedAt: null,
      },
      { _id: 1, sku: 1, name: 1, warehouseStock: 1 },
    ).lean()

    const items = products.map((product) => {
      const f = byProduct.get(String(product._id))
      const nextPoint = f?.forecast?.[0]
      const forecastDemand = Number(nextPoint?.point ?? 0)
      const onHand = (product.warehouseStock ?? []).reduce((acc, s) => acc + Number(s.quantity ?? 0), 0)
      const riskScore = forecastDemand <= 0 ? 0 : Math.max(0, Math.min(100, Math.round((forecastDemand / Math.max(1, onHand)) * 100)))

      return {
        productId: String(product._id),
        sku: String(product.sku),
        name: String(product.name),
        riskScore,
      }
    })

    return {
      available: true,
      items: items.sort((a, b) => b.riskScore - a.riskScore).slice(0, 20),
    }
  },

  async getAiSeasonalHeatmap(
    _tenantId: string,
    _filters: AiFiltersInput,
    requester: { features: Record<string, boolean>; tier: string },
  ): Promise<AiSeasonalHeatmapAnalytics> {
    assertFeatureEnabled(requester.features, FEATURES.PREDICTIVE_ANALYTICS, requester.tier)
    return {
      available: true,
      cells: [],
    }
  },

  async getAiReorderCalendar(
    _tenantId: string,
    _filters: AiFiltersInput,
    requester: { features: Record<string, boolean>; tier: string },
  ): Promise<AiReorderCalendarAnalytics> {
    assertFeatureEnabled(requester.features, FEATURES.PREDICTIVE_ANALYTICS, requester.tier)
    return {
      available: true,
      events: [],
    }
  },

  async getAiInsightsSummary(
    tenantId: string,
    requester: { features: Record<string, boolean>; tier: string },
  ): Promise<AiInsightsSummaryAnalytics> {
    assertFeatureEnabled(requester.features, FEATURES.PREDICTIVE_ANALYTICS, requester.tier)

    const [forecastedProducts, highRiskProducts] = await Promise.all([
      ProductForecast.countDocuments({ tenantId, status: 'valid' }),
      ProductForecast.countDocuments({ tenantId, status: { $in: ['error', 'insufficient_data'] } }),
    ])

    return {
      available: true,
      generatedAt: new Date().toISOString(),
      signals: {
        forecastedProducts,
        highRiskProducts,
      },
    }
  },
}
