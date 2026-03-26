import { ForecastRiskItem } from './ai.types'

export function confidenceFromMape(mape: number): number {
  const bounded = Math.max(0, Math.min(100, 100 - mape))
  return Math.round(bounded)
}

export function classifyRisk(confidence: number): 'low' | 'medium' | 'high' {
  if (confidence >= 90) return 'low'
  if (confidence >= 30) return 'medium'
  return 'high'
}

export function suggestReorderQuantity(avgDailyDemand: number, leadTimeDays: number, safetyStock: number): number {
  const qty = Math.max(0, Math.ceil(avgDailyDemand * leadTimeDays + safetyStock))
  return qty
}

export function calculateSafetyStock(
  avgDailyDemand: number,
  leadTimeDays: number,
  serviceLevelZ: number,
  demandStdDev: number,
): number {
  const leadTimeDemandStdDev = Math.sqrt(Math.max(0, leadTimeDays)) * Math.max(0, demandStdDev)
  return Math.max(0, Math.ceil(serviceLevelZ * leadTimeDemandStdDev + avgDailyDemand * 0.1))
}

export function calculateReorderDate(currentStock: number, avgDailyDemand: number): string | undefined {
  if (avgDailyDemand <= 0) {
    return undefined
  }

  const daysToStockout = Math.max(0, Math.floor(currentStock / avgDailyDemand))
  return new Date(Date.now() + daysToStockout * 24 * 60 * 60 * 1000).toISOString()
}

export function classifyTrend(series: number[]): 'up' | 'down' | 'flat' {
  if (series.length < 2) {
    return 'flat'
  }

  const first = series[0]
  const last = series[series.length - 1]
  const delta = last - first
  const threshold = Math.max(1, Math.abs(first) * 0.05)

  if (delta > threshold) return 'up'
  if (delta < -threshold) return 'down'
  return 'flat'
}

export function detectSeasonality(series: number[]): { isSeasonal: boolean; periodDays?: number } {
  if (series.length < 28) {
    return { isSeasonal: false }
  }

  const weeklyBuckets = new Array<number>(7).fill(0)
  const weeklyCounts = new Array<number>(7).fill(0)

  series.forEach((value, idx) => {
    const day = idx % 7
    weeklyBuckets[day] += value
    weeklyCounts[day] += 1
  })

  const means = weeklyBuckets.map((sum, i) => sum / Math.max(1, weeklyCounts[i]))
  const max = Math.max(...means)
  const min = Math.min(...means)

  if (max - min > Math.max(1, min * 0.2)) {
    return { isSeasonal: true, periodDays: 7 }
  }

  return { isSeasonal: false }
}

export function classifyConfidenceBucket(confidence: number): 'low' | 'medium' | 'high' {
  if (confidence < 30) return 'low'
  if (confidence < 90) return 'medium'
  return 'high'
}

export function buildRiskItem(input: {
  productId: string
  sku: string
  mape: number
  avgDailyDemand: number
  leadTimeDays: number
  safetyStock: number
  currentStock?: number
}): ForecastRiskItem {
  const confidence = confidenceFromMape(input.mape)
  const riskLevel = classifyRisk(confidence)
  const reorderQty = suggestReorderQuantity(input.avgDailyDemand, input.leadTimeDays, input.safetyStock)

  return {
    productId: input.productId,
    sku: input.sku,
    confidence,
    riskLevel,
    suggestedReorderQty: reorderQty,
    suggestedReorderDate:
      input.currentStock === undefined
        ? new Date(Date.now() + input.leadTimeDays * 24 * 60 * 60 * 1000).toISOString()
        : calculateReorderDate(input.currentStock, input.avgDailyDemand),
  }
}
