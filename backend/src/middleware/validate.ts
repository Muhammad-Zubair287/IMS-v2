import type { Request, Response, NextFunction } from 'express'
import type { AnyZodObject } from 'zod'
import { sendError } from '@/utils/apiResponse'

/**
 * Validates request body/query/params against a Zod schema.
 * Returns 400 with per-field errors on failure.
 */
export const validate =
  (schema: AnyZodObject, source: 'body' | 'query' | 'params' = 'body') =>
  (req: Request, res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req[source])
    if (!result.success) {
      const details = result.error.errors.map((e) => ({
        field: e.path.join('.'),
        message: e.message,
      }))
      sendError(res, 400, 'VALIDATION_ERROR', 'Request validation failed', { details })
      return
    }
    req[source] = result.data
    next()
  }
