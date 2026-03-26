/// <reference path="../types/express.d.ts" />
import type { Request, Response, NextFunction } from 'express'
import jwt from 'jsonwebtoken'
import { getRedisClient } from '@/config/redis'
import { User } from '@/models/User'
import { sendError } from '@/utils/apiResponse'
import { getJwtPublicKey } from '@/utils/jwtKeys'

let publicKey: string

function getPublicKey(): string {
  if (!publicKey) {
    publicKey = getJwtPublicKey()
  }
  return publicKey
}

export const authenticate = () => async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  if (req.user?.tenantId && req.user?.sub) {
    next()
    return
  }

  const authHeader = req.headers.authorization
  if (!authHeader?.startsWith('Bearer ')) {
    sendError(res, 401, 'UNAUTHORIZED', 'Authentication required')
    return
  }

  const token = authHeader.slice(7)

  try {
    let isBlacklisted = null
    try {
      const redis = getRedisClient()
      isBlacklisted = await redis.get(`blacklist:${token}`)
    } catch {
      // Redis unavailable — skip blacklist check (dev-mode tolerance)
    }
    if (isBlacklisted) {
      sendError(res, 401, 'INVALID_TOKEN', 'Token has been invalidated')
      return
    }

    const payload = jwt.verify(token, getPublicKey(), { algorithms: ['RS256'] }) as Record<string, unknown>

    const userId = String(payload.sub ?? '')
    const tenantId = String(payload.tenantId ?? '')
    const issuedAt = typeof payload.iat === 'number' ? payload.iat : 0
    if (!userId || !tenantId || !issuedAt) {
      sendError(res, 401, 'INVALID_TOKEN', 'Token payload is invalid')
      return
    }

    const user = await User.findOne(
      { _id: userId, tenantId, deletedAt: { $exists: false } },
      { status: 1, tokenInvalidBefore: 1 },
    ).lean()

    if (!user) {
      sendError(res, 401, 'INVALID_TOKEN', 'User no longer exists')
      return
    }

    if (user.status !== 'active') {
      sendError(res, 401, 'INVALID_TOKEN', 'User account is not active')
      return
    }

    if (user.tokenInvalidBefore) {
      const invalidBeforeEpoch = Math.floor(new Date(user.tokenInvalidBefore).getTime() / 1000)
      if (issuedAt <= invalidBeforeEpoch) {
        sendError(res, 401, 'INVALID_TOKEN', 'Session has been revoked')
        return
      }
    }

    req.user = payload as unknown as Express.User
    next()
  } catch {
    sendError(res, 401, 'INVALID_TOKEN', 'Token is invalid or expired')
  }
}
