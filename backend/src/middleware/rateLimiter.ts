import rateLimit from 'express-rate-limit'

const rateLimitResponse = (code: string, message: string) => ({
  success: false,
  error: { code, message },
})

/**
 * Strict limiter for public auth endpoints (login, register, forgot-password).
 * 20 attempts per IP per 15 minutes.
 */
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: rateLimitResponse('RATE_LIMITED', 'Too many attempts. Please try again in 15 minutes.'),
})

/**
 * General limiter for all authenticated API routes.
 * 200 requests per IP per minute.
 */
export const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 200,
  standardHeaders: true,
  legacyHeaders: false,
  message: rateLimitResponse('RATE_LIMITED', 'Too many requests. Please slow down.'),
})
