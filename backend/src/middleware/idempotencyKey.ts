import type { NextFunction, Request, Response } from 'express'
import { sendError } from '@/utils/apiResponse'

const IDEMPOTENCY_HEADER = 'x-idempotency-key'

function isExemptPath(path: string, exemptions: string[]): boolean {
  return exemptions.some((exempt) => path === exempt || path.startsWith(`${exempt}/`))
}

/**
 * Enforces X-Idempotency-Key for POST routes.
 * Use route-level exemptions for external callbacks that cannot provide custom headers.
 */
export function requireIdempotencyKey(exemptions: string[] = []) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (req.method !== 'POST') {
      next()
      return
    }

    if (isExemptPath(req.path, exemptions)) {
      next()
      return
    }

    const key = req.header(IDEMPOTENCY_HEADER)
    if (!key || key.trim().length === 0) {
      sendError(
        res,
        400,
        'VALIDATION_ERROR',
        'Missing required X-Idempotency-Key header for POST request',
      )
      return
    }

    next()
  }
}
