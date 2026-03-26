import { useEffect } from 'react'
import { useAuthStore } from '@/store/authStore'
import { closeDashboardSocket, getDashboardSocket } from '@/lib/socket'

interface DashboardRealtimeHandlers {
  enabled?: boolean
  onKpiUpdate: () => void
  onAlertsUpdate: () => void
  onActivityUpdate: () => void
}

export function useDashboardRealtime({
  enabled = true,
  onKpiUpdate,
  onAlertsUpdate,
  onActivityUpdate,
}: DashboardRealtimeHandlers) {
  const accessToken = useAuthStore((state) => state.accessToken)
  const tenantId = useAuthStore((state) => state.user?.tenantId)

  useEffect(() => {
    if (!enabled || !accessToken || !tenantId) return

    const socket = getDashboardSocket(accessToken, tenantId)

    const handleKpiUpdate = () => onKpiUpdate()
    const handleAlertNew = () => onAlertsUpdate()
    const handleAlertResolved = () => onAlertsUpdate()
    const handleApprovalNew = () => onActivityUpdate()
    const handleApprovalDone = () => onActivityUpdate()
    const handlePoOverdue = () => {
      onKpiUpdate()
      onAlertsUpdate()
    }
    const handleIotAlert = () => onAlertsUpdate()

    socket.on('kpi:update', handleKpiUpdate)
    socket.on('alert:new', handleAlertNew)
    socket.on('alert:resolved', handleAlertResolved)
    socket.on('approval:new', handleApprovalNew)
    socket.on('approval:done', handleApprovalDone)
    socket.on('po:overdue', handlePoOverdue)
    socket.on('iot:alert', handleIotAlert)

    return () => {
      socket.off('kpi:update', handleKpiUpdate)
      socket.off('alert:new', handleAlertNew)
      socket.off('alert:resolved', handleAlertResolved)
      socket.off('approval:new', handleApprovalNew)
      socket.off('approval:done', handleApprovalDone)
      socket.off('po:overdue', handlePoOverdue)
      socket.off('iot:alert', handleIotAlert)
      closeDashboardSocket()
    }
  }, [enabled, accessToken, tenantId, onKpiUpdate, onAlertsUpdate, onActivityUpdate])
}
