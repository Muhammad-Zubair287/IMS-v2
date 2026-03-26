import { useEffect } from 'react'
import { useAuthStore } from '@/store/authStore'
import { closeIoTSocket, getIoTSocket } from '@/lib/socket'

interface IoTRealtimeEvent {
  deviceId: string
  severity?: 'critical' | 'warning' | 'info'
  value?: number
  unit?: string
  zone?: string
  warehouseId?: string
}

interface IoTRealtimeHandlers {
  enabled?: boolean
  onReading?: (event: IoTRealtimeEvent) => void
  onAlert?: (event: IoTRealtimeEvent) => void
  onStatusChange?: (event: { deviceId: string; status: string; timestamp: string }) => void
  onRfidScan?: (event: { deviceId: string; epc: string; productId: string; warehouseId: string }) => void
}

/**
 * Hook to subscribe to real-time IoT events via Socket.io /iot namespace
 * Automatically joins tenant/user rooms and listens for device events
 */
export function useIoTRealtime({
  enabled = true,
  onReading,
  onAlert,
  onStatusChange,
  onRfidScan,
}: IoTRealtimeHandlers) {
  const accessToken = useAuthStore((state) => state.accessToken)
  const user = useAuthStore((state) => state.user)
  const tenantId = user?.tenantId

  useEffect(() => {
    if (!enabled || !accessToken || !tenantId || !user?.id) return

    const socket = getIoTSocket(accessToken, tenantId)

    // Join tenant-scoped room (if not already joined)
    socket.emit('join:iot', {
      tenantId,
      userId: user.id,
      warehouseId: undefined, // Can be provided to filter by warehouse
    })

    // Event listeners
    const handleReading = (event: IoTRealtimeEvent) => onReading?.(event)
    const handleAlert = (event: IoTRealtimeEvent) => onAlert?.(event)
    const handleStatusChange = (event: { deviceId: string; status: string; timestamp: string }) =>
      onStatusChange?.(event)
    const handleRfidScan = (event: { deviceId: string; epc: string; productId: string; warehouseId: string }) =>
      onRfidScan?.(event)

    socket.on('iot:reading', handleReading)
    socket.on('iot:alert', handleAlert)
    socket.on('iot:status_change', handleStatusChange)
    socket.on('iot:rfid_scan', handleRfidScan)

    return () => {
      socket.off('iot:reading', handleReading)
      socket.off('iot:alert', handleAlert)
      socket.off('iot:status_change', handleStatusChange)
      socket.off('iot:rfid_scan', handleRfidScan)
      closeIoTSocket()
    }
  }, [enabled, accessToken, tenantId, user?.id, onReading, onAlert, onStatusChange, onRfidScan])
}
