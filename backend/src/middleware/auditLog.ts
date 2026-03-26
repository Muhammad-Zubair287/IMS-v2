/// <reference path="../types/express.d.ts" />
import type { Request, Response, NextFunction } from 'express'
import { auditQueue } from '@/queues'

const MUTATION_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE'])

const SENSITIVE_FIELDS = new Set([
  'password',
  'token',
  'secret',
  'accessToken',
  'refreshToken',
  'cardNumber',
  'cvv',
  'pin',
  'privateKey',
])

function sanitizeBody(body: unknown): Record<string, unknown> {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return {}
  const result: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(body as Record<string, unknown>)) {
    result[key] = SENSITIVE_FIELDS.has(key) ? '[REDACTED]' : value
  }
  return result
}

/**
 * Audit log middleware — queues an audit event for every mutation (POST/PUT/PATCH/DELETE).
 * Must be mounted after authenticate() so req.user is available.
 * Fire-and-forget via Bull queue; never blocks the response.
 */
export function auditLog() {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!MUTATION_METHODS.has(req.method)) {
      next()
      return
    }

    // Intercept res.json to capture the final status code
    const originalJson = res.json.bind(res)
    res.json = (body: unknown): Response => {
      if (req.user) {
        auditQueue
          .add({
            tenantId: req.user.tenantId,
            userId: req.user.sub,
            action: `${req.method} ${req.path}`,
            resourceType: req.path.split('/')[2] ?? 'unknown',
            ip: req.ip ?? req.socket.remoteAddress,
            userAgent: req.headers['user-agent'] ?? '',
            statusCode: res.statusCode,
            requestBody: sanitizeBody(req.body),
            timestamp: new Date().toISOString(),
          })
          .catch(() => {
            // Never let audit failure block a response
          })
      }
      return originalJson(body)
    }

    next()
  }
}
