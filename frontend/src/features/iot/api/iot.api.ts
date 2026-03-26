import apiClient from '@/lib/axios'
import { IOT_ENDPOINTS } from '@/constants/endpoints'
import type { ApiSuccess } from '@/types'
import type {
  CreateIoTDeviceRequest,
  IoTAlert,
  IoTDevice,
  IoTListParams,
  IoTReading,
  UpdateIoTDeviceRequest,
} from '../types/types'

export async function fetchIoTDevices(params: IoTListParams = {}): Promise<IoTDevice[]> {
  const res = await apiClient.get<ApiSuccess<IoTDevice[]>>(IOT_ENDPOINTS.DEVICES, { params })
  return res.data.data
}

export async function fetchIoTDeviceDetail(id: string): Promise<IoTDevice> {
  const res = await apiClient.get<ApiSuccess<IoTDevice>>(IOT_ENDPOINTS.DEVICE_DETAIL(id))
  return res.data.data
}

export async function fetchIoTReadings(deviceId: string): Promise<IoTReading[]> {
  const res = await apiClient.get<ApiSuccess<IoTReading[]>>(IOT_ENDPOINTS.DEVICE_READINGS(deviceId))
  return res.data.data
}

export async function fetchIoTAlerts(): Promise<IoTAlert[]> {
  const res = await apiClient.get<ApiSuccess<IoTAlert[]>>(IOT_ENDPOINTS.ALERTS)
  return res.data.data
}

export async function createIoTDevice(body: CreateIoTDeviceRequest): Promise<IoTDevice> {
  const res = await apiClient.post<ApiSuccess<IoTDevice>>(IOT_ENDPOINTS.DEVICES, body)
  return res.data.data
}

export async function updateIoTDevice(id: string, body: UpdateIoTDeviceRequest): Promise<IoTDevice> {
  const res = await apiClient.put<ApiSuccess<IoTDevice>>(IOT_ENDPOINTS.DEVICE_DETAIL(id), body)
  return res.data.data
}