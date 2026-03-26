export const ANALYTICS_CACHE = {
  KPI_TTL_SECONDS: 60,
  STOCK_MOVEMENT_TTL_SECONDS: 300,
  HOURLY_MOVEMENT_TTL_SECONDS: 120,
  STOCK_VALUE_TREND_TTL_SECONDS: 600,
} as const

export const ANALYTICS_RANGE_LIMITS = {
  day: 90,
  week: 366,
  month: 1096,
} as const

export const ANALYTICS_ERROR_CODES = {
  RANGE_TOO_LARGE: 'RANGE_TOO_LARGE',
  INVALID_GRANULARITY: 'INVALID_GRANULARITY',
  FORECAST_UNAVAILABLE: 'FORECAST_UNAVAILABLE',
} as const

export type AnalyticsGranularity = keyof typeof ANALYTICS_RANGE_LIMITS

export const ANALYTICS_GRANULARITY_FORMAT: Record<AnalyticsGranularity, string> = {
  day: '%Y-%m-%d',
  week: '%Y-W%V',
  month: '%Y-%m',
}

export function buildKpiCacheKey(tenantId: string, warehouseScopeKey: string): string {
  return `kpi:${tenantId}:${warehouseScopeKey}`
}
