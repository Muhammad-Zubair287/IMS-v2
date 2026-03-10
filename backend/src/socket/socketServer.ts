import type { Server } from 'http'
import { Server as SocketServer } from 'socket.io'

let io: SocketServer

export function initSocket(httpServer: Server): void {
  io = new SocketServer(httpServer, {
    cors: {
      origin: (process.env.CORS_ALLOWED_ORIGINS ?? '').split(','),
      credentials: true,
    },
  })

  io.on('connection', (socket) => {
    const tenantId = socket.handshake.auth.tenantId as string | undefined
    const userId = socket.handshake.auth.userId as string | undefined
    if (tenantId && userId) {
      // Each user joins their own room for targeted notifications
      void socket.join(`tenant:${tenantId}:user:${userId}`)
    }
  })

  console.log('[Socket.io] Initialized')
}

export function getSocketServer(): SocketServer {
  if (!io) throw new Error('Socket server not initialized')
  return io
}
