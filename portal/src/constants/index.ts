export const TENANT_STATUSES = {
  TRIAL: 'trial',
  ACTIVE: 'active',
  GRACE_PERIOD: 'grace_period',
  SUSPENDED: 'suspended',
  PENDING_DOWNGRADE: 'pending_downgrade',
  PENDING_TERMINATION: 'pending_termination',
  TERMINATED: 'terminated',
} as const

export const TIERS = {
  STARTER: 'starter',
  GROWTH: 'growth',
  ENTERPRISE: 'enterprise',
} as const

export const STATUS_COLORS: Record<string, string> = {
  trial: 'bg-blue-100 text-blue-700',
  active: 'bg-green-100 text-green-700',
  grace_period: 'bg-yellow-100 text-yellow-700',
  suspended: 'bg-red-100 text-red-700',
  pending_downgrade: 'bg-orange-100 text-orange-700',
  pending_termination: 'bg-red-200 text-red-800',
  terminated: 'bg-gray-100 text-gray-500',
}

export const TIER_COLORS: Record<string, string> = {
  starter: 'bg-gray-100 text-gray-700',
  growth: 'bg-accent-light text-accent',
  enterprise: 'bg-amber-100 text-amber-700',
}

export const HEALTH_COLORS: Record<string, string> = {
  healthy: 'text-green-600',
  degraded: 'text-amber-600',
  down: 'text-red-600',
}

export const HEALTH_BG: Record<string, string> = {
  healthy: 'bg-green-50 border-green-200',
  degraded: 'bg-amber-50 border-amber-200',
  down: 'bg-red-50 border-red-200',
}

export * from './platform'
export * from './endpoints'
