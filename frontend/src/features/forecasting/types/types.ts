import type { PaginationParams } from '@/types'

export interface ForecastPoint {
  date: string
  predictedDemand: number
  lowerBound?: number
  upperBound?: number
}

export interface ProductForecast {
  productId: string
  productName: string
  confidence: number
  lowConfidence: boolean
  horizonDays: 30 | 60 | 90
  points: ForecastPoint[]
  updatedAt: string
}

export interface ForecastJob {
  id: string
  status: 'queued' | 'in_progress' | 'completed' | 'failed'
  trigger: 'scheduled' | 'manual' | 'on_demand'
  startedAt?: string
  completedAt?: string
  errorMessage?: string
}

export interface ForecastListParams extends PaginationParams {
  warehouseId?: string
  categoryId?: string
}

export interface RecomputeForecastRequest {
  productId: string
  horizonDays?: 30 | 60 | 90
}