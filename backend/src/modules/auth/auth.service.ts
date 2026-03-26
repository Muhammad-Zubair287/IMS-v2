import bcrypt from 'bcrypt'
import crypto from 'crypto'
import jwt from 'jsonwebtoken'
import { authenticator } from 'otplib'
import { getRedisClient } from '@/config/redis'
import { emailQueue } from '@/queues'
import { AppError } from '@/utils/errors'
import { getJwtPrivateKey, getJwtPublicKey } from '@/utils/jwtKeys'
import { userRepository, tenantRepository, createTenant, createAdminUser, emailExists, slugExists } from './auth.repository'
import {
  toAuthUser,
  type JwtPayload,
  type LoginResponse,
  type RefreshResponse,
  type TokenPair,
  type RegisterRequest,
  type RegisterResponse,
  type VerifyEmailResponse,
  type VerifyInviteResponse,
  type SsoCallbackResponse,
} from './auth.types'
import { FEATURES, TENANT_STATUSES, TIER_LIMITS } from '@/constants'

// ── Max failed login attempts before account lock ─────────────────────────────
const MAX_FAILED_ATTEMPTS = 5
const LOCK_DURATION_MS = 15 * 60 * 1000 // 15 minutes
const EMAIL_VERIFICATION_TTL_SECONDS = 24 * 60 * 60 // 24 hours
const EMAIL_VERIFICATION_RESEND_LIMIT = 5
const EMAIL_VERIFICATION_RESEND_WINDOW_SECONDS = 60 * 60 // 1 hour

// ── JWT key cache ─────────────────────────────────────────────────────────────
let _privateKey: string
let _publicKey: string

function getPrivateKey(): string {
  if (!_privateKey) {
    _privateKey = getJwtPrivateKey()
  }
  return _privateKey
}

function getPublicKey(): string {
  if (!_publicKey) {
    _publicKey = getJwtPublicKey()
  }
  return _publicKey
}

// ── Feature flag map builder ──────────────────────────────────────────────────
function buildFeatureMap(tier: string): Record<string, boolean> {
  const starterFeatures = new Set<string>([])
  const growthFeatures = new Set<string>([
    FEATURES.MULTI_WAREHOUSE,
    FEATURES.SUPPLIER_MANAGEMENT,
    FEATURES.ADVANCED_REPORTS,
    FEATURES.BULK_IMPORT,
    FEATURES.AMAZON_SYNC,
    FEATURES.SHOPIFY_SYNC,
    FEATURES.BATCH_TRACKING,
  ])
  const enterpriseFeatures = new Set<string>([
    ...growthFeatures,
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

  const enabledSet =
    tier === 'enterprise' ? enterpriseFeatures
    : tier === 'growth' ? growthFeatures
    : starterFeatures

  return Object.values(FEATURES).reduce<Record<string, boolean>>((acc, f) => {
    acc[f] = enabledSet.has(f)
    return acc
  }, {})
}

function hashRefreshToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex')
}

function anonymizeIp(ip: string): string {
  if (ip.includes('.')) {
    const parts = ip.split('.')
    if (parts.length === 4) {
      return `${parts[0]}.${parts[1]}.${parts[2]}.xxx`
    }
  }

  if (ip.includes(':')) {
    const parts = ip.split(':')
    return `${parts.slice(0, 4).join(':')}::`
  }

  return ip
}

function deriveDeviceName(userAgent: string): string {
  const ua = userAgent.toLowerCase()
  const browser =
    ua.includes('edg/') ? 'Edge'
    : ua.includes('chrome/') ? 'Chrome'
    : ua.includes('safari/') && !ua.includes('chrome/') ? 'Safari'
    : ua.includes('firefox/') ? 'Firefox'
    : 'Unknown Browser'

  const os =
    ua.includes('windows') ? 'Windows'
    : ua.includes('mac os') || ua.includes('macintosh') ? 'macOS'
    : ua.includes('android') ? 'Android'
    : ua.includes('iphone') || ua.includes('ipad') || ua.includes('ios') ? 'iOS'
    : ua.includes('linux') ? 'Linux'
    : 'Unknown OS'

  return `${browser} on ${os}`
}

function splitName(fullName: string): { firstName: string; lastName: string } {
  const trimmed = fullName.trim()
  if (!trimmed) return { firstName: 'SSO', lastName: 'User' }

  const parts = trimmed.split(/\s+/)
  if (parts.length === 1) {
    return { firstName: parts[0], lastName: 'User' }
  }

  return {
    firstName: parts[0],
    lastName: parts.slice(1).join(' '),
  }
}

function buildAppUrl(): string {
  return process.env.APP_URL ?? `http://localhost:${process.env.PORT ?? 3000}`
}

async function queueEmailVerification(email: string, rawToken: string): Promise<{ devVerificationUrl?: string }> {
  const appUrl = buildAppUrl()
  const verifyUrl = `${appUrl}/verify-email?token=${rawToken}&email=${encodeURIComponent(email)}`

  try {
    await emailQueue.add({
      type: 'email_verification',
      to: email,
      subject: 'Verify your IMS V2 account email',
      text: `Welcome to IMS V2.\n\nPlease verify your email address by clicking the link below:\n\n${verifyUrl}\n\nThis link expires in 24 hours. If you did not create this account, you can ignore this email.`,
      html: `<p>Welcome to IMS V2.</p><p>Please verify your email address by clicking the link below:</p><p><a href="${verifyUrl}">Verify email address</a></p><p>This link expires in 24 hours.</p><p>If you did not create this account, you can ignore this email.</p>`,
    })
  } catch {
    // Redis/queue unavailable — frontend can still show dev link when applicable.
  }

  const hasEmailTransport =
    !!process.env.SENDGRID_API_KEY ||
    (!!process.env.SMTP_USER && !!process.env.SMTP_PASS)

  if (process.env.NODE_ENV !== 'production' && !hasEmailTransport) {
    console.info(
      '\n' +
      '╔══════════════════════════════════════════════════════════════╗\n' +
      '║  ✉  EMAIL VERIFICATION LINK (dev — copy into your browser)  ║\n' +
      '╚══════════════════════════════════════════════════════════════╝\n' +
      `  For: ${email}\n` +
      `  URL: ${verifyUrl}\n` +
      '──────────────────────────────────────────────────────────────\n',
    )
    return { devVerificationUrl: verifyUrl }
  }

  return {}
}

// ── Token pair signing ────────────────────────────────────────────────────────
function signTokenPair(payload: JwtPayload, sessionId: string): TokenPair {
  const privateKey = getPrivateKey()

  const accessToken = jwt.sign(payload, privateKey, {
    algorithm: 'RS256',
    expiresIn: process.env.JWT_ACCESS_TOKEN_EXPIRY ?? '15m',
  } as jwt.SignOptions)

  const refreshToken = jwt.sign({ sub: payload.sub, tenantId: payload.tenantId, sid: sessionId }, privateKey, {
    algorithm: 'RS256',
    expiresIn: process.env.JWT_REFRESH_TOKEN_EXPIRY ?? '30d',
  } as jwt.SignOptions)

  return { accessToken, refreshToken }
}

// ── Login ─────────────────────────────────────────────────────────────────────
export async function login(
  email: string,
  password: string,
  ip: string,
  userAgent: string,
  mfaToken?: string,
): Promise<{ loginResponse: LoginResponse; refreshToken: string }> {
  // 1. Find tenant by email domain is not required — user provides tenantId via their email
  //    For now: find the user across tenants by email, then load their tenant.
  //    Production would resolve tenantId from subdomain/header first.
  const userDoc = await import('@/models/User').then(({ User }) =>
    User.findOne({ email: email.toLowerCase(), deletedAt: { $exists: false } })
      .select('+passwordHash')
      .lean(),
  )

  // Same generic error for both "no user" and "wrong password" — prevent email enumeration
  const invalidCredentials = new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password')

  if (!userDoc) throw invalidCredentials

  if (userDoc.emailVerified === false) {
    throw new AppError(403, 'EMAIL_NOT_VERIFIED', 'Please verify your email before signing in.')
  }

  // 2. Check account status
  if (userDoc.status === 'inactive') {
    throw new AppError(403, 'ACCOUNT_INACTIVE', 'Your account has been deactivated. Contact your administrator.')
  }

  if (userDoc.status === 'suspended' || userDoc.status === 'deactivated') {
    throw new AppError(403, 'ACCOUNT_INACTIVE', 'Your account is not active. Contact your administrator.')
  }

  if (userDoc.status === 'locked') {
    const lockedUntil = userDoc.lockedUntil
    if (lockedUntil && lockedUntil > new Date()) {
      const minutesLeft = Math.ceil((lockedUntil.getTime() - Date.now()) / 60000)
      throw new AppError(403, 'ACCOUNT_LOCKED', `Account locked. Try again in ${minutesLeft} minute(s).`)
    }
    // Lock expired — allow attempt to proceed
  }

  // 3. Check password
  if (!userDoc.passwordHash) {
    // SSO-only user trying to use password login
    throw new AppError(403, 'SSO_REQUIRED', 'This account requires SSO login.')
  }

  const passwordValid = await bcrypt.compare(password, userDoc.passwordHash)
  if (!passwordValid) {
    // Track failed attempts
    const newFailCount = (userDoc.failedLoginAttempts ?? 0) + 1
    if (newFailCount >= MAX_FAILED_ATTEMPTS) {
      const lockUntil = new Date(Date.now() + LOCK_DURATION_MS)
      await userRepository.lockAccount(userDoc.tenantId, String(userDoc._id), lockUntil)
      throw new AppError(403, 'ACCOUNT_LOCKED', 'Too many failed attempts. Account locked for 15 minutes.')
    }
    await userRepository.incrementFailedLogins(userDoc.tenantId, String(userDoc._id))
    throw invalidCredentials
  }

  if (userDoc.mfaEnabled) {
    if (!mfaToken) {
      throw new AppError(401, 'MFA_REQUIRED', 'Multi-factor authentication token is required.')
    }
    if (!userDoc.mfaSecret || !authenticator.check(mfaToken, userDoc.mfaSecret)) {
      throw new AppError(401, 'INVALID_MFA_TOKEN', 'Invalid multi-factor authentication token.')
    }
  }

  // 4. Load tenant
  const tenant = await tenantRepository.findTenantById(String(userDoc.tenantId))
  if (!tenant) throw new AppError(500, 'INTERNAL_ERROR', 'Tenant not found')

  // 5. Check tenant status
  if (tenant.status === 'suspended' || tenant.status === 'terminated') {
    throw new AppError(403, 'TENANT_SUSPENDED', 'Your organisation account has been suspended. Contact support.')
  }

  const forceSso = Boolean((tenant.ssoConfig as Record<string, unknown> | undefined)?.forceSso)
  if (forceSso) {
    throw new AppError(400, 'SSO_REQUIRED', 'Password login is disabled for this tenant. Use SSO login.')
  }

  // 6. Record successful login
  await userRepository.recordSuccessfulLogin(userDoc.tenantId, String(userDoc._id), ip)

  // 7. Build JWT payload
  const features = buildFeatureMap(tenant.tier)
  const jwtPayload: JwtPayload = {
    sub: String(userDoc._id),
    tenantId: String(userDoc.tenantId),
    role: userDoc.role,
    tier: tenant.tier,
    warehouseIds: userDoc.warehouseIds,
    features,
    limits: tenant.limits,
  }

  const sessionId = crypto.randomUUID()
  const { accessToken, refreshToken } = signTokenPair(jwtPayload, sessionId)

  await userRepository.addActiveSession(
    userDoc.tenantId,
    String(userDoc._id),
    {
      sessionId,
      deviceName: deriveDeviceName(userAgent),
      ipAddress: anonymizeIp(ip),
      refreshTokenHash: hashRefreshToken(refreshToken),
      createdAt: new Date(),
      lastActiveAt: new Date(),
    },
    10,
  )

  return {
    loginResponse: {
      accessToken,
      user: toAuthUser(userDoc as any, tenant as any, features),
    },
    refreshToken,
  }
}

// ── Refresh ───────────────────────────────────────────────────────────────────
export async function refreshAccessToken(refreshToken: string): Promise<RefreshResponse> {
  let decoded: { sub: string; tenantId: string; sid?: string; iat?: number }

  try {
    decoded = jwt.verify(refreshToken, getPublicKey(), {
      algorithms: ['RS256'],
    }) as { sub: string; tenantId: string }
  } catch {
    throw new AppError(401, 'INVALID_REFRESH_TOKEN', 'Refresh token is invalid or expired')
  }

  // Check if refresh token is blacklisted
  try {
    const redis = getRedisClient()
    const blacklisted = await redis.get(`blacklist:${refreshToken}`)
    if (blacklisted) throw new AppError(401, 'INVALID_REFRESH_TOKEN', 'Refresh token has been revoked')
  } catch (err) {
    if (err instanceof AppError) throw err
    // Redis unavailable — allow in dev
  }

  // Reload user + tenant (in case role/tier changed since token was issued)
  const userDoc = await import('@/models/User').then(({ User }) =>
    User.findOne({ _id: decoded.sub, tenantId: decoded.tenantId, deletedAt: { $exists: false } }).lean(),
  )
  if (!userDoc) throw new AppError(401, 'INVALID_REFRESH_TOKEN', 'User no longer exists')
  if (userDoc.status !== 'active') {
    throw new AppError(401, 'INVALID_REFRESH_TOKEN', 'User account is not active')
  }

  if (userDoc.tokenInvalidBefore && decoded.iat) {
    const invalidBeforeEpoch = Math.floor(new Date(userDoc.tokenInvalidBefore).getTime() / 1000)
    if (decoded.iat <= invalidBeforeEpoch) {
      throw new AppError(401, 'INVALID_REFRESH_TOKEN', 'Refresh token has been revoked')
    }
  }

  const tenant = await tenantRepository.findTenantById(decoded.tenantId)
  if (!tenant) throw new AppError(401, 'INVALID_REFRESH_TOKEN', 'Tenant not found')

  const refreshTokenHash = hashRefreshToken(refreshToken)
  const matchedSession = await userRepository.findSessionByRefreshTokenHash(
    decoded.tenantId,
    decoded.sub,
    refreshTokenHash,
  )

  if (!matchedSession) {
    await userRepository.clearAllSessions(decoded.tenantId, decoded.sub)
    throw new AppError(401, 'INVALID_REFRESH_TOKEN', 'Refresh token reuse detected. All sessions revoked.')
  }

  const jwtPayload: JwtPayload = {
    sub: String(userDoc._id),
    tenantId: decoded.tenantId,
    role: userDoc.role,
    tier: tenant.tier,
    warehouseIds: userDoc.warehouseIds,
    features: buildFeatureMap(tenant.tier),
    limits: tenant.limits,
  }

  const sessionId = decoded.sid ?? matchedSession.sessionId
  const { accessToken, refreshToken: rotatedRefreshToken } = signTokenPair(jwtPayload, sessionId)

  await userRepository.rotateSessionRefreshToken(
    decoded.tenantId,
    decoded.sub,
    sessionId,
    hashRefreshToken(rotatedRefreshToken),
  )

  return {
    accessToken,
    refreshToken: rotatedRefreshToken,
  }
}

// ── Register (new tenant + admin) ─────────────────────────────────────────────
export async function register(
  data: RegisterRequest,
): Promise<RegisterResponse> {
  // 1. Check for duplicate email
  if (await emailExists(data.email)) {
    throw new AppError(409, 'DUPLICATE_ENTITY', 'An account with this email already exists')
  }

  // 2. Generate a unique slug from org name
  const baseSlug = data.orgName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .substring(0, 40)

  let slug = baseSlug
  let suffix = 1
  while (await slugExists(slug)) {
    slug = `${baseSlug}-${suffix++}`
  }

  // 3. Tier limits derived from constants
  const limits = TIER_LIMITS[data.tier]

  // 4. Create tenant (14-day trial)
  const tenant = await createTenant({
    name: data.orgName,
    slug,
    ownerEmail: data.email,
    industry: data.industry,
    tier: data.tier,
    status: TENANT_STATUSES.TRIAL,
    limits,
    settings: {
      timezone: data.timezone,
      currency: data.currency,
      dateFormat: 'DD/MM/YYYY',
      locale: 'en-GB',
    },
  })

  // 5. Hash password and create tenant owner user
  const passwordHash = await bcrypt.hash(data.password, 12)
  const user = await createAdminUser({
    tenantId: String(tenant._id),
    email: data.email,
    firstName: data.firstName,
    lastName: data.lastName,
    passwordHash,
    emailVerified: false,
  })

  // 6. Generate and persist a one-time verification token
  const rawToken = crypto.randomBytes(32).toString('hex')
  const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex')
  const expiresAt = new Date(Date.now() + EMAIL_VERIFICATION_TTL_SECONDS * 1000)
  await userRepository.setEmailVerificationToken(String(user._id), tokenHash, expiresAt)

  // 7. Queue verification email
  const { devVerificationUrl } = await queueEmailVerification(data.email.toLowerCase(), rawToken)

  return {
    message: 'Account created. Please verify your email to complete signup.',
    email: data.email.toLowerCase(),
    verificationRequired: true,
    ...(devVerificationUrl ? { devVerificationUrl } : {}),
  }
}

export async function verifyEmail(rawToken: string, email?: string): Promise<VerifyEmailResponse> {
  const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex')
  const user = await userRepository.findByEmailVerificationToken(tokenHash)

  if (!user) {
    throw new AppError(400, 'INVALID_OR_EXPIRED_TOKEN', 'This verification link is invalid or has expired.')
  }

  if (email && user.email.toLowerCase() !== email.toLowerCase()) {
    throw new AppError(400, 'INVALID_OR_EXPIRED_TOKEN', 'This verification link is invalid or has expired.')
  }

  if (user.emailVerified) {
    return { message: 'Email already verified. You can sign in now.' }
  }

  await userRepository.markEmailVerified(String(user._id))
  return { message: 'Email verified successfully. You can sign in now.' }
}

export async function resendEmailVerification(email: string): Promise<{ devVerificationUrl?: string }> {
  const normalised = email.toLowerCase()

  if (process.env.NODE_ENV === 'production') {
    try {
      const redis = getRedisClient()
      const key = `resend_verify_rate:${normalised}`
      const count = await redis.incr(key)
      if (count === 1) {
        await redis.expire(key, EMAIL_VERIFICATION_RESEND_WINDOW_SECONDS)
      }
      if (count > EMAIL_VERIFICATION_RESEND_LIMIT) {
        return {}
      }
    } catch {
      // Redis unavailable — allow request through
    }
  }

  const user = await userRepository.findUnverifiedUserByEmail(normalised)
  if (!user) return {}

  const rawToken = crypto.randomBytes(32).toString('hex')
  const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex')
  const expiresAt = new Date(Date.now() + EMAIL_VERIFICATION_TTL_SECONDS * 1000)
  await userRepository.setEmailVerificationToken(String(user._id), tokenHash, expiresAt)

  return queueEmailVerification(normalised, rawToken)
}

// ── Logout ────────────────────────────────────────────────────────────────────
export async function logout(accessToken: string, refreshToken?: string): Promise<void> {
  // Blacklist both tokens in Redis (fire-and-forget if Redis unavailable)
  try {
    const redis = getRedisClient()
    const pipeline = redis.pipeline()

    // Decode expiry from access token to set appropriate TTL
    const decoded = jwt.decode(accessToken) as { exp?: number } | null
    const accessTtl = decoded?.exp ? Math.max(decoded.exp - Math.floor(Date.now() / 1000), 1) : 900
    pipeline.set(`blacklist:${accessToken}`, '1', 'EX', accessTtl)

    if (refreshToken) {
      const rDecoded = jwt.decode(refreshToken) as { exp?: number } | null
      const refreshTtl = rDecoded?.exp ? Math.max(rDecoded.exp - Math.floor(Date.now() / 1000), 1) : 2592000
      pipeline.set(`blacklist:${refreshToken}`, '1', 'EX', refreshTtl)

      const verified = jwt.verify(refreshToken, getPublicKey(), {
        algorithms: ['RS256'],
      }) as { sub: string; tenantId: string; sid?: string }

      if (verified.sid) {
        await userRepository.revokeSessionById(verified.tenantId, verified.sub, verified.sid)
      }
    }

    await pipeline.exec()
  } catch {
    // Redis unavailable — token will expire naturally
  }
}

// ── Forgot Password ───────────────────────────────────────────────────────────
// Spec: Always returns success (prevents email enumeration); sends email if user exists.
// Rate limited: 3 requests per hour per email (enforced via Redis in this service).
const FORGOT_PASSWORD_RATE_LIMIT = 3
const FORGOT_PASSWORD_WINDOW_SECONDS = 60 * 60 // 1 hour
const RESET_TOKEN_TTL_SECONDS = 60 * 60         // 1 hour

export async function forgotPassword(email: string): Promise<{ devResetUrl?: string }> {
  const normalised = email.toLowerCase()

  // Per-email rate limit via Redis (skipped in development for easy testing)
  if (process.env.NODE_ENV === 'production') {
    try {
      const redis = getRedisClient()
      const key = `forgot_pw_rate:${normalised}`
      const count = await redis.incr(key)
      if (count === 1) {
        await redis.expire(key, FORGOT_PASSWORD_WINDOW_SECONDS)
      }
      if (count > FORGOT_PASSWORD_RATE_LIMIT) {
        // Return silently — do NOT leak that the limit was hit (prevents enumeration)
        return {}
      }
    } catch {
      // Redis unavailable — allow request through
    }
  }

  // Find the user (across all tenants — email is unique globally)
  const userDoc = await userRepository.findByEmailAnyTenant(normalised)

  // Always return early — regardless of whether user was found (prevents email enumeration)
  if (!userDoc) return {}

  // Generate a cryptographically secure token (64 hex chars = 32 random bytes)
  const rawToken = crypto.randomBytes(32).toString('hex')
  const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex')
  const expiresAt = new Date(Date.now() + RESET_TOKEN_TTL_SECONDS * 1000)

  await userRepository.setPasswordResetToken(String(userDoc._id), tokenHash, expiresAt)

  // Build reset URL
  const appUrl = process.env.APP_URL ?? `http://localhost:${process.env.PORT ?? 3000}`
  const resetUrl = `${appUrl}/reset-password?token=${rawToken}`

  // Queue email (fire-and-forget)
  try {
    await emailQueue.add({
      type: 'password_reset',
      to: normalised,
      subject: 'Reset your IMS V2 password',
      text: `You requested a password reset.\n\nClick the link below to set a new password. This link expires in 1 hour.\n\n${resetUrl}\n\nIf you did not request this, you can safely ignore this email.`,
      html: `<p>You requested a password reset.</p><p><a href="${resetUrl}">Reset password</a></p><p>This link expires in 1 hour.</p><p>If you did not request this, you can safely ignore this email.</p>`,
    })
  } catch {
    // Redis/queue unavailable — fall through to console log below
  }

  // Only return devResetUrl (shown in the frontend amber box) when no real
  // email transport is configured. If SMTP or SendGrid is set, the email is
  // actually delivered so we don't need the in-browser fallback link.
  const hasEmailTransport =
    !!process.env.SENDGRID_API_KEY ||
    (!!process.env.SMTP_USER && !!process.env.SMTP_PASS)

  if (process.env.NODE_ENV !== 'production' && !hasEmailTransport) {
    console.info(
      '\n' +
      '╔══════════════════════════════════════════════════════════════╗\n' +
      '║  🔑  PASSWORD RESET LINK (dev — copy into your browser)     ║\n' +
      '╚══════════════════════════════════════════════════════════════╝\n' +
      `  For: ${normalised}\n` +
      `  URL: ${resetUrl}\n` +
      '──────────────────────────────────────────────────────────────\n',
    )
    return { devResetUrl: resetUrl }
  }

  return {}
}

// ── Reset Password ────────────────────────────────────────────────────────────
// Spec: Token single-use; expires in 1 hour.
export async function resetPassword(rawToken: string, newPassword: string): Promise<void> {
  const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex')

  const userDoc = await userRepository.findByPasswordResetToken(tokenHash)
  if (!userDoc) {
    throw new AppError(400, 'INVALID_OR_EXPIRED_TOKEN', 'This reset link is invalid or has expired. Please request a new one.')
  }

  const passwordHash = await bcrypt.hash(newPassword, 12)
  await userRepository.resetPassword(String(userDoc._id), passwordHash)
}

export async function verifyInviteToken(rawToken: string, email?: string): Promise<VerifyInviteResponse> {
  const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex')
  const invitedUser = await userRepository.findInvitedUserByToken(tokenHash, email)

  if (!invitedUser) {
    throw new AppError(410, 'INVITE_EXPIRED_OR_INVALID', 'Invite token is invalid or expired.')
  }

  const tenant = await tenantRepository.findTenantById(String(invitedUser.tenantId))
  if (!tenant) {
    throw new AppError(404, 'NOT_FOUND', 'Tenant not found')
  }

  return {
    email: invitedUser.email,
    tenantName: tenant.name,
  }
}

export async function acceptInvite(
  rawToken: string,
  password: string,
  ip: string,
  userAgent: string,
  email?: string,
): Promise<{ loginResponse: LoginResponse; refreshToken: string }> {
  const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex')
  const invitedUser = await userRepository.findInvitedUserByToken(tokenHash, email)

  if (!invitedUser) {
    throw new AppError(410, 'INVITE_EXPIRED_OR_INVALID', 'Invite token is invalid or expired.')
  }

  const tenant = await tenantRepository.findTenantById(String(invitedUser.tenantId))
  if (!tenant) {
    throw new AppError(404, 'NOT_FOUND', 'Tenant not found')
  }

  const passwordHash = await bcrypt.hash(password, 12)
  await userRepository.acceptInvite(String(invitedUser._id), passwordHash)

  const features = buildFeatureMap(tenant.tier)
  const jwtPayload: JwtPayload = {
    sub: String(invitedUser._id),
    tenantId: String(invitedUser.tenantId),
    role: invitedUser.role,
    tier: tenant.tier,
    warehouseIds: invitedUser.warehouseIds,
    features,
    limits: tenant.limits,
  }

  const sessionId = crypto.randomUUID()
  const { accessToken, refreshToken } = signTokenPair(jwtPayload, sessionId)

  await userRepository.addActiveSession(
    String(invitedUser.tenantId),
    String(invitedUser._id),
    {
      sessionId,
      deviceName: deriveDeviceName(userAgent),
      ipAddress: anonymizeIp(ip),
      refreshTokenHash: hashRefreshToken(refreshToken),
      createdAt: new Date(),
      lastActiveAt: new Date(),
    },
    10,
  )

  const refreshedUser = await userRepository.findByEmail(String(invitedUser.tenantId), invitedUser.email)

  return {
    loginResponse: {
      accessToken,
      user: toAuthUser((refreshedUser ?? invitedUser) as any, tenant as any, features),
    },
    refreshToken,
  }
}

export async function getSsoMetadata(tenantSlug: string): Promise<string> {
  const tenant = await tenantRepository.findTenantBySlug(tenantSlug)
  if (!tenant) {
    throw new AppError(404, 'NOT_FOUND', 'Tenant not found')
  }

  const ssoConfig = (tenant.ssoConfig ?? {}) as Record<string, unknown>
  const protocol = String(ssoConfig.protocol ?? '')
  if (protocol !== 'saml') {
    throw new AppError(404, 'SSO_NOT_CONFIGURED', 'SAML SSO is not configured for this tenant.')
  }

  const entityId = String(
    ssoConfig.entityId ?? `https://app.stockra.com/sso/saml/${tenant.slug}`,
  )
  const acsUrl = String(
    ssoConfig.acsUrl ?? `${process.env.API_PUBLIC_BASE_URL ?? ''}/api/v2/auth/sso/callback`,
  )
  const certificate = String(ssoConfig.certificate ?? '')

  return `<?xml version="1.0" encoding="UTF-8"?>
<EntityDescriptor entityID="${entityId}" xmlns="urn:oasis:names:tc:SAML:2.0:metadata">
  <SPSSODescriptor AuthnRequestsSigned="false" WantAssertionsSigned="true" protocolSupportEnumeration="urn:oasis:names:tc:SAML:2.0:protocol">
    <AssertionConsumerService Binding="urn:oasis:names:tc:SAML:2.0:bindings:HTTP-POST" Location="${acsUrl}" index="1" />
    <KeyDescriptor use="signing">
      <KeyInfo xmlns="http://www.w3.org/2000/09/xmldsig#">
        <X509Data><X509Certificate>${certificate}</X509Certificate></X509Data>
      </KeyInfo>
    </KeyDescriptor>
  </SPSSODescriptor>
</EntityDescriptor>`
}

export async function initiateSso(
  tenantSlug: string,
): Promise<{ redirectUrl: string; provider: string; protocol: string }> {
  const tenant = await tenantRepository.findTenantBySlug(tenantSlug)
  if (!tenant) {
    throw new AppError(404, 'NOT_FOUND', 'Tenant not found')
  }

  const ssoConfig = (tenant.ssoConfig ?? {}) as Record<string, unknown>
  const ssoUrl = String(ssoConfig.ssoUrl ?? '')
  if (!ssoUrl) {
    throw new AppError(404, 'SSO_NOT_CONFIGURED', 'SSO is not configured for this tenant.')
  }

  const provider = String(ssoConfig.provider ?? 'custom')
  const protocol = String(ssoConfig.protocol ?? 'saml')
  const redirectUrl = `${ssoUrl}${ssoUrl.includes('?') ? '&' : '?'}tenantSlug=${encodeURIComponent(tenantSlug)}`

  return { redirectUrl, provider, protocol }
}

export async function handleSsoCallback(
  input: {
    tenantSlug: string
    email: string
    name: string
    ssoSubject: string
    provider?: string
  },
  ip: string,
  userAgent: string,
): Promise<{ loginResponse: SsoCallbackResponse; refreshToken: string }> {
  const tenant = await tenantRepository.findTenantBySlug(input.tenantSlug)
  if (!tenant) {
    throw new AppError(404, 'NOT_FOUND', 'Tenant not found')
  }

  const ssoConfig = (tenant.ssoConfig ?? {}) as Record<string, unknown>
  if (!ssoConfig.ssoUrl || !ssoConfig.protocol) {
    throw new AppError(403, 'SSO_NOT_CONFIGURED', 'SSO is not configured for this tenant.')
  }

  const jitProvisioning = Boolean(ssoConfig.jitProvisioning ?? false)
  const defaultRole = String(ssoConfig.defaultRole ?? 'staff')
  const provider = String(input.provider ?? ssoConfig.provider ?? 'custom')

  let userDoc = await userRepository.findByEmail(String(tenant._id), input.email)

  if (!userDoc) {
    if (!jitProvisioning) {
      throw new AppError(403, 'SSO_USER_NOT_PROVISIONED', 'Contact your admin to provision your account.')
    }

    const { firstName, lastName } = splitName(input.name)
    const created = await import('@/models/User').then(({ User }) =>
      User.create({
        tenantId: String(tenant._id),
        email: input.email.toLowerCase(),
        firstName,
        lastName,
        role: defaultRole,
        status: 'active',
        emailVerified: true,
        emailVerifiedAt: new Date(),
        warehouseIds: [],
        ssoProvider: provider,
        ssoId: input.ssoSubject,
      }),
    )
    userDoc = created.toObject() as any
  } else {
    await import('@/models/User').then(({ User }) =>
      User.updateOne(
        { _id: userDoc!._id, tenantId: tenant._id },
        {
          $set: {
            ssoProvider: provider,
            ssoId: input.ssoSubject,
            lastLoginAt: new Date(),
            lastLoginIp: anonymizeIp(ip),
          },
        },
      ),
    )
  }

  if (!userDoc) {
    throw new AppError(500, 'INTERNAL_ERROR', 'Unable to resolve SSO user')
  }

  const resolvedUser = userDoc

  const features = buildFeatureMap(tenant.tier)
  const jwtPayload: JwtPayload = {
    sub: String(resolvedUser._id),
    tenantId: String(tenant._id),
    role: resolvedUser.role,
    tier: tenant.tier,
    warehouseIds: resolvedUser.warehouseIds ?? [],
    features,
    limits: tenant.limits,
  }

  const sessionId = crypto.randomUUID()
  const { accessToken, refreshToken } = signTokenPair(jwtPayload, sessionId)

  await userRepository.addActiveSession(
    String(tenant._id),
    String(resolvedUser._id),
    {
      sessionId,
      deviceName: deriveDeviceName(userAgent),
      ipAddress: anonymizeIp(ip),
      refreshTokenHash: hashRefreshToken(refreshToken),
      createdAt: new Date(),
      lastActiveAt: new Date(),
    },
    10,
  )

  const refreshedUser = await userRepository.findByEmail(String(tenant._id), resolvedUser.email)

  return {
    loginResponse: {
      accessToken,
      user: toAuthUser((refreshedUser ?? resolvedUser) as any, tenant as any, features),
    },
    refreshToken,
  }
}

export async function setupMfa(tenantId: string, userId: string): Promise<{
  secret: string
  otpauthUrl: string
}> {
  const user = await userRepository.getUserForMfa(tenantId, userId)
  if (!user) {
    throw new AppError(404, 'NOT_FOUND', 'User not found')
  }

  const secret = authenticator.generateSecret()
  const issuer = process.env.MFA_ISSUER ?? 'IMS V2'
  const otpauthUrl = authenticator.keyuri(user.email, issuer, secret)

  await userRepository.setMfaSecret(tenantId, userId, secret)

  return { secret, otpauthUrl }
}

export async function enableMfa(tenantId: string, userId: string, token: string): Promise<void> {
  const user = await userRepository.getUserForMfa(tenantId, userId)
  if (!user) {
    throw new AppError(404, 'NOT_FOUND', 'User not found')
  }
  if (!user.mfaSecret) {
    throw new AppError(409, 'MFA_NOT_SETUP', 'MFA setup must be completed before enabling.')
  }
  if (!authenticator.check(token, user.mfaSecret)) {
    throw new AppError(400, 'INVALID_MFA_TOKEN', 'Invalid MFA token.')
  }

  await userRepository.enableMfa(tenantId, userId)
}

export async function disableMfa(
  tenantId: string,
  userId: string,
  password: string,
  token?: string,
): Promise<void> {
  const user = await userRepository.getUserForMfa(tenantId, userId)
  if (!user) {
    throw new AppError(404, 'NOT_FOUND', 'User not found')
  }

  if (!user.passwordHash) {
    throw new AppError(409, 'PASSWORD_LOGIN_DISABLED', 'Password login is not enabled for this account.')
  }

  const isPasswordValid = await bcrypt.compare(password, user.passwordHash)
  if (!isPasswordValid) {
    throw new AppError(400, 'INVALID_CREDENTIALS', 'Password is incorrect.')
  }

  if (user.mfaEnabled && user.mfaSecret && token && !authenticator.check(token, user.mfaSecret)) {
    throw new AppError(400, 'INVALID_MFA_TOKEN', 'Invalid MFA token.')
  }

  await userRepository.disableMfa(tenantId, userId)
}
