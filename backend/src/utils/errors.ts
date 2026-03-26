export class AppError extends Error {
  constructor(
    public statusCode: number,
    public code: string,
    message: string,
    public extra?: Record<string, unknown>,
  ) {
    super(message)
    this.name = 'AppError'
  }
}

export class ValidationError extends AppError {
  constructor(message: string, details?: Record<string, unknown>) {
    super(400, 'VALIDATION_ERROR', message, details ? { details } : undefined)
  }
}

export class NotFoundError extends AppError {
  constructor(resource: string) {
    super(404, 'NOT_FOUND', `${resource} not found`)
  }
}

export class ForbiddenError extends AppError {
  constructor(message = 'Insufficient permissions') {
    super(403, 'FORBIDDEN', message)
  }
}

export class FeatureLockedError extends AppError {
  constructor(feature: string, currentTier: string, requiredTier: string) {
    super(403, 'FEATURE_LOCKED', 'This feature requires a higher subscription tier.', {
      feature,
      currentTier,
      requiredTier,
    })
  }
}

export class LimitExceededError extends AppError {
  constructor(limitType: string, current: number, max: number, tier: string) {
    super(422, 'LIMIT_EXCEEDED', `${limitType} limit reached for ${tier} plan.`, {
      limitType,
      current,
      max,
    })
  }
}

export class InsufficientStockError extends AppError {
  constructor(available: number, requested: number) {
    super(422, 'INSUFFICIENT_STOCK', 'Insufficient stock for this operation.', {
      available,
      requested,
    })
  }
}

// --- IoT & Sensor Errors (Section 11) ---

export class IoTDeviceNotFoundError extends AppError {
  constructor(deviceId: string) {
    super(404, 'IOT_DEVICE_NOT_FOUND', `IoT device '${deviceId}' not found`)
  }
}

export class IoTDeviceOfflineError extends AppError {
  constructor(deviceId: string) {
    super(503, 'IOT_DEVICE_OFFLINE', `IoT device '${deviceId}' is currently offline`, {
      deviceId,
    })
  }
}

export class IoTInvalidReadingError extends AppError {
  constructor(reason: string) {
    super(400, 'IOT_INVALID_READING', `Invalid sensor reading: ${reason}`, { reason })
  }
}

export class IoTDeviceIdDuplicateError extends AppError {
  constructor(deviceId: string) {
    super(409, 'IOT_DEVICE_ID_DUPLICATE', `Device ID '${deviceId}' already exists globally`, {
      deviceId,
    })
  }
}

export class IoTAlertConfigurationError extends AppError {
  constructor(message: string) {
    super(400, 'IOT_ALERT_CONFIG_ERROR', `Alert configuration error: ${message}`)
  }
}

// --- AI Forecasting Errors (Section 12) ---

export class ForecastGenerationError extends AppError {
  constructor(productId: string, reason: string) {
    super(500, 'FORECAST_GENERATION_ERROR', 
      `Failed to generate forecast for product: ${reason}`, 
      { productId, reason })
  }
}

export class InsufficientHistoricalDataError extends AppError {
  constructor(productId: string, available: number, required: number = 30) {
    super(422, 'INSUFFICIENT_FORECAST_DATA', 
      `Product has insufficient transaction history (${available} days, need ${required} days)`, 
      { productId, available, required })
  }
}

export class ForecastJobInProgressError extends AppError {
  constructor() {
    super(409, 'FORECAST_JOB_IN_PROGRESS', 
      'A forecast generation job is already in progress. Please wait for completion.')
  }
}

export class ForecastNotFoundError extends AppError {
  constructor(productId: string, horizonDays: number) {
    super(404, 'FORECAST_NOT_FOUND', 
      `No forecast found for product (horizon: ${horizonDays} days)`, 
      { productId, horizonDays })
  }
}

export class ForecastStaleError extends AppError {
  constructor(productId: string) {
    super(410, 'FORECAST_STALE', 
      `Forecast is stale (>7 days old). Please regenerate.`, 
      { productId })
  }
}

// --- Webhook Errors (Section 13) ---

export class WebhookLimitExceededError extends AppError {
  constructor(current: number, max: number = 20) {
    super(409, 'WEBHOOK_LIMIT_EXCEEDED', 
      `Webhook limit reached (${current}/${max}). Delete some webhooks before adding new ones.`, 
      { current, max })
  }
}

export class WebhookDeliveryFailedError extends AppError {
  constructor(webhookId: string, statusCode?: number, reason?: string) {
    super(502, 'WEBHOOK_DELIVERY_FAILED', 
      `Failed to deliver webhook (${statusCode || 'unknown'}): ${reason || 'network error'}`, 
      { webhookId, statusCode, reason })
  }
}

export class WebhookInvalidUrlError extends AppError {
  constructor(url: string, reason: string) {
    super(400, 'WEBHOOK_INVALID_URL', 
      `Invalid webhook URL: ${reason}`, 
      { url, reason })
  }
}

export class WebhookAuthenticationError extends AppError {
  constructor(webhookId: string) {
    super(401, 'WEBHOOK_AUTH_FAILED', 
      `Webhook signature verification failed`, 
      { webhookId })
  }
}

export class WebhookNotFoundError extends AppError {
  constructor(webhookId: string) {
    super(404, 'WEBHOOK_NOT_FOUND', `Webhook '${webhookId}' not found`)
  }
}

// --- API Key Errors (Section 13) ---

export class ApiKeyInvalidError extends AppError {
  constructor(reason: string = 'Invalid or expired API key') {
    super(401, 'API_KEY_INVALID', reason)
  }
}

export class ApiKeyExpiredError extends AppError {
  constructor() {
    super(401, 'API_KEY_EXPIRED', 'API key has expired')
  }
}

export class ApiKeyRevokedError extends AppError {
  constructor() {
    super(401, 'API_KEY_REVOKED', 'API key has been revoked')
  }
}

export class ApiKeyInsufficientScopeError extends AppError {
  constructor(requiredScope: string, availableScopes: string[]) {
    super(403, 'API_KEY_INSUFFICIENT_SCOPE', 
      `This operation requires '${requiredScope}' scope`, 
      { requiredScope, availableScopes })
  }
}

export class ApiKeyRateLimitError extends AppError {
  constructor(limit: number, window: string) {
    super(429, 'API_KEY_RATE_LIMITED', 
      `Rate limit exceeded (${limit} requests per ${window})`, 
      { limit, window })
  }
}

export class ApiKeyNotFoundError extends AppError {
  constructor(keyId: string) {
    super(404, 'API_KEY_NOT_FOUND', `API key '${keyId}' not found`)
  }
}

export class ApiKeyIpNotAllowedError extends AppError {
  constructor(clientIp: string) {
    super(403, 'API_KEY_IP_NOT_ALLOWED', 
      `Your IP address (${clientIp}) is not authorized for this API key`)
  }
}
