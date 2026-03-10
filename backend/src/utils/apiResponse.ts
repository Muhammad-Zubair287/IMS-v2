import type { Response } from 'express'

export function sendSuccess<T>(
  res: Response,
  data: T,
  statusCode = 200,
  meta?: { cursor?: string; total?: number; page?: number },
): void {
  res.status(statusCode).json({ success: true, data, ...(meta ? { meta } : {}) })
}

export function sendError(
  res: Response,
  statusCode: number,
  code: string,
  message: string,
  extra?: Record<string, unknown>,
): void {
  res.status(statusCode).json({ success: false, error: { code, message, ...extra } })
}
