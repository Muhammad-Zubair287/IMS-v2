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
