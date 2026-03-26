export type ForecastHorizonDays = 30 | 60 | 90

export interface ForecastRequestContext {
  tenantId: string
  userId: string
}

export interface ForecastFilters {
  horizonDays?: ForecastHorizonDays
  status?: 'valid' | 'stale' | 'error' | 'insufficient_data'
  productId?: string
  warehouseId?: string
  limit?: number
}

export interface RecomputeForecastInput {
  horizonDays: ForecastHorizonDays
  productIds?: string[]
  warehouseId?: string
  forceRegenerate?: boolean
}

export interface ForecastSettings {
  autoRecomputeEnabled: boolean
  recomputeHourUtc: number
  defaultHorizonDays: ForecastHorizonDays
  lowConfidenceThreshold: number
}

export interface ForecastRiskItem {
  productId: string
  sku: string
  riskLevel: 'low' | 'medium' | 'high'
  confidence: number
  suggestedReorderDate?: string
  suggestedReorderQty?: number
}
