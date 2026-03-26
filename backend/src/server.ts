import 'dotenv/config'
import http from 'http'
import app from './app'
import { connectDatabase } from './config/database'
import { connectRedis } from './config/redis'
import { initSocket } from './socket/socketServer'
import { initQueues } from './queues'
import { initAuditRetentionScheduler } from './modules/audit/auditRetention.scheduler'
import { initNightlyForecastScheduler } from './modules/ai-forecasting/nightly-job'

// Register all Mongoose models before any DB operations
import './models'

const PORT = parseInt(process.env.PORT ?? '5000', 10)

async function bootstrap() {
  await connectDatabase()
  await connectRedis()

  const httpServer = http.createServer(app)
  initSocket(httpServer)
  initQueues()
  initAuditRetentionScheduler()
  initNightlyForecastScheduler()

  httpServer.listen(PORT, () => {
    console.log(`[IMS V2] Server running on port ${PORT} (${process.env.NODE_ENV})`)
  })
}

bootstrap().catch((err) => {
  console.error('[IMS V2] Fatal startup error:', err)
  process.exit(1)
})
