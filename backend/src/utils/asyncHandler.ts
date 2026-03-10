import type { Request, Response, NextFunction } from 'express'

/**
 * Wraps async route handlers to forward errors to Express error middleware.
 * Eliminates repetitive try/catch boilerplate in controllers.
 */
export const asyncHandler =
  (fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown>) =>
  (req: Request, res: Response, next: NextFunction): void => {
    Promise.resolve(fn(req, res, next)).catch(next)
  }
