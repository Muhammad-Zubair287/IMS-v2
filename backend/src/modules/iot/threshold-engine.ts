import { getRedisClient } from '@/config/redis'

export interface ThresholdEvaluationInput {
  value: number
  min?: number
  max?: number
}

export interface ThresholdEvaluationResult {
  isInRange: boolean
  isOutOfRange: boolean
}

export interface SustainedBreachInput extends ThresholdEvaluationInput {
  tenantId: string
  deviceId: string
  sensorType?: string
  thresholdCount: number
  thresholdSeconds: number
  suppressionSeconds: number
  now?: Date
}

export interface SustainedBreachResult extends ThresholdEvaluationResult {
  breachCount: number
  breachDurationSeconds: number
  breachStartedAt?: string
  shouldAlert: boolean
  breachCleared: boolean
}

export function evaluateThresholds(input: ThresholdEvaluationInput): ThresholdEvaluationResult {
  const below = typeof input.min === 'number' && input.value < input.min
  const above = typeof input.max === 'number' && input.value > input.max
  const outOfRange = below || above

  return {
    isInRange: !outOfRange,
    isOutOfRange: outOfRange,
  }
}

function buildStateKey(input: SustainedBreachInput): string {
  return `iot:breach:state:${input.tenantId}:${input.deviceId}:${input.sensorType ?? 'default'}`
}

function buildSuppressKey(input: SustainedBreachInput): string {
  return `iot:breach:suppress:${input.tenantId}:${input.deviceId}:${input.sensorType ?? 'default'}`
}

export async function evaluateSustainedBreach(input: SustainedBreachInput): Promise<SustainedBreachResult> {
  const base = evaluateThresholds(input)
  const now = input.now ?? new Date()

  let redisAvailable = true
  let redis
  try {
    redis = getRedisClient()
  } catch {
    redisAvailable = false
  }

  if (!redisAvailable || !redis) {
    return {
      ...base,
      breachCount: base.isOutOfRange ? 1 : 0,
      breachDurationSeconds: 0,
      breachStartedAt: base.isOutOfRange ? now.toISOString() : undefined,
      shouldAlert: false,
      breachCleared: !base.isOutOfRange,
    }
  }

  const stateKey = buildStateKey(input)
  const suppressKey = buildSuppressKey(input)

  if (base.isInRange) {
    const priorState = await redis.hgetall(stateKey)
    const hadBreach = Object.keys(priorState).length > 0
    await redis.del(stateKey)

    return {
      ...base,
      breachCount: 0,
      breachDurationSeconds: 0,
      breachStartedAt: undefined,
      shouldAlert: false,
      breachCleared: hadBreach,
    }
  }

  const prior = await redis.hgetall(stateKey)
  const priorCount = Number(prior.count ?? 0)
  const breachCount = priorCount + 1
  const firstTs = prior.firstTs ?? now.toISOString()
  const breachDurationSeconds = Math.max(
    0,
    Math.floor((now.getTime() - new Date(firstTs).getTime()) / 1000),
  )

  await redis.hset(stateKey, {
    count: String(breachCount),
    firstTs,
    lastTs: now.toISOString(),
    lastValue: String(input.value),
  })

  // Keep state around long enough to evaluate sustained periods even with sparse readings.
  await redis.expire(stateKey, Math.max(input.thresholdSeconds * 2, 600))

  const meetsCount = breachCount >= input.thresholdCount
  const meetsDuration = breachDurationSeconds >= input.thresholdSeconds
  const suppressed = (await redis.exists(suppressKey)) === 1

  const shouldAlert = meetsCount && meetsDuration && !suppressed
  if (shouldAlert) {
    await redis.set(suppressKey, '1', 'EX', Math.max(input.suppressionSeconds, 60))
  }

  return {
    ...base,
    breachCount,
    breachDurationSeconds,
    breachStartedAt: firstTs,
    shouldAlert,
    breachCleared: false,
  }
}
