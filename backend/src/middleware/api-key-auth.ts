/// <reference path="../types/express.d.ts" />
import type { NextFunction, Request, Response } from 'express'
import crypto from 'crypto'
import { BlockList, isIP } from 'net'
import { apiKeyRepository } from '@/repositories/ApiKeyRepository'
import { Tenant } from '@/models/Tenant'
import { FEATURES, type Feature } from '@/constants'
import { sendError } from '@/utils/apiResponse'
import { getRedisClient } from '@/config/redis'

const API_KEY_PREFIX = 'imsk_'

function buildFeatureMap(tier: string): Record<Feature, boolean> {
  const growthEnabled = new Set<Feature>([
    FEATURES.MULTI_WAREHOUSE,
    FEATURES.SUPPLIER_MANAGEMENT,
    FEATURES.ADVANCED_REPORTS,
    FEATURES.BULK_IMPORT,
    FEATURES.AMAZON_SYNC,
    FEATURES.SHOPIFY_SYNC,
    FEATURES.BATCH_TRACKING,
  ])

  const enterpriseEnabled = new Set<Feature>([
    ...growthEnabled,
    FEATURES.ERP_INTEGRATION,
    FEATURES.IOT,
    FEATURES.PREDICTIVE_ANALYTICS,
    FEATURES.CUSTOM_WEBHOOKS,
    FEATURES.SSO,
    FEATURES.MFA_ENFORCEMENT,
    FEATURES.CUSTOM_ROLES,
    FEATURES.SCHEDULED_REPORTS,
    FEATURES.CUSTOM_REPORTS,
    FEATURES.CUSTOM_FIELDS,
    FEATURES.WHITE_LABEL,
  ])

  const enabled = tier === 'enterprise' ? enterpriseEnabled : tier === 'growth' ? growthEnabled : new Set<Feature>()

  return Object.values(FEATURES).reduce<Record<Feature, boolean>>((acc, feature) => {
    acc[feature] = enabled.has(feature)
    return acc
  }, {} as Record<Feature, boolean>)
}

function extractApiKey(req: Request): string | null {
  const authHeader = req.headers.authorization
  if (authHeader?.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim()
    if (token.startsWith(API_KEY_PREFIX)) {
      return token
    }
  }

  const keyHeader = req.header('x-api-key')
  if (keyHeader?.trim()) {
    const key = keyHeader.trim()
    if (key.startsWith(API_KEY_PREFIX)) {
      return key
    }
  }

  return null
}

function getClientIp(req: Request): string {
  return req.ip ?? req.socket.remoteAddress ?? 'unknown'
}

function isIpAllowed(clientIp: string, restrictedIps?: string[]): boolean {
  if (!restrictedIps || restrictedIps.length === 0) {
    return true
  }

  const normalizedIp = clientIp.replace('::ffff:', '')
  const family = isIP(normalizedIp)
  if (family === 0) {
    return false
  }

  try {
    const blockList = new BlockList()
    for (const rule of restrictedIps) {
      const trimmed = rule.trim()
      if (!trimmed) continue

      if (trimmed.includes('/')) {
        const [addr, prefixRaw] = trimmed.split('/')
        const prefix = Number(prefixRaw)
        const subnetFamily = isIP(addr)
        if (subnetFamily === 4 || subnetFamily === 6) {
          blockList.addSubnet(addr, prefix, subnetFamily === 4 ? 'ipv4' : 'ipv6')
        }
      } else {
        const addrFamily = isIP(trimmed)
        if (addrFamily === 4 || addrFamily === 6) {
          blockList.addAddress(trimmed, addrFamily === 4 ? 'ipv4' : 'ipv6')
        }
      }
    }

    return blockList.check(normalizedIp, family === 4 ? 'ipv4' : 'ipv6')
  } catch {
    return restrictedIps.includes(clientIp) || restrictedIps.includes(normalizedIp)
  }
}

async function exceedsRateLimit(keyId: string, windowSeconds: number, limit: number): Promise<boolean> {
  try {
    const redis = getRedisClient()
    const bucket = Math.floor(Date.now() / 1000 / windowSeconds)
    const counterKey = `api-key:rate:${keyId}:${windowSeconds}:${bucket}`

    const count = await redis.incr(counterKey)
    if (count === 1) {
      await redis.expire(counterKey, windowSeconds)
    }

    return count > limit
  } catch {
    // Fail open on redis issues to avoid taking down API traffic.
    return false
  }
}

async function applyApiKeyAuth(req: Request, res: Response, next: NextFunction): Promise<void> {
  const rawKey = extractApiKey(req)
  if (!rawKey) {
    sendError(res, 401, 'UNAUTHORIZED', 'API key is required')
    return
  }

  const keyHash = crypto.createHash('sha256').update(rawKey).digest('hex')
  const key = await apiKeyRepository.findByKeyHash(keyHash)

  if (!key || !key.tenantId) {
    sendError(res, 401, 'UNAUTHORIZED', 'Invalid API key')
    return
  }

  const keyId = String(key._id)

  if (key.status !== 'active') {
    sendError(res, 403, 'FORBIDDEN', 'API key is not active')
    return
  }

  if (key.expiryDate && new Date(key.expiryDate).getTime() <= Date.now()) {
    sendError(res, 403, 'FORBIDDEN', 'API key has expired')
    return
  }

  const perMinuteLimit = key.rateLimitPerMinute ?? 60
  const perHourLimit = Math.max(60, perMinuteLimit * 60)

  if (await exceedsRateLimit(keyId, 60, perMinuteLimit)) {
    sendError(res, 429, 'RATE_LIMITED', 'API key minute rate limit exceeded')
    return
  }

  if (await exceedsRateLimit(keyId, 3600, perHourLimit)) {
    sendError(res, 429, 'RATE_LIMITED', 'API key hourly rate limit exceeded')
    return
  }

  const clientIp = getClientIp(req)
  if (!isIpAllowed(clientIp, key.restrictedIps)) {
    sendError(res, 403, 'FORBIDDEN', 'API key IP restriction failed')
    return
  }

  const tenant = await Tenant.findById(String(key.tenantId)).lean()
  if (!tenant) {
    sendError(res, 401, 'UNAUTHORIZED', 'Tenant not found for API key')
    return
  }

  req.apiKeyAuth = {
    keyId,
    tenantId: String(key.tenantId),
    scopes: (key.scopes ?? []).map(String),
  }

  // Populate req.user so existing feature/authorize middlewares can run unchanged.
  req.user = {
    sub: `api-key:${keyId}`,
    tenantId: String(key.tenantId),
    role: 'admin',
    tier: String(tenant.tier),
    warehouseIds: [],
    features: buildFeatureMap(String(tenant.tier)),
    limits: tenant.limits,
    iat: Math.floor(Date.now() / 1000),
    exp: Math.floor(Date.now() / 1000) + 300,
  }

  void apiKeyRepository.recordUsage(String(key.tenantId), keyHash, clientIp)

  next()
}

export function authenticateApiKey() {
  return (req: Request, res: Response, next: NextFunction): Promise<void> =>
    applyApiKeyAuth(req, res, next)
}

export function attachApiKeyContext() {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const apiKey = extractApiKey(req)
    if (!apiKey) {
      next()
      return
    }

    await applyApiKeyAuth(req, res, next)
  }
}

export function authenticateOrApiKey(jwtAuthenticate: (req: Request, res: Response, next: NextFunction) => void) {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const apiKey = extractApiKey(req)
    if (apiKey) {
      await applyApiKeyAuth(req, res, next)
      return
    }

    jwtAuthenticate(req, res, next)
  }
}

export function scopeGuard(requiredScopes: string[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    // Non-API-key callers are validated by role middleware; scopes are API-key specific.
    if (!req.apiKeyAuth) {
      next()
      return
    }

    const granted = new Set(req.apiKeyAuth.scopes)
    if (granted.has('admin:*')) {
      next()
      return
    }

    const hasAll = requiredScopes.every((scope) => granted.has(scope))
    if (!hasAll) {
      sendError(res, 403, 'FORBIDDEN', 'API key lacks required scope')
      return
    }

    next()
  }
}
