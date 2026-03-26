export interface SystemHealth {
  [service: string]: {
    status: 'healthy' | 'degraded' | 'down' | string
    responseTimeMs?: number
  }
}

export interface QueueSummaryItem {
  name: string
  waiting?: number
  active?: number
  failed?: number
  completed?: number
}

export interface SystemErrorItem {
  id: string
  message: string
  status: string
  createdAt?: string
}

export interface SystemLogItem {
  id: string
  action: string
  actor: string
  createdAt?: string
}
