import type { Server } from 'http'
import { Server as SocketServer } from 'socket.io'

let io: SocketServer

function registerCommonRooms(socket: any): void {
  const tenantId = socket.handshake.auth.tenantId as string | undefined
  const userId = socket.handshake.auth.userId as string | undefined

  if (tenantId && userId) {
    void socket.join(`tenant:${tenantId}`)
    void socket.join(`tenant:${tenantId}:user:${userId}`)
  }
}

export function initSocket(httpServer: Server): void {
  io = new SocketServer(httpServer, {
    cors: {
      origin: (process.env.CORS_ALLOWED_ORIGINS ?? '').split(','),
      credentials: true,
    },
  })

  io.on('connection', (socket) => {
    registerCommonRooms(socket)
  })

  const iotNamespace = io.of('/iot')
  iotNamespace.on('connection', (socket) => {
    registerCommonRooms(socket)
    socket.on('join:iot', (payload: { tenantId?: string; warehouseId?: string }) => {
      if (payload?.tenantId) {
        void socket.join(`tenant:${payload.tenantId}:iot`)
      }
      if (payload?.tenantId && payload?.warehouseId) {
        void socket.join(`tenant:${payload.tenantId}:warehouse:${payload.warehouseId}:iot`)
      }
    })
  })

  const forecastNamespace = io.of('/forecast')
  forecastNamespace.on('connection', (socket) => {
    registerCommonRooms(socket)
    socket.on('join:forecast', (payload: { tenantId?: string }) => {
      if (payload?.tenantId) {
        void socket.join(`tenant:${payload.tenantId}:forecast`)
      }
    })
  })

  console.log('[Socket.io] Initialized')
}

export function emitIoTEvent(tenantId: string, eventName: string, payload: Record<string, unknown>): void {
  if (!io) return
  io.to(`tenant:${tenantId}`).emit(eventName, payload)
  io.of('/iot').to(`tenant:${tenantId}:iot`).emit(eventName, payload)
}

export function emitForecastEvent(tenantId: string, eventName: string, payload: Record<string, unknown>): void {
  if (!io) return
  io.to(`tenant:${tenantId}`).emit(eventName, payload)
  io.of('/forecast').to(`tenant:${tenantId}:forecast`).emit(eventName, payload)
}

export function getSocketServer(): SocketServer {
  if (!io) throw new Error('Socket server not initialized')
  return io
}
