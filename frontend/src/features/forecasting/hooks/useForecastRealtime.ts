import { useEffect } from 'react'
import { useAuthStore } from '@/store/authStore'
import { closeForecastSocket, getForecastSocket } from '@/lib/socket'

interface ForecastJobStatusEvent {
  jobId: string
  status: 'in_progress' | 'completed' | 'failed'
  progress: number // 0-100
  productCount?: number
  productsProcessed?: number
  productsWithWarnings?: number
  error?: string
  completedAt?: string
}

interface ForecastRealtimeHandlers {
  enabled?: boolean
  onJobStatusUpdate?: (event: ForecastJobStatusEvent) => void
}

/**
 * Hook to subscribe to real-time forecast job events via Socket.io /forecast namespace
 * Automatically joins tenant/user rooms and listens for forecast job status updates
 */
export function useForecastRealtime({ enabled = true, onJobStatusUpdate }: ForecastRealtimeHandlers) {
  const accessToken = useAuthStore((state) => state.accessToken)
  const user = useAuthStore((state) => state.user)
  const tenantId = user?.tenantId

  useEffect(() => {
    if (!enabled || !accessToken || !tenantId || !user?.id) return

    const socket = getForecastSocket(accessToken, tenantId)

    // Join tenant-scoped room (if not already joined)
    socket.emit('join:forecast', {
      tenantId,
      userId: user.id,
    })

    // Event listener
    const handleJobStatusUpdate = (event: ForecastJobStatusEvent) => onJobStatusUpdate?.(event)

    socket.on('forecast:job_status', handleJobStatusUpdate)

    return () => {
      socket.off('forecast:job_status', handleJobStatusUpdate)
      closeForecastSocket()
    }
  }, [enabled, accessToken, tenantId, user?.id, onJobStatusUpdate])
}
