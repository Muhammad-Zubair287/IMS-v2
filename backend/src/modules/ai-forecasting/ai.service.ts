import { AppError, NotFoundError } from '@/utils/errors'
import { forecastQueue } from '@/queues'
import { getRedisClient } from '@/config/redis'

import { aiForecastingRepository } from './ai.repository'
import { buildRiskItem, classifyRisk } from './forecast-engine'
import {
  createAutoReorderDraftPo,
  dispatchAutoReorderNotification,
  hasOpenPurchaseOrder,
  markAutoReorderRun,
  shouldRunAutoReorder,
} from './auto-reorder'
import type {
  ForecastHorizonDays,
  ForecastSettings,
  RecomputeForecastInput,
} from './ai.types'

const DEFAULT_SETTINGS: ForecastSettings = {
  autoRecomputeEnabled: true,
  recomputeHourUtc: 1,
  defaultHorizonDays: 30,
  lowConfidenceThreshold: 30,
}

function getSettingsKey(tenantId: string): string {
  return `forecast:settings:${tenantId}`
}

function toHorizon(input?: number): ForecastHorizonDays {
  if (input === 60 || input === 90) return input
  return 30
}

function toConfidence(mape?: number): number {
  if (typeof mape !== 'number' || Number.isNaN(mape)) return 0
  return Math.max(0, Math.min(100, Math.round(100 - mape)))
}

export class AiForecastingService {
  async getProductForecast(tenantId: string, productId: string, horizonDays?: number) {
    const forecast = await aiForecastingRepository.getForecastByProduct(
      tenantId,
      productId,
      toHorizon(horizonDays),
    )

    if (!forecast) {
      throw new NotFoundError('Forecast not found')
    }

    const settings = await this.getSettings(tenantId)
    const confidence = toConfidence(forecast.mape)

    return {
      ...forecast,
      available: forecast.status !== 'insufficient_data',
      confidence,
      lowConfidence: confidence < settings.lowConfidenceThreshold,
    }
  }

  async getWarehouseForecasts(tenantId: string, warehouseId: string, horizonDays?: number) {
    const forecasts = await aiForecastingRepository.getForecastsByWarehouse(
      tenantId,
      warehouseId,
      toHorizon(horizonDays),
    )

    const settings = await this.getSettings(tenantId)

    return forecasts.map((forecast) => {
      const confidence = toConfidence(forecast.mape)
      return {
        ...forecast,
        available: forecast.status !== 'insufficient_data',
        confidence,
        lowConfidence: confidence < settings.lowConfidenceThreshold,
      }
    })
  }

  async getStockoutRisk(tenantId: string, horizonDays?: number) {
    const candidates = await aiForecastingRepository.listRiskCandidates(tenantId, toHorizon(horizonDays))

    return candidates.map((candidate) =>
      buildRiskItem({
        productId: String(candidate.productId),
        sku: String(candidate.productId),
        mape: candidate.mape,
        avgDailyDemand:
          candidate.forecast.length > 0
            ? candidate.forecast.reduce((sum, point) => sum + point.point, 0) /
              Math.max(1, candidate.forecast.length)
            : 0,
        leadTimeDays: 7,
        safetyStock: 5,
      }),
    )
  }

  async getReorderCalendar(tenantId: string, horizonDays?: number) {
    const riskItems = await this.getStockoutRisk(tenantId, horizonDays)
    return riskItems
      .filter((item) => item.suggestedReorderDate)
      .sort((a, b) =>
        new Date(a.suggestedReorderDate ?? 0).getTime() - new Date(b.suggestedReorderDate ?? 0).getTime(),
      )
  }

  async getInsightsSummary(tenantId: string, horizonDays?: number) {
    const riskItems = await this.getStockoutRisk(tenantId, horizonDays)
    const low = riskItems.filter((r) => r.riskLevel === 'low').length
    const medium = riskItems.filter((r) => r.riskLevel === 'medium').length
    const high = riskItems.filter((r) => r.riskLevel === 'high').length

    return {
      totalProducts: riskItems.length,
      lowRisk: low,
      mediumRisk: medium,
      highRisk: high,
      generatedAt: new Date().toISOString(),
    }
  }

  async getSeasonalHeatmap(tenantId: string, horizonDays?: number) {
    const forecasts = await aiForecastingRepository.listRiskCandidates(tenantId, toHorizon(horizonDays))

    return forecasts.map((forecast) => ({
      productId: String(forecast.productId),
      month: new Date().getUTCMonth() + 1,
      averageDemand:
        forecast.forecast.reduce((sum, point) => sum + point.point, 0) /
        Math.max(1, forecast.forecast.length),
      riskLevel: classifyRisk(Math.max(0, 100 - forecast.mape)),
    }))
  }

  async recomputeForecasts(tenantId: string, userId: string, input: RecomputeForecastInput) {
    const job = await aiForecastingRepository.createManualForecastJob(
      tenantId,
      input.horizonDays,
      userId,
      input.productIds,
      input.warehouseId,
    )

    await forecastQueue.add(
      'forecast:generate',
      {
        tenantId,
        forecastJobId: String(job._id),
        horizonDays: input.horizonDays,
        triggeredBy: userId,
        productIds: input.productIds,
        forceRegenerate: input.forceRegenerate ?? true,
      },
      {
        removeOnComplete: true,
        attempts: 2,
        backoff: { type: 'exponential', delay: 2000 },
      },
    )

    return {
      jobId: String(job._id),
      status: 'pending',
    }
  }

  async recomputeAllForecasts(tenantId: string, userId: string, horizonDays: ForecastHorizonDays) {
    return this.recomputeForecasts(tenantId, userId, {
      horizonDays,
      forceRegenerate: true,
    })
  }

  async listJobs(tenantId: string, limit: number) {
    return aiForecastingRepository.listJobs(tenantId, limit)
  }

  async getJobById(tenantId: string, jobId: string) {
    const job = await aiForecastingRepository.getJobById(tenantId, jobId)
    if (!job) {
      throw new NotFoundError('Forecast job not found')
    }

    return job
  }

  async getSettings(tenantId: string): Promise<ForecastSettings> {
    try {
      const redis = getRedisClient()
      const raw = await redis.get(getSettingsKey(tenantId))
      if (!raw) return DEFAULT_SETTINGS
      return {
        ...DEFAULT_SETTINGS,
        ...(JSON.parse(raw) as Partial<ForecastSettings>),
      }
    } catch {
      return DEFAULT_SETTINGS
    }
  }

  async updateSettings(tenantId: string, updates: Partial<ForecastSettings>) {
    const current = await this.getSettings(tenantId)
    const next = { ...current, ...updates }

    if (next.lowConfidenceThreshold < 1 || next.lowConfidenceThreshold > 100) {
      throw new AppError(400, 'VALIDATION_ERROR', 'lowConfidenceThreshold must be between 1 and 100')
    }

    try {
      const redis = getRedisClient()
      await redis.set(getSettingsKey(tenantId), JSON.stringify(next), 'EX', 30 * 24 * 60 * 60)
    } catch {
      // Best effort cache-backed settings.
    }

    return next
  }

  async checkAutoReorder(tenantId: string, productId: string, warehouseId: string) {
    const allowed = await shouldRunAutoReorder(tenantId, productId, warehouseId)
    if (!allowed) {
      return { queued: false, reason: 'throttled' }
    }

    const openPoExists = await hasOpenPurchaseOrder(tenantId, productId, warehouseId)
    if (openPoExists) {
      return { queued: false, reason: 'open_po_exists' }
    }

    const draftPo = await createAutoReorderDraftPo(tenantId, productId, warehouseId, 1)
    await dispatchAutoReorderNotification({
      tenantId,
      productId,
      warehouseId,
      quantity: draftPo.quantity,
      purchaseOrderId: draftPo.purchaseOrderId,
    })
    await markAutoReorderRun(tenantId, productId, warehouseId)
    return { queued: true, draftPurchaseOrder: draftPo }
  }

  /**
   * Compute forecast for a product using moving average (simple) or ARIMA (if implemented)
   * Returns SIMPLE model for MVP; can upgrade to ARIMA with time-series library (e.g., tinyimpute)
   */
  async computeForecast(
    transactions: Array<{ quantity: number; date: Date }>,
    horizonDays: ForecastHorizonDays,
  ) {
    const now = new Date()
    const oneYearAgo = new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000)

    // Filter transactions to last 365 days
    const historicalData = transactions
      .filter((t) => t.date >= oneYearAgo && t.date <= now)
      .sort((a, b) => a.date.getTime() - b.date.getTime())
      .map((t) => t.quantity)

    if (historicalData.length < 14) {
      return {
        status: 'insufficient_data' as const,
        errorCode: 'INSUFFICIENT_DATA',
        errorMessage: 'Need at least 14 days of transaction history',
      }
    }

    // Calculate simple moving average (14-day window)
    const windowSize = Math.min(14, Math.floor(historicalData.length / 4))
    const dailyAverages = this.calculateMovingAverage(historicalData, windowSize)
    const overallAverage = dailyAverages.reduce((a, b) => a + b, 0) / dailyAverages.length

    // Calculate standard deviation for confidence intervals
    const variance = dailyAverages.reduce((sum, val) => sum + Math.pow(val - overallAverage, 2), 0) / dailyAverages.length
    const stdDev = Math.sqrt(variance)

    // Build forecast points
    const forecast = []
    for (let day = 0; day < horizonDays; day++) {
      const forecastDate = new Date(now.getTime() + day * 24 * 60 * 60 * 1000)
      const point = Math.max(0, Math.round(overallAverage))
      const lowerBound = Math.max(0, Math.round(overallAverage - 1.96 * stdDev))
      const upperBound = Math.max(0, Math.round(overallAverage + 1.96 * stdDev))

      forecast.push({
        day,
        date: forecastDate,
        point,
        lowerBound,
        upperBound,
      })
    }

    // Calculate MAPE (mean absolute percentage error) on hold-out set
    const testSize = Math.max(7, Math.floor(historicalData.length * 0.2))
    const trainSize = historicalData.length - testSize
    const mape = this.calculateMape(historicalData.slice(trainSize), dailyAverages[dailyAverages.length - 1])

    const forecastStartDate = new Date(now.getTime() + 24 * 60 * 60 * 1000)

    return {
      status: 'valid' as const,
      modelType: 'SIMPLE' as const,
      forecast,
      mape: Math.min(100, mape),
      rmse: stdDev,
      mae: dailyAverages.reduce((sum, val, idx) => sum + Math.abs(val - historicalData[idx]), 0) / dailyAverages.length,
      trainingDataPoints: historicalData.length,
      forecastStartDate,
      trainingStartDate: oneYearAgo,
      trainingEndDate: now,
      modelParams: {
        windowSize,
        meanDemand: Math.round(overallAverage),
        stdDeviation: Math.round(stdDev),
      },
    }
  }

  private calculateMovingAverage(data: number[], windowSize: number): number[] {
    const result: number[] = []
    for (let i = 0; i < data.length; i++) {
      const start = Math.max(0, i - windowSize + 1)
      const window = data.slice(start, i + 1)
      result.push(window.reduce((a, b) => a + b, 0) / window.length)
    }
    return result
  }

  private calculateMape(actual: number[], predicted: number): number {
    if (actual.length === 0) return 0
    const ape = actual.map((y) => Math.abs((y - predicted) / Math.max(1, y)))
    return (ape.reduce((a, b) => a + b, 0) / ape.length) * 100
  }
}

export const aiForecastingService = new AiForecastingService()
