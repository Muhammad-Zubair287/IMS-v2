import express from 'express'
import helmet from 'helmet'
import cors from 'cors'
import compression from 'compression'
import { authLimiter, apiLimiter } from '@/middleware/rateLimiter'
import { auditLog } from '@/middleware/auditLog'
import { errorHandler } from '@/middleware/errorHandler'

// Route imports (added as modules are implemented)
import { authRouter } from './modules/auth/auth.routes'
import { productRouter } from './modules/products/product.routes'
import { warehouseRouter } from './modules/warehouses/warehouse.routes'
import { transactionRouter } from './modules/transactions/transaction.routes'
import { supplierRouter } from './modules/suppliers/supplier.routes'
import { userRouter } from './modules/users/user.routes'
import { reportRouter } from './modules/reports/report.routes'
import { analyticsRouter } from './modules/analytics/analytic.routes'
import { notificationRouter } from './modules/notifications/notification.routes'
import { auditRouter } from './modules/audit/audit.routes'
import { billingRouter } from './modules/billing/billing.routes'
import { webhookRouter } from './modules/webhooks/webhook.routes'
import { integrationRouter } from './modules/integrations/amazon/amazon.routes'

const allowedOrigins = (process.env.CORS_ALLOWED_ORIGINS ?? '').split(',')

const app = express()

// Security middleware
app.use(helmet())
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true)
      } else {
        callback(new Error('Not allowed by CORS'))
      }
    },
    credentials: true,
  }),
)

app.use(compression())
app.use(express.json({ limit: '10mb' }))
app.use(express.urlencoded({ extended: true, limit: '10mb' }))

// Health check
app.get('/health', (_req, res) => {
  res.json({ status: 'ok', version: '2.0.0', timestamp: new Date().toISOString() })
})

// API routes — versioned under /api/v2
const API_PREFIX = '/api/v2'

// Rate limiting — general limiter on all /api/v2 routes
app.use(API_PREFIX, apiLimiter)

// Audit log — captures every mutation under /api/v2
app.use(API_PREFIX, auditLog())

// Auth routes — stricter rate limit on top of general
app.use(`${API_PREFIX}/auth`, authLimiter, authRouter)
app.use(`${API_PREFIX}/products`, productRouter)
app.use(`${API_PREFIX}/warehouses`, warehouseRouter)
app.use(`${API_PREFIX}/transactions`, transactionRouter)
app.use(`${API_PREFIX}/suppliers`, supplierRouter)
app.use(`${API_PREFIX}/users`, userRouter)
app.use(`${API_PREFIX}/reports`, reportRouter)
app.use(`${API_PREFIX}/analytics`, analyticsRouter)
app.use(`${API_PREFIX}/notifications`, notificationRouter)
app.use(`${API_PREFIX}/audit-logs`, auditRouter)
app.use(`${API_PREFIX}/account`, billingRouter)
app.use(`${API_PREFIX}/webhooks`, webhookRouter)  // internal webhook delivery
app.use(`${API_PREFIX}/integrations`, integrationRouter)

// Global error handler — MUST be last
app.use(errorHandler)

export default app
