/// <reference path="../../types/express.d.ts" />
import type { Request, Response } from 'express'
import { sendError, sendSuccess } from '@/utils/apiResponse'
import { mobileService } from './mobile.service'
import type {
  MobileDeleteDeviceTokenInput,
  MobileScanBatchInput,
  MobileScanParamsInput,
  MobileStockTakeCountInput,
  MobileStockTakeParamsInput,
  MobileTransactionsBatchInput,
  MobileUpsertDeviceTokenInput,
  MobileSyncPushInput,
  MobileSyncQueryInput,
} from './mobile.schema'
import * as authService from '@/modules/auth/auth.service'
import jwt from 'jsonwebtoken'

const REFRESH_COOKIE_NAME = 'ims_refresh_token'
const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000

function refreshCookieOptions(maxAgeMs: number) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict' as const,
    maxAge: maxAgeMs,
    path: '/api/v2/auth',
  }
}

type RefreshDecoded = {
  sub?: string
  tenantId?: string
  role?: string
  tier?: string
  warehouseIds?: string[]
  features?: Record<string, boolean>
  limits?: {
    maxUsers: number
    maxWarehouses: number
    maxSkus: number
    maxTransactionsPerMonth: number
  }
}

export async function getMobileMeta(req: Request, res: Response): Promise<void> {
  const result = mobileService.getMeta({
    tier: req.user!.tier,
    limits: req.user!.limits,
    features: req.user!.features,
  })

  sendSuccess(res, result)
}

export async function getMobileSync(req: Request, res: Response): Promise<void> {
  const query = req.query as unknown as MobileSyncQueryInput

  const result = await mobileService.getSyncDelta({
    tenantId: req.user!.tenantId,
    userId: req.user!.sub,
    warehouseIdsFromAuth: req.user!.warehouseIds ?? [],
    query,
  })

  sendSuccess(
    res,
    {
      ...result.data,
      syncMeta: result.meta,
    },
    200,
    {
      cursor: result.meta.nextCursor ?? undefined,
      total: result.meta.totalChanges,
    },
  )
}

export async function pushMobileSync(req: Request, res: Response): Promise<void> {
  const body = req.body as MobileSyncPushInput

  const result = await mobileService.pushMutations({
    tenantId: req.user!.tenantId,
    userId: req.user!.sub,
    mutations: body.mutations,
  })

  sendSuccess(
    res,
    {
      results: result.results,
      syncMeta: result.meta,
    },
    200,
    {
      total: result.meta.totalSubmitted,
    },
  )
}

export async function getMobileCatalogDelta(req: Request, res: Response): Promise<void> {
  const result = await mobileService.getCatalogDelta({
    tenantId: req.user!.tenantId,
    warehouseIdsFromAuth: req.user!.warehouseIds ?? [],
  })

  if (req.headers['if-none-match'] === result.etag) {
    res.status(304).end()
    return
  }

  res.setHeader('ETag', result.etag)
  res.setHeader('Cache-Control', 'max-age=30, must-revalidate')
  sendSuccess(res, result.data)
}

export async function getMobileWarehousesMine(req: Request, res: Response): Promise<void> {
  const result = await mobileService.getWarehousesMine({
    tenantId: req.user!.tenantId,
    warehouseIdsFromAuth: req.user!.warehouseIds ?? [],
  })

  if (req.headers['if-none-match'] === result.etag) {
    res.status(304).end()
    return
  }

  res.setHeader('ETag', result.etag)
  res.setHeader('Cache-Control', 'max-age=30, must-revalidate')
  sendSuccess(res, result.data)
}

export async function getMobileNotifications(req: Request, res: Response): Promise<void> {
  const result = await mobileService.getNotifications({
    tenantId: req.user!.tenantId,
    userId: req.user!.sub,
  })

  sendSuccess(res, result)
}

export async function getMobileScan(req: Request, res: Response): Promise<void> {
  const params = req.params as unknown as MobileScanParamsInput

  const result = await mobileService.scanBarcode({
    tenantId: req.user!.tenantId,
    barcode: params.barcode,
    warehouseIdsFromAuth: req.user!.warehouseIds ?? [],
  })

  sendSuccess(res, result)
}

export async function postMobileScanBatch(req: Request, res: Response): Promise<void> {
  const body = req.body as MobileScanBatchInput

  const scopedWarehouseIds = body.warehouseIds?.length
    ? body.warehouseIds.filter((id) => (req.user!.warehouseIds ?? []).includes(id))
    : req.user!.warehouseIds ?? []

  const result = await mobileService.scanBatch({
    tenantId: req.user!.tenantId,
    barcodes: body.barcodes,
    warehouseIdsFromAuth: scopedWarehouseIds,
  })

  sendSuccess(res, result)
}

export async function getMobileDashboard(req: Request, res: Response): Promise<void> {
  const result = await mobileService.getDashboard({
    tenantId: req.user!.tenantId,
    userId: req.user!.sub,
    warehouseIdsFromAuth: req.user!.warehouseIds ?? [],
  })

  if (req.headers['if-none-match'] === result.etag) {
    res.status(304).end()
    return
  }

  res.setHeader('ETag', result.etag)
  res.setHeader('Cache-Control', 'max-age=30, must-revalidate')
  sendSuccess(res, result.data)
}

export async function postMobileDeviceToken(req: Request, res: Response): Promise<void> {
  const body = req.body as MobileUpsertDeviceTokenInput

  await mobileService.upsertDeviceToken({
    tenantId: req.user!.tenantId,
    userId: req.user!.sub,
    tier: req.user!.tier,
    token: body.token,
    platform: body.platform,
  })

  sendSuccess(res, { success: true }, 201)
}

export async function deleteMobileDeviceToken(req: Request, res: Response): Promise<void> {
  const body = req.body as MobileDeleteDeviceTokenInput

  await mobileService.deleteDeviceToken({
    tenantId: req.user!.tenantId,
    userId: req.user!.sub,
    tier: req.user!.tier,
    token: body.token,
  })

  sendSuccess(res, { success: true })
}

export async function postMobileAuthRefresh(req: Request, res: Response): Promise<void> {
  const refreshToken = req.cookies?.[REFRESH_COOKIE_NAME] as string | undefined
  if (!refreshToken) {
    sendError(res, 401, 'MISSING_REFRESH_TOKEN', 'No refresh token provided')
    return
  }

  const result = await authService.refreshAccessToken(refreshToken)
  if (result.refreshToken) {
    res.cookie(REFRESH_COOKIE_NAME, result.refreshToken, refreshCookieOptions(THIRTY_DAYS_MS))
  }

  const decoded = jwt.decode(result.accessToken) as RefreshDecoded | null

  const user = decoded
    ? {
        id: decoded.sub,
        tenantId: decoded.tenantId,
        role: decoded.role,
        tier: decoded.tier,
        warehouseIds: decoded.warehouseIds ?? [],
        features: decoded.features ?? {},
        limits: decoded.limits,
      }
    : null

  sendSuccess(res, { accessToken: result.accessToken, user })
}

export async function postMobileTransactionsBatch(req: Request, res: Response): Promise<void> {
  const body = req.body as MobileTransactionsBatchInput

  const result = await mobileService.createTransactionsBatch({
    tenantId: req.user!.tenantId,
    userId: req.user!.sub,
    requester: {
      features: req.user!.features,
      tier: req.user!.tier,
    },
    payload: body,
  })

  sendSuccess(res, result, 200, {
    total: result.summary.submitted,
  })
}

export async function patchMobileStockTakeCount(req: Request, res: Response): Promise<void> {
  const params = req.params as unknown as MobileStockTakeParamsInput
  const body = req.body as MobileStockTakeCountInput

  const result = await mobileService.countStockTakeLine({
    tenantId: req.user!.tenantId,
    stockTakeId: params.id,
    payload: body,
    requester: {
      features: req.user!.features,
      tier: req.user!.tier,
    },
  })

  sendSuccess(res, result)
}

export async function getMobileStockTakeProgress(req: Request, res: Response): Promise<void> {
  const params = req.params as unknown as MobileStockTakeParamsInput

  const result = await mobileService.getStockTakeProgress({
    tenantId: req.user!.tenantId,
    stockTakeId: params.id,
  })

  sendSuccess(res, result)
}
