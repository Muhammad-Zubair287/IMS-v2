import apiClient from '@/lib/axios'
import { ANALYTICS_ENDPOINTS } from '@/constants/endpoints'
import type {
  AiFilters,
  AiInsightsSummaryAnalytics,
  AiReorderCalendarAnalytics,
  AiSeasonalHeatmapAnalytics,
  AiStockoutRiskAnalytics,
  CategoryDistributionAnalytics,
  DashboardActivityFilters,
  DashboardActivityItem,
  DashboardAlertItem,
  DashboardAlertsFilters,
  DashboardKpisAnalytics,
  DeadStockSummaryAnalytics,
  DemandAnalytics,
  DemandFilters,
  ForecastAnalytics,
  PoSpendTrendAnalytics,
  StockAnalyticsFilters,
  StockMovementAnalytics,
  StockTakeAccuracyAnalytics,
  StockValueTrendAnalytics,
  SupplierDeliveryAnalytics,
  TopProductsAnalytics,
  TopProductsFilters,
  TransactionBreakdownAnalytics,
  TransferVolumeAnalytics,
  WarehouseActivityAnalytics,
  WarehouseUtilisationAnalytics,
} from '../types'

export const analyticsApi = {
  getDashboardKpis: async (): Promise<DashboardKpisAnalytics> => {
    const { data } = await apiClient.get<{ success: true; data: DashboardKpisAnalytics }>(
      ANALYTICS_ENDPOINTS.DASHBOARD_KPIS,
    )
    return data.data
  },

  getDashboardActivity: async (filters: DashboardActivityFilters = {}): Promise<DashboardActivityItem[]> => {
    const { data } = await apiClient.get<{ success: true; data: DashboardActivityItem[] }>(
      ANALYTICS_ENDPOINTS.DASHBOARD_ACTIVITY,
      { params: filters },
    )
    return data.data
  },

  getDashboardAlerts: async (filters: DashboardAlertsFilters = {}): Promise<DashboardAlertItem[]> => {
    const { data } = await apiClient.get<{ success: true; data: DashboardAlertItem[] }>(
      ANALYTICS_ENDPOINTS.DASHBOARD_ALERTS,
      { params: filters },
    )
    return data.data
  },

  getForecast: async (): Promise<ForecastAnalytics> => {
    const { data } = await apiClient.get<{ success: true; data: ForecastAnalytics }>(
      ANALYTICS_ENDPOINTS.FORECAST,
    )
    return data.data
  },

  getDemand: async (filters: DemandFilters = {}): Promise<DemandAnalytics> => {
    const { data } = await apiClient.get<{ success: true; data: DemandAnalytics }>(
      ANALYTICS_ENDPOINTS.DEMAND,
      { params: filters },
    )
    return data.data
  },

  getStockMovement: async (filters: StockAnalyticsFilters = {}): Promise<StockMovementAnalytics> => {
    const { data } = await apiClient.get<{ success: true; data: StockMovementAnalytics }>(
      ANALYTICS_ENDPOINTS.STOCK_MOVEMENT,
      { params: filters },
    )
    return data.data
  },

  getStockValueTrend: async (filters: StockAnalyticsFilters = {}): Promise<StockValueTrendAnalytics> => {
    const { data } = await apiClient.get<{ success: true; data: StockValueTrendAnalytics }>(
      ANALYTICS_ENDPOINTS.STOCK_VALUE_TREND,
      { params: filters },
    )
    return data.data
  },

  getTopProducts: async (filters: TopProductsFilters = {}): Promise<TopProductsAnalytics> => {
    const { data } = await apiClient.get<{ success: true; data: TopProductsAnalytics }>(
      ANALYTICS_ENDPOINTS.TOP_PRODUCTS,
      { params: filters },
    )
    return data.data
  },

  getTransactionBreakdown: async (filters: StockAnalyticsFilters = {}): Promise<TransactionBreakdownAnalytics> => {
    const { data } = await apiClient.get<{ success: true; data: TransactionBreakdownAnalytics }>(
      ANALYTICS_ENDPOINTS.TRANSACTION_BREAKDOWN,
      { params: filters },
    )
    return data.data
  },

  getCategoryDistribution: async (): Promise<CategoryDistributionAnalytics> => {
    const { data } = await apiClient.get<{ success: true; data: CategoryDistributionAnalytics }>(
      ANALYTICS_ENDPOINTS.CATEGORY_DISTRIBUTION,
    )
    return data.data
  },

  getDeadStockSummary: async (): Promise<DeadStockSummaryAnalytics> => {
    const { data } = await apiClient.get<{ success: true; data: DeadStockSummaryAnalytics }>(
      ANALYTICS_ENDPOINTS.DEAD_STOCK_SUMMARY,
    )
    return data.data
  },

  getWarehouseUtilisation: async (filters: StockAnalyticsFilters = {}): Promise<WarehouseUtilisationAnalytics> => {
    const { data } = await apiClient.get<{ success: true; data: WarehouseUtilisationAnalytics }>(
      ANALYTICS_ENDPOINTS.WAREHOUSE_UTILISATION,
      { params: filters },
    )
    return data.data
  },

  getWarehouseActivity: async (filters: StockAnalyticsFilters = {}): Promise<WarehouseActivityAnalytics> => {
    const { data } = await apiClient.get<{ success: true; data: WarehouseActivityAnalytics }>(
      ANALYTICS_ENDPOINTS.WAREHOUSE_ACTIVITY,
      { params: filters },
    )
    return data.data
  },

  getTransferVolume: async (filters: StockAnalyticsFilters = {}): Promise<TransferVolumeAnalytics> => {
    const { data } = await apiClient.get<{ success: true; data: TransferVolumeAnalytics }>(
      ANALYTICS_ENDPOINTS.TRANSFER_VOLUME,
      { params: filters },
    )
    return data.data
  },

  getSupplierDelivery: async (filters: StockAnalyticsFilters = {}): Promise<SupplierDeliveryAnalytics> => {
    const { data } = await apiClient.get<{ success: true; data: SupplierDeliveryAnalytics }>(
      ANALYTICS_ENDPOINTS.SUPPLIER_DELIVERY,
      { params: filters },
    )
    return data.data
  },

  getPoSpendTrend: async (filters: StockAnalyticsFilters = {}): Promise<PoSpendTrendAnalytics> => {
    const { data } = await apiClient.get<{ success: true; data: PoSpendTrendAnalytics }>(
      ANALYTICS_ENDPOINTS.PO_SPEND_TREND,
      { params: filters },
    )
    return data.data
  },

  getStockTakeAccuracy: async (): Promise<StockTakeAccuracyAnalytics> => {
    const { data } = await apiClient.get<{ success: true; data: StockTakeAccuracyAnalytics }>(
      ANALYTICS_ENDPOINTS.STOCK_TAKE_ACCURACY,
    )
    return data.data
  },

  getAiStockoutRisk: async (filters: AiFilters = {}): Promise<AiStockoutRiskAnalytics> => {
    const { data } = await apiClient.get<{ success: true; data: AiStockoutRiskAnalytics }>(
      ANALYTICS_ENDPOINTS.AI_STOCKOUT_RISK,
      { params: filters },
    )
    return data.data
  },

  getAiSeasonalHeatmap: async (filters: AiFilters = {}): Promise<AiSeasonalHeatmapAnalytics> => {
    const { data } = await apiClient.get<{ success: true; data: AiSeasonalHeatmapAnalytics }>(
      ANALYTICS_ENDPOINTS.AI_SEASONAL_HEATMAP,
      { params: filters },
    )
    return data.data
  },

  getAiReorderCalendar: async (filters: AiFilters = {}): Promise<AiReorderCalendarAnalytics> => {
    const { data } = await apiClient.get<{ success: true; data: AiReorderCalendarAnalytics }>(
      ANALYTICS_ENDPOINTS.AI_REORDER_CALENDAR,
      { params: filters },
    )
    return data.data
  },

  getAiInsightsSummary: async (): Promise<AiInsightsSummaryAnalytics> => {
    const { data } = await apiClient.get<{ success: true; data: AiInsightsSummaryAnalytics }>(
      ANALYTICS_ENDPOINTS.AI_INSIGHTS_SUMMARY,
    )
    return data.data
  },
}
