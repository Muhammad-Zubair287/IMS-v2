import type { PaginationParams } from '@/types'

export type IoTDeviceStatus = 'online' | 'offline' | 'error' | 'maintenance'

export interface IoTDevice {
  id: string
  name: string
  deviceType: string
  warehouseId: string
  zone?: string
  status: IoTDeviceStatus
  lastSeenAt?: string
  createdAt: string
  updatedAt: string
}

export interface IoTReading {
  id: string
  deviceId: string
  readingType: string
  value: number
  unit?: string
  recordedAt: string
}

export interface IoTAlert {
  id: string
  deviceId: string
  severity: 'info' | 'warning' | 'critical'
  message: string
  status: 'active' | 'resolved'
  triggeredAt: string
  resolvedAt?: string
}

export interface IoTListParams extends PaginationParams {
  search?: string
  status?: IoTDeviceStatus
  warehouseId?: string
}

export interface CreateIoTDeviceRequest {
  name: string
  deviceType: string
  warehouseId: string
  zone?: string
  status: Extract<IoTDeviceStatus, 'online' | 'offline' | 'maintenance'>
}

export interface UpdateIoTDeviceRequest {
  name?: string
  deviceType?: string
  warehouseId?: string
  zone?: string
  status?: Extract<IoTDeviceStatus, 'online' | 'offline' | 'maintenance'>
}