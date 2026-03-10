import type { Request, Response, NextFunction } from 'express'
import jwt from 'jsonwebtoken'
import fs from 'fs'
import { getRedisClient } from '@/config/redis'
import { sendError } from '@/utils/apiResponse'

let publicKey: string

function getPublicKey(): string {
  if (!publicKey) {
    const keyPath = process.env.JWT_PUBLIC_KEY_PATH
    if (!keyPath) throw new Error('JWT_PUBLIC_KEY_PATH not set')
    publicKey = fs.readFileSync(keyPath, 'utf8')
  }
  return publicKey
}

export const authenticate = () => async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  const authHeader = req.headers.authorization
  if (!authHeader?.startsWith('Bearer ')) {
    sendError(res, 401, 'UNAUTHORIZED', 'Authentication required')
    return
  }

  const token = authHeader.slice(7)

  try {
    const redis = getRedisClient()
    const isBlacklisted = await redis.get(`blacklist:${token}`)
    if (isBlacklisted) {
      sendError(res, 401, 'INVALID_TOKEN', 'Token has been invalidated')
      return
    }

    const payload = jwt.verify(token, getPublicKey(), { algorithms: ['RS256'] }) as Record<string, unknown>
    req.user = payload as unknown as Express.User
    next()
  } catch {
    sendError(res, 401, 'INVALID_TOKEN', 'Token is invalid or expired')
  }
}
