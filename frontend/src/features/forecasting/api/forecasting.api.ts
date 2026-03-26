import apiClient from '@/lib/axios'
import { FORECAST_ENDPOINTS } from '@/constants/endpoints'
import type { ApiSuccess } from '@/types'
import type {
  ForecastJob,
  ForecastListParams,
  ProductForecast,
  RecomputeForecastRequest,
} from '../types/types'

export async function fetchForecasts(params: ForecastListParams = {}): Promise<ProductForecast[]> {
  const res = await apiClient.get<ApiSuccess<ProductForecast[]>>(FORECAST_ENDPOINTS.LIST, { params })
  return res.data.data
}

export async function fetchForecast(productId: string): Promise<ProductForecast> {
  const res = await apiClient.get<ApiSuccess<ProductForecast>>(FORECAST_ENDPOINTS.DETAIL(productId))
  return res.data.data
}

export async function recomputeForecast(body: RecomputeForecastRequest): Promise<ForecastJob> {
  const res = await apiClient.post<ApiSuccess<ForecastJob>>(FORECAST_ENDPOINTS.RECOMPUTE, body)
  return res.data.data
}

export async function fetchForecastJobs(): Promise<ForecastJob[]> {
  const res = await apiClient.get<ApiSuccess<ForecastJob[]>>(FORECAST_ENDPOINTS.JOBS)
  return res.data.data
}

export async function fetchForecastJobDetail(jobId: string): Promise<ForecastJob> {
  const res = await apiClient.get<ApiSuccess<ForecastJob>>(FORECAST_ENDPOINTS.JOB_DETAIL(jobId))
  return res.data.data
}