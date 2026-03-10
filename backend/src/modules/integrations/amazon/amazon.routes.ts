import { Router } from 'express'

const router = Router()

// Amazon SP-API integration routes
// POST /amazon/connect, POST /amazon/sync, DELETE /amazon
// POST /shopify/connect
// POST /erp/connect, GET /erp/connectors
// GET / — list all integrations

export { router as integrationRouter }
