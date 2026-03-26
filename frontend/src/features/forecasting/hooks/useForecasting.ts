import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  fetchForecast,
  fetchForecastJobDetail,
  fetchForecastJobs,
  fetchForecasts,
  recomputeForecast,
} from '../api/forecasting.api'
import type { ForecastListParams, RecomputeForecastRequest } from '../types/types'

export const FORECAST_QUERY_KEY = 'forecasting'

export function useForecasts(params: ForecastListParams = {}, enabled = true) {
  return useQuery({
    queryKey: [FORECAST_QUERY_KEY, 'list', params],
    queryFn: () => fetchForecasts(params),
    enabled,
    staleTime: 5 * 60 * 1000,
  })
}

export function useForecast(productId: string, enabled = true) {
  return useQuery({
    queryKey: [FORECAST_QUERY_KEY, 'detail', productId],
    queryFn: () => fetchForecast(productId),
    enabled: enabled && !!productId,
    staleTime: 5 * 60 * 1000,
  })
}

export function useRecomputeForecast() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: RecomputeForecastRequest) => recomputeForecast(body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: [FORECAST_QUERY_KEY] })
    },
  })
}

export function useForecastJobs(enabled = true) {
  return useQuery({
    queryKey: [FORECAST_QUERY_KEY, 'jobs'],
    queryFn: () => fetchForecastJobs(),
    enabled,
    staleTime: 30 * 1000,
  })
}

export function useForecastJobDetail(jobId: string, enabled = true) {
  return useQuery({
    queryKey: [FORECAST_QUERY_KEY, 'job', jobId],
    queryFn: () => fetchForecastJobDetail(jobId),
    enabled: enabled && !!jobId,
    staleTime: 10 * 1000,
  })
}