import express from 'express'
import helmet from 'helmet'
import cors from 'cors'
import compression from 'compression'
import cookieParser from 'cookie-parser'
import { authLimiter, apiLimiter } from '@/middleware/rateLimiter'
import { auditLog } from '@/middleware/auditLog'
import { errorHandler } from '@/middleware/errorHandler'
import { requireIdempotencyKey } from '@/middleware/idempotencyKey'
import { attachApiKeyContext } from '@/middleware/api-key-auth'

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
import stockTakeRouter from './modules/stockTakes/stockTake.routes'
import purchaseOrderRouter from './modules/purchaseOrders/purchaseOrder.routes'
import goodsReceiptNoteRouter from './modules/goodsReceiptNotes/goodsReceiptNote.routes'
import { integrationRouter } from './modules/integrations/integrations.routes'
import { dashboardRouter } from './modules/dashboard/dashboard.routes'
import { platformRouter } from './modules/platform/platform.routes'
import { settingsRouter } from './modules/settings/settings.routes'
import { customFieldRouter } from './modules/customFields/customField.routes'
import { whiteLabelRouter } from './modules/settings/whiteLabel/whiteLabel.routes'
import { whiteLabelPublicRouter } from './modules/settings/whiteLabel/whiteLabel.public.routes'
import { mobileRouter } from './modules/mobile/mobile.routes'
import iotRouter from './modules/iot/iot.routes'
import { aiForecastingRouter } from './modules/ai-forecasting/ai.routes'

const allowedOrigins = (process.env.CORS_ALLOWED_ORIGINS ?? '').split(',')
const API_PREFIX = '/api/v2'
const PLATFORM_BILLING_WEBHOOK_PATH = `${API_PREFIX}/platform/billing/webhook`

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
app.use((req, res, next) => {
  if (req.path === PLATFORM_BILLING_WEBHOOK_PATH) {
    next()
    return
  }
  express.json({ limit: '10mb' })(req, res, next)
})
app.use(express.urlencoded({ extended: true, limit: '10mb' }))
app.use(cookieParser())

// Health check
app.get('/health', (_req, res) => {
  res.json({ status: 'ok', version: '2.0.0', timestamp: new Date().toISOString() })
})

// Rate limiting — general limiter on all /api/v2 routes
app.use(API_PREFIX, apiLimiter)

// Enforce X-Idempotency-Key on POST routes (except public auth, external Stripe callback).
app.use(API_PREFIX, requireIdempotencyKey(['/auth', '/platform/billing/webhook', '/integrations/webhooks']))

// Optional API-key auth context (applies before JWT route middleware).
app.use(API_PREFIX, attachApiKeyContext())

// Audit log — captures every mutation under /api/v2
app.use(API_PREFIX, auditLog())

// Auth routes — stricter rate limit on top of general
app.use(`${API_PREFIX}/auth`, authLimiter, authRouter)
app.use(`${API_PREFIX}/dashboard`, dashboardRouter)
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
app.use(`${API_PREFIX}/stock-takes`, stockTakeRouter)
app.use(`${API_PREFIX}/purchase-orders`, purchaseOrderRouter)
app.use(`${API_PREFIX}/goods-receipt-notes`, goodsReceiptNoteRouter)
app.use(`${API_PREFIX}/integrations`, integrationRouter)
app.use(`${API_PREFIX}/settings/custom-fields`, customFieldRouter)
app.use(`${API_PREFIX}/settings/white-label`, whiteLabelRouter)
app.use(`${API_PREFIX}/app`, whiteLabelPublicRouter)
app.use(`${API_PREFIX}/settings`, settingsRouter)
app.use(`${API_PREFIX}/mobile`, mobileRouter)
app.use(`${API_PREFIX}/iot`, iotRouter)
app.use(`${API_PREFIX}/ai-forecasting`, aiForecastingRouter)

// Platform portal admin routes — separate auth via adminAuthenticate
app.use(`${API_PREFIX}/platform`, platformRouter)

// Global error handler — MUST be last
app.use(errorHandler)

export default app
