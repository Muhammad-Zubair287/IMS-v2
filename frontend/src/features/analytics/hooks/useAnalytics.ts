import { useQuery } from '@tanstack/react-query'
import { analyticsApi } from '../api/analyticsApi'
import { analyticsQueryKeys } from '../utils/queryKeys'
import type {
  AiFilters,
  DashboardActivityFilters,
  DashboardAlertsFilters,
  DemandFilters,
  StockAnalyticsFilters,
  TopProductsFilters,
} from '../types'

export function useDashboardKPIs(enabled = true) {
  return useQuery({
    queryKey: analyticsQueryKeys.dashboard.kpis(),
    queryFn: () => analyticsApi.getDashboardKpis(),
    enabled,
    staleTime: 60 * 1000,
    retry: 1,
  })
}

export function useDashboardActivity(filters: DashboardActivityFilters = {}, enabled = true) {
  return useQuery({
    queryKey: analyticsQueryKeys.dashboard.activity({ ...filters }),
    queryFn: () => analyticsApi.getDashboardActivity(filters),
    enabled,
    staleTime: 60 * 1000,
    retry: 1,
  })
}

export function useDashboardAlerts(filters: DashboardAlertsFilters = {}, enabled = true) {
  return useQuery({
    queryKey: analyticsQueryKeys.dashboard.alerts({ ...filters }),
    queryFn: () => analyticsApi.getDashboardAlerts(filters),
    enabled,
    staleTime: 60 * 1000,
    retry: 1,
  })
}

export function useAiForecast(enabled = true) {
  return useQuery({
    queryKey: analyticsQueryKeys.ai.forecast(),
    queryFn: () => analyticsApi.getForecast(),
    enabled,
    staleTime: 5 * 60 * 1000,
    retry: 1,
  })
}

export function useDemandAnalytics(filters: DemandFilters = {}, enabled = true) {
  return useQuery({
    queryKey: analyticsQueryKeys.demand({ ...filters }),
    queryFn: () => analyticsApi.getDemand(filters),
    enabled,
    staleTime: 5 * 60 * 1000,
    retry: 1,
  })
}

export function useStockMovementAnalytics(filters: StockAnalyticsFilters = {}, enabled = true) {
  return useQuery({
    queryKey: analyticsQueryKeys.stockMovement({ ...filters }),
    queryFn: () => analyticsApi.getStockMovement(filters),
    enabled,
    staleTime: 5 * 60 * 1000,
    retry: 1,
  })
}

export function useStockValueTrendAnalytics(filters: StockAnalyticsFilters = {}, enabled = true) {
  return useQuery({
    queryKey: analyticsQueryKeys.stockValueTrend({ ...filters }),
    queryFn: () => analyticsApi.getStockValueTrend(filters),
    enabled,
    staleTime: 5 * 60 * 1000,
    retry: 1,
  })
}

export function useTopProductsAnalytics(filters: TopProductsFilters = {}, enabled = true) {
  return useQuery({
    queryKey: analyticsQueryKeys.topProducts({ ...filters }),
    queryFn: () => analyticsApi.getTopProducts(filters),
    enabled,
    staleTime: 5 * 60 * 1000,
    retry: 1,
  })
}

export function useTransactionBreakdownAnalytics(filters: StockAnalyticsFilters = {}, enabled = true) {
  return useQuery({
    queryKey: analyticsQueryKeys.transactionBreakdown({ ...filters }),
    queryFn: () => analyticsApi.getTransactionBreakdown(filters),
    enabled,
    staleTime: 5 * 60 * 1000,
    retry: 1,
  })
}

export function useCategoryDistributionAnalytics(enabled = true) {
  return useQuery({
    queryKey: analyticsQueryKeys.categoryDistribution(),
    queryFn: () => analyticsApi.getCategoryDistribution(),
    enabled,
    staleTime: 5 * 60 * 1000,
    retry: 1,
  })
}

export function useDeadStockSummaryAnalytics(enabled = true) {
  return useQuery({
    queryKey: analyticsQueryKeys.deadStockSummary(),
    queryFn: () => analyticsApi.getDeadStockSummary(),
    enabled,
    staleTime: 5 * 60 * 1000,
    retry: 1,
  })
}

export function useWarehouseUtilisationAnalytics(filters: StockAnalyticsFilters = {}, enabled = true) {
  return useQuery({
    queryKey: analyticsQueryKeys.warehouseUtilisation({ ...filters }),
    queryFn: () => analyticsApi.getWarehouseUtilisation(filters),
    enabled,
    staleTime: 5 * 60 * 1000,
    retry: 1,
  })
}

export function useWarehouseActivityAnalytics(filters: StockAnalyticsFilters = {}, enabled = true) {
  return useQuery({
    queryKey: analyticsQueryKeys.warehouseActivity({ ...filters }),
    queryFn: () => analyticsApi.getWarehouseActivity(filters),
    enabled,
    staleTime: 5 * 60 * 1000,
    retry: 1,
  })
}

export function useTransferVolumeAnalytics(filters: StockAnalyticsFilters = {}, enabled = true) {
  return useQuery({
    queryKey: analyticsQueryKeys.transferVolume({ ...filters }),
    queryFn: () => analyticsApi.getTransferVolume(filters),
    enabled,
    staleTime: 5 * 60 * 1000,
    retry: 1,
  })
}

export function useSupplierDeliveryAnalytics(filters: StockAnalyticsFilters = {}, enabled = true) {
  return useQuery({
    queryKey: analyticsQueryKeys.supplierDelivery({ ...filters }),
    queryFn: () => analyticsApi.getSupplierDelivery(filters),
    enabled,
    staleTime: 5 * 60 * 1000,
    retry: 1,
  })
}

export function usePoSpendTrendAnalytics(filters: StockAnalyticsFilters = {}, enabled = true) {
  return useQuery({
    queryKey: analyticsQueryKeys.poSpendTrend({ ...filters }),
    queryFn: () => analyticsApi.getPoSpendTrend(filters),
    enabled,
    staleTime: 5 * 60 * 1000,
    retry: 1,
  })
}

export function useStockTakeAccuracyAnalytics(enabled = true) {
  return useQuery({
    queryKey: analyticsQueryKeys.stockTakeAccuracy(),
    queryFn: () => analyticsApi.getStockTakeAccuracy(),
    enabled,
    staleTime: 5 * 60 * 1000,
    retry: 1,
  })
}

export function useAiStockoutRiskAnalytics(filters: AiFilters = {}, enabled = true) {
  return useQuery({
    queryKey: analyticsQueryKeys.ai.stockoutRisk({ ...filters }),
    queryFn: () => analyticsApi.getAiStockoutRisk(filters),
    enabled,
    staleTime: 5 * 60 * 1000,
    retry: 1,
  })
}

export function useAiSeasonalHeatmapAnalytics(filters: AiFilters = {}, enabled = true) {
  return useQuery({
    queryKey: analyticsQueryKeys.ai.seasonalHeatmap({ ...filters }),
    queryFn: () => analyticsApi.getAiSeasonalHeatmap(filters),
    enabled,
    staleTime: 5 * 60 * 1000,
    retry: 1,
  })
}

export function useAiReorderCalendarAnalytics(filters: AiFilters = {}, enabled = true) {
  return useQuery({
    queryKey: analyticsQueryKeys.ai.reorderCalendar({ ...filters }),
    queryFn: () => analyticsApi.getAiReorderCalendar(filters),
    enabled,
    staleTime: 5 * 60 * 1000,
    retry: 1,
  })
}

export function useAiInsightsSummaryAnalytics(enabled = true) {
  return useQuery({
    queryKey: analyticsQueryKeys.ai.insightsSummary(),
    queryFn: () => analyticsApi.getAiInsightsSummary(),
    enabled,
    staleTime: 5 * 60 * 1000,
    retry: 1,
  })
}
