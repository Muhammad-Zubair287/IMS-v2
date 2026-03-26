import { io, type Socket } from 'socket.io-client'

let dashboardSocket: Socket | null = null
let iotSocket: Socket | null = null
let forecastSocket: Socket | null = null


function resolveSocketUrl(): string {
  const explicitSocketUrl = import.meta.env.VITE_SOCKET_URL || import.meta.env.VITE_WS_URL
  if (explicitSocketUrl) {
    return String(explicitSocketUrl).replace(/\/$/, '')
  }

  const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || ''
  return String(apiBaseUrl)
    .replace(/\/api\/v\d+\/?$/, '')
    .replace(/\/$/, '')
}

export function getDashboardSocket(accessToken: string, tenantId: string): Socket {
  if (dashboardSocket) {
    return dashboardSocket
  }

  const socketUrl = resolveSocketUrl()

  dashboardSocket = io(socketUrl, {
    transports: ['polling', 'websocket'],
    auth: {
      token: accessToken,
      tenantId,
    },
    withCredentials: true,
  })

  return dashboardSocket
}

export function closeDashboardSocket(): void {
  if (!dashboardSocket) return
  dashboardSocket.disconnect()
  dashboardSocket = null
}
/**
 * Get IoT namespace socket for real-time device events
 * Events: iot:reading, iot:alert, iot:status_change, iot:rfid_scan
 */
export function getIoTSocket(accessToken: string, tenantId: string): Socket {
  if (iotSocket) {
    return iotSocket
  }

  const socketUrl = resolveSocketUrl()

  iotSocket = io(`${socketUrl}/iot`, {
    transports: ['polling', 'websocket'],
    auth: {
      token: accessToken,
      tenantId,
    },
    withCredentials: true,
  })

  return iotSocket
}

export function closeIoTSocket(): void {
  if (!iotSocket) return
  iotSocket.disconnect()
  iotSocket = null
}

/**
 * Get Forecast namespace socket for real-time forecast job events
 * Events: forecast:job_status (status, progress, tenantId, jobId)
 */
export function getForecastSocket(accessToken: string, tenantId: string): Socket {
  if (forecastSocket) {
    return forecastSocket
  }

  const socketUrl = resolveSocketUrl()

  forecastSocket = io(`${socketUrl}/forecast`, {
    transports: ['polling', 'websocket'],
    auth: {
      token: accessToken,
      tenantId,
    },
    withCredentials: true,
  })

  return forecastSocket
}

export function closeForecastSocket(): void {
  if (!forecastSocket) return
  forecastSocket.disconnect()
  forecastSocket = null
}
