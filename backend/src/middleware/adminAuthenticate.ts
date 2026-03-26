/// <reference path="../types/express.d.ts" />
import type { Request, Response, NextFunction } from 'express'
import jwt from 'jsonwebtoken'
import { getRedisClient } from '@/config/redis'
import { sendError } from '@/utils/apiResponse'
import { PLATFORM_ROLES } from '@/constants/platform'
import { getJwtPublicKey } from '@/utils/jwtKeys'

let publicKey: string

function getPublicKey(): string {
  if (!publicKey) {
    publicKey = getJwtPublicKey()
  }
  return publicKey
}

/**
 * Platform admin authentication middleware.
 * Requires a valid RS256 JWT with `isAdmin: true` in the payload.
 * Rejects all tenant user tokens even if the signature is valid.
 */
export const adminAuthenticate = () => async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  const authHeader = req.headers.authorization
  if (!authHeader?.startsWith('Bearer ')) {
    sendError(res, 401, 'UNAUTHORIZED', 'Platform admin authentication required')
    return
  }

  const token = authHeader.slice(7)

  try {
    let isBlacklisted = null
    try {
      const redis = getRedisClient()
      isBlacklisted = await redis.get(`blacklist:${token}`)
    } catch {
      // Redis unavailable — skip blacklist check in dev
    }
    if (isBlacklisted) {
      sendError(res, 401, 'INVALID_TOKEN', 'Token has been invalidated')
      return
    }

    const payload = jwt.verify(token, getPublicKey(), { algorithms: ['RS256'] }) as Record<string, unknown>

    // Critical security check: reject tenant tokens that reach admin routes
    const isValidRole = typeof payload.role === 'string' && Object.values(PLATFORM_ROLES).includes(payload.role as (typeof PLATFORM_ROLES)[keyof typeof PLATFORM_ROLES])
    const hasPermissionsArray = Array.isArray(payload.permissions)
    if (
      payload.isAdmin !== true ||
      payload.type !== 'platform' ||
      payload.iss !== 'stockra-platform' ||
      payload.aud !== 'stockra-platform-api' ||
      !isValidRole ||
      !hasPermissionsArray
    ) {
      sendError(res, 403, 'FORBIDDEN', 'Platform admin access required')
      return
    }

    req.user = payload as unknown as Express.User
    next()
  } catch {
    sendError(res, 401, 'INVALID_TOKEN', 'Token is invalid or expired')
  }
}
