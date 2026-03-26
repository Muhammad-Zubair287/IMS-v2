export interface DashboardKpisAnalytics {
  transactionsToday: {
    value: number
    trend: 'up' | 'down' | 'flat'
    changeVsYesterday: number
    breakdown: {
      stockIn: number
      stockOut: number
      adjustments: number
    }
  }
  lowStockCount: {
    value: number
    critical: number
    trend: 'up' | 'down' | 'flat'
    changeVs7DaysAgo: number
  }
  pendingApprovals: {
    value: number
    oldestPendingHours: number
  }
  totalStockValue: {
    value: number
    currency: string
    trend: 'up' | 'down' | 'flat'
    changeVsLastWeek: number
    productsWithNoCost: number
  }
  meta: {
    computedAt: string
    fromCache: boolean
    warehouseScope: 'all' | string[]
  }
}

export interface DashboardActivityItem {
  id: string
  type: string
  reference?: string
  createdAt: string
  status: string
}

export interface DashboardAlertItem {
  id: string
  level: 'info' | 'warning' | 'critical'
  code: string
  message: string
  createdAt: string
}

export interface ForecastAnalytics {
  productCount: number
  highRiskCount: number
  generatedAt: string
}

export interface DemandPoint {
  label: string
  quantity: number
}

export interface DemandAnalytics {
  groupBy: 'day' | 'week' | 'month'
  points: DemandPoint[]
}

export interface StockMovementPoint {
  label: string
  stockIn: number
  stockOut: number
}

export interface StockMovementAnalytics {
  granularity: 'day' | 'week' | 'month'
  points: StockMovementPoint[]
}

export interface StockValueTrendAnalytics {
  granularity: 'day' | 'week' | 'month'
  points: Array<{ label: string; valueCents: number }>
}

export interface TopProductItem {
  productId: string
  sku: string
  name: string
  quantity: number
}

export interface TopProductsAnalytics {
  items: TopProductItem[]
}

export interface TransactionBreakdownAnalytics {
  byType: Array<{ type: string; count: number }>
}

export interface CategoryDistributionAnalytics {
  byCategory: Array<{ category: string; count: number }>
}

export interface DeadStockSummaryAnalytics {
  totalDeadStockProducts: number
}

export interface WarehouseUtilisationAnalytics {
  warehouses: Array<{
    warehouseId: string
    currentQty: number
    utilizationPct: number
  }>
}

export interface WarehouseActivityAnalytics {
  byWarehouse: Array<{
    warehouseId: string
    transactionCount: number
  }>
}

export interface TransferVolumeAnalytics {
  totalTransfers: number
  totalQuantity: number
}

export interface SupplierDeliveryAnalytics {
  suppliers: Array<{
    supplierId: string
    receivedQty: number
  }>
}

export interface PoSpendTrendAnalytics {
  points: Array<{
    label: string
    totalCents: number
  }>
}

export interface StockTakeAccuracyAnalytics {
  accuracyPct: number
}

export interface AiStockoutRiskAnalytics {
  available: boolean
  items: Array<{
    productId: string
    sku: string
    name: string
    riskScore: number
  }>
}

export interface AiSeasonalHeatmapAnalytics {
  available: boolean
  cells: Array<{ bucket: string; intensity: number }>
}

export interface AiReorderCalendarAnalytics {
  available: boolean
  events: Array<{ date: string; productId: string; sku: string; suggestedQty: number }>
}

export interface AiInsightsSummaryAnalytics {
  available: boolean
  generatedAt: string
  signals: {
    forecastedProducts: number
    highRiskProducts: number
  }
}

export interface DashboardActivityFilters {
  limit?: number
}

export interface DashboardAlertsFilters {
  limit?: number
}

export interface DemandFilters {
  groupBy?: 'day' | 'week' | 'month'
}

export interface StockAnalyticsFilters {
  from?: string
  to?: string
  warehouseId?: string
  granularity?: 'day' | 'week' | 'month'
}

export interface TopProductsFilters extends StockAnalyticsFilters {
  limit?: number
}

export interface AiFilters extends StockAnalyticsFilters {
  limit?: number
}
