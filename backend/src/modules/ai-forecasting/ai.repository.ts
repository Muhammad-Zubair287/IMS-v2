import { forecastJobRepository, productForecastRepository } from '@/repositories'

import { ForecastHorizonDays } from './ai.types'

export const aiForecastingRepository = {
  getForecastByProduct: (tenantId: string, productId: string, horizonDays: ForecastHorizonDays) =>
    productForecastRepository.getForecast(tenantId, productId, horizonDays),

  getForecastsByWarehouse: async (
    tenantId: string,
    _warehouseId: string,
    horizonDays: ForecastHorizonDays,
  ) => {
    // Warehouse-level forecast partitioning depends on product↔warehouse stock linkage.
    // Return valid forecasts for now, filtered by horizon.
    return productForecastRepository.findValidForecasts(tenantId, horizonDays)
  },

  listRiskCandidates: (tenantId: string, horizonDays: ForecastHorizonDays) =>
    productForecastRepository.findValidForecasts(tenantId, horizonDays),

  createManualForecastJob: (
    tenantId: string,
    horizonDays: ForecastHorizonDays,
    userId: string,
    productIds?: string[],
    warehouseId?: string,
  ) => forecastJobRepository.createManualJob(tenantId, horizonDays, userId, productIds, warehouseId),

  listJobs: (tenantId: string, limit: number) => forecastJobRepository.getHistory(tenantId, limit),

  getJobById: (tenantId: string, jobId: string) => forecastJobRepository.findById(tenantId, jobId),
}
