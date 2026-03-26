/**
 * Error handling utility for API responses.
 * Converts backend error envelopes to user-friendly messages.
 * Used by axios interceptors and React Query error handlers.
 */

import type { ApiError } from '@/types/api.types'

export interface FormattedError {
  message: string
  code: string
  field?: string
  isFeatureLocked: boolean
  requiredTier?: string
  currentTier?: string
  upgradeUrl?: string
}

/**
 * Parse an API error response and return a user-friendly message.
 * Handles feature-locked errors, validation errors, and generic errors.
 */
export function handleApiError(error: unknown): FormattedError {
  // Handle axios error or network error
  if (error && typeof error === 'object' && 'response' in error) {
    const axiosError = error as { response?: { data: unknown } }
    const data = axiosError.response?.data

    if (data && typeof data === 'object' && 'error' in data) {
      const apiError = data as ApiError
      return formatApiError(apiError)
    }
  }

  // Handle direct API error object
  if (error && typeof error === 'object' && 'error' in error) {
    return formatApiError(error as ApiError)
  }

  // Unknown error
  return {
    message: 'An unexpected error occurred. Please try again.',
    code: 'UNKNOWN_ERROR',
    isFeatureLocked: false,
  }
}

/**
 * Format an ApiError response into a user-friendly message.
 */
function formatApiError(error: ApiError): FormattedError {
  const { code, message, field, currentTier, requiredTier, upgradeUrl } = error.error

  const isFeatureLocked = code === 'FEATURE_LOCKED'

  return {
    message,
    code,
    field,
    isFeatureLocked,
    requiredTier,
    currentTier,
    upgradeUrl,
  }
}

/**
 * Human-readable error code-to-message mapping for common errors.
 * Fallback when backend doesn't provide custom message.
 */
export const ERROR_MESSAGES: Record<string, string> = {
  UNAUTHORIZED: 'Your session has expired. Please log in again.',
  FORBIDDEN: "You don't have permission to access this resource.",
  FEATURE_LOCKED:
    'This feature is not available in your subscription. Upgrade to unlock it.',
  NOT_FOUND: 'The resource you requested does not exist.',
  VALIDATION_ERROR: 'Please check your input and try again.',
  DUPLICATE_ENTITY: 'This resource already exists.',
  RATE_LIMITED: 'Too many requests. Please try again later.',
  INTERNAL_ERROR: 'Something went wrong on our end. Please try again.',
}

/**
 * Get user-friendly error message from error code.
 * Used for toast notifications and UI display.
 */
export function getErrorMessage(code: string, customMessage?: string): string {
  if (customMessage) return customMessage
  return ERROR_MESSAGES[code] ?? ERROR_MESSAGES.INTERNAL_ERROR
}

/**
 * Check if an error is a validation error with field-level details.
 */
export function isValidationError(error: FormattedError): boolean {
  return error.code === 'VALIDATION_ERROR' && !!error.field
}

/**
 * Extract field-level validation errors from a generic error.
 * Backend returns: { code: 'VALIDATION_ERROR', field: 'email', details: {...} }
 */
export function getFieldErrors(
  error: FormattedError,
): Record<string, string> {
  if (error.code !== 'VALIDATION_ERROR' || !error.field) return {}

  // If error.details is available, map it; otherwise return field-level error
  return {
    [error.field]: error.message,
  }
}
