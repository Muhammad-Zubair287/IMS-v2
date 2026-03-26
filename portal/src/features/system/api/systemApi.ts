import api from '@/lib/axios'
import { PLATFORM_ENDPOINTS } from '@/constants/endpoints'
import type { ApiSuccess } from '@/types'
import type { QueueSummaryItem, SystemErrorItem, SystemHealth, SystemLogItem } from '../types'

export const systemApi = {
  getHealth: async () => {
    const { data } = await api.get<ApiSuccess<{ health: SystemHealth }>>(PLATFORM_ENDPOINTS.SYSTEM_HEALTH)
    return data.data.health
  },

  getQueues: async () => {
    const { data } = await api.get<ApiSuccess<{ queues: QueueSummaryItem[] }>>(PLATFORM_ENDPOINTS.SYSTEM_QUEUES)
    return data.data.queues
  },

  listErrors: async () => {
    const { data } = await api.get<ApiSuccess<{ errors: SystemErrorItem[] }>>(PLATFORM_ENDPOINTS.SYSTEM_ERRORS)
    return data.data.errors
  },

  listLogs: async () => {
    const { data } = await api.get<ApiSuccess<{ logs: SystemLogItem[] }>>(PLATFORM_ENDPOINTS.SYSTEM_LOGS)
    return data.data.logs
  },

  getMetrics: async () => {
    const { data } = await api.get<ApiSuccess<{ [key: string]: unknown }>>(PLATFORM_ENDPOINTS.SYSTEM_METRICS)
    return data.data
  },
}
