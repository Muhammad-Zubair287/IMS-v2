/// <reference path="../../types/express.d.ts" />
import type { Request, Response } from 'express'
import { sendSuccess, sendError } from '@/utils/apiResponse'
import { asyncHandler } from '@/utils/asyncHandler'
import * as authService from './auth.service'
import type { RegisterRequest } from './auth.types'

// Cookie options for the HttpOnly refresh token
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

// ── POST /auth/register ───────────────────────────────────────────────────────
export const registerHandler = asyncHandler(async (req: Request, res: Response) => {
  const body = req.body as RegisterRequest

  const registerResponse = await authService.register(body)
  sendSuccess(res, registerResponse, 201)
})

export const verifyEmailHandler = asyncHandler(async (req: Request, res: Response) => {
  const token = String(req.query.token ?? '')
  const email = req.query.email ? String(req.query.email) : undefined
  const data = await authService.verifyEmail(token, email)
  sendSuccess(res, data, 200)
})

export const resendVerificationHandler = asyncHandler(async (req: Request, res: Response) => {
  const { email } = req.body as { email: string }
  const { devVerificationUrl } = await authService.resendEmailVerification(email)
  sendSuccess(
    res,
    {
      message: 'If that email exists and is not verified, a verification link has been sent.',
      ...(devVerificationUrl ? { devVerificationUrl } : {}),
    },
    200,
  )
})

// ── POST /auth/login ──────────────────────────────────────────────────────────
export const loginHandler = asyncHandler(async (req: Request, res: Response) => {
  const { email, password, mfaToken } = req.body as { email: string; password: string; mfaToken?: string }
  const ip = req.ip ?? req.socket.remoteAddress ?? 'unknown'
  const userAgent = String(req.headers['user-agent'] ?? 'unknown')

  const { loginResponse, refreshToken } = await authService.login(email, password, ip, userAgent, mfaToken)

  res.cookie(REFRESH_COOKIE_NAME, refreshToken, refreshCookieOptions(THIRTY_DAYS_MS))

  sendSuccess(res, loginResponse, 200)
})

// ── POST /auth/refresh ────────────────────────────────────────────────────────
export const refreshHandler = asyncHandler(async (req: Request, res: Response) => {
  const refreshToken = req.cookies?.[REFRESH_COOKIE_NAME] as string | undefined

  if (!refreshToken) {
    sendError(res, 401, 'MISSING_REFRESH_TOKEN', 'No refresh token provided')
    return
  }

  const result = await authService.refreshAccessToken(refreshToken)

  if (result.refreshToken) {
    res.cookie(REFRESH_COOKIE_NAME, result.refreshToken, refreshCookieOptions(THIRTY_DAYS_MS))
  }

  sendSuccess(res, result, 200)
})

// ── POST /auth/logout ─────────────────────────────────────────────────────────
export const logoutHandler = asyncHandler(async (req: Request, res: Response) => {
  const authHeader = req.headers.authorization
  const accessToken = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : undefined
  const refreshToken = req.cookies?.[REFRESH_COOKIE_NAME] as string | undefined

  if (accessToken) {
    await authService.logout(accessToken, refreshToken)
  }

  // Clear the refresh cookie
  res.clearCookie(REFRESH_COOKIE_NAME, { path: '/api/v2/auth' })

  sendSuccess(res, { message: 'Logged out successfully' }, 200)
})

// ── GET /auth/me ──────────────────────────────────────────────────────────────
export const meHandler = asyncHandler(async (req: Request, res: Response) => {
  sendSuccess(res, req.user, 200)
})

// ── POST /auth/forgot-password ────────────────────────────────────────────────
export const forgotPasswordHandler = asyncHandler(async (req: Request, res: Response) => {
  const { email } = req.body as { email: string }
  const { devResetUrl } = await authService.forgotPassword(email)
  sendSuccess(
    res,
    {
      message: 'If that email is registered, a reset link has been sent.',
      // Only present in non-production — lets the frontend show a direct link
      ...(devResetUrl ? { devResetUrl } : {}),
    },
    200,
  )
})

// ── POST /auth/reset-password ─────────────────────────────────────────────────
export const resetPasswordHandler = asyncHandler(async (req: Request, res: Response) => {
  const { token, newPassword } = req.body as { token: string; newPassword: string }
  await authService.resetPassword(token, newPassword)
  sendSuccess(res, { message: 'Password reset successfully. You can now sign in.' }, 200)
})

export const verifyInviteHandler = asyncHandler(async (req: Request, res: Response) => {
  const token = String(req.query.token ?? '')
  const email = req.query.email ? String(req.query.email) : undefined

  const data = await authService.verifyInviteToken(token, email)
  sendSuccess(res, data, 200)
})

export const acceptInviteHandler = asyncHandler(async (req: Request, res: Response) => {
  const { token, password, email } = req.body as { token: string; password: string; email?: string }
  const ip = req.ip ?? req.socket.remoteAddress ?? 'unknown'
  const userAgent = String(req.headers['user-agent'] ?? 'unknown')

  const { loginResponse, refreshToken } = await authService.acceptInvite(token, password, ip, userAgent, email)

  res.cookie(REFRESH_COOKIE_NAME, refreshToken, refreshCookieOptions(THIRTY_DAYS_MS))
  sendSuccess(res, loginResponse, 200)
})

export const ssoMetadataHandler = asyncHandler(async (req: Request, res: Response) => {
  const { tenantSlug } = req.params as { tenantSlug: string }
  const xml = await authService.getSsoMetadata(tenantSlug)
  res.setHeader('Content-Type', 'application/xml')
  res.status(200).send(xml)
})

export const ssoInitiateHandler = asyncHandler(async (req: Request, res: Response) => {
  const { tenantSlug } = req.query as { tenantSlug: string }
  const data = await authService.initiateSso(tenantSlug)
  sendSuccess(res, data, 200)
})

export const ssoCallbackHandler = asyncHandler(async (req: Request, res: Response) => {
  const ip = req.ip ?? req.socket.remoteAddress ?? 'unknown'
  const userAgent = String(req.headers['user-agent'] ?? 'unknown')

  const { loginResponse, refreshToken } = await authService.handleSsoCallback(
    req.body as {
      tenantSlug: string
      email: string
      name: string
      ssoSubject: string
      provider?: string
    },
    ip,
    userAgent,
  )

  res.cookie(REFRESH_COOKIE_NAME, refreshToken, refreshCookieOptions(THIRTY_DAYS_MS))
  sendSuccess(res, loginResponse, 200)
})

export const mfaSetupHandler = asyncHandler(async (req: Request, res: Response) => {
  const tenantId = req.user!.tenantId
  const userId = req.user!.sub
  const result = await authService.setupMfa(tenantId, userId)
  sendSuccess(res, result, 200)
})

export const mfaEnableHandler = asyncHandler(async (req: Request, res: Response) => {
  const tenantId = req.user!.tenantId
  const userId = req.user!.sub
  const { token } = req.body as { token: string }
  await authService.enableMfa(tenantId, userId, token)
  sendSuccess(res, { enabled: true }, 200)
})

export const mfaDisableHandler = asyncHandler(async (req: Request, res: Response) => {
  const tenantId = req.user!.tenantId
  const userId = req.user!.sub
  const { password, token } = req.body as { password: string; token?: string }
  await authService.disableMfa(tenantId, userId, password, token)
  sendSuccess(res, { disabled: true }, 200)
})
