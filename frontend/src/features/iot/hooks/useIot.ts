import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  createIoTDevice,
  fetchIoTAlerts,
  fetchIoTDeviceDetail,
  fetchIoTDevices,
  fetchIoTReadings,
  updateIoTDevice,
} from '../api/iot.api'
import type { CreateIoTDeviceRequest, IoTListParams, UpdateIoTDeviceRequest } from '../types/types'

export const IOT_QUERY_KEY = 'iot'

export function useIotDevices(params: IoTListParams = {}, enabled = true) {
  return useQuery({
    queryKey: [IOT_QUERY_KEY, 'devices', params],
    queryFn: () => fetchIoTDevices(params),
    enabled,
    staleTime: 30 * 1000,
    refetchInterval: enabled ? 30 * 1000 : false,
  })
}

export function useIotDeviceDetail(id: string, enabled = true) {
  return useQuery({
    queryKey: [IOT_QUERY_KEY, 'device', id],
    queryFn: () => fetchIoTDeviceDetail(id),
    enabled: enabled && !!id,
    staleTime: 30 * 1000,
  })
}

export function useIotReadings(deviceId: string, enabled = true) {
  return useQuery({
    queryKey: [IOT_QUERY_KEY, 'readings', deviceId],
    queryFn: () => fetchIoTReadings(deviceId),
    enabled: enabled && !!deviceId,
    staleTime: 15 * 1000,
    refetchInterval: enabled && !!deviceId ? 15 * 1000 : false,
  })
}

export function useIotAlerts(enabled = true) {
  return useQuery({
    queryKey: [IOT_QUERY_KEY, 'alerts'],
    queryFn: () => fetchIoTAlerts(),
    enabled,
    staleTime: 15 * 1000,
    refetchInterval: enabled ? 15 * 1000 : false,
  })
}

export function useCreateIotDevice() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (body: CreateIoTDeviceRequest) => createIoTDevice(body),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [IOT_QUERY_KEY, 'devices'] })
    },
  })
}

export function useUpdateIotDevice() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: UpdateIoTDeviceRequest }) => updateIoTDevice(id, body),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: [IOT_QUERY_KEY, 'devices'] })
      queryClient.invalidateQueries({ queryKey: [IOT_QUERY_KEY, 'device', variables.id] })
      queryClient.invalidateQueries({ queryKey: [IOT_QUERY_KEY, 'readings', variables.id] })
    },
  })
}