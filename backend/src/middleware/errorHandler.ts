import type { Request, Response, NextFunction } from 'express'
import { AppError } from '@/utils/errors'
import { sendError } from '@/utils/apiResponse'

/**
 * Global Express error handler. Must be registered last in app.ts.
 */
export const errorHandler = (
  err: Error,
  _req: Request,
  res: Response,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  _next: NextFunction,
): void => {
  console.error('[ErrorHandler]', err.name, err.message)
  if (process.env.NODE_ENV === 'development') {
    console.error(err.stack)
  }

  if (err instanceof AppError) {
    sendError(res, err.statusCode, err.code, err.message, err.extra)
    return
  }

  // Mongoose duplicate key error
  if ((err as NodeJS.ErrnoException).name === 'MongoServerError' && (err as unknown as Record<string, number>).code === 11000) {
    sendError(res, 409, 'DUPLICATE_ENTITY', 'A resource with this value already exists')
    return
  }

  sendError(res, 500, 'INTERNAL_ERROR', 'An unexpected error occurred')
}
