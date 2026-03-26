import { forecastQueue } from '@/queues'
import { getRedisClient } from '@/config/redis'
import { Tenant } from '@/models/Tenant'
import { forecastJobRepository, productForecastRepository } from '@/repositories'
import { webhookService } from '@/modules/webhooks/webhook.service'

import { ForecastHorizonDays } from './ai.types'

const NIGHTLY_LOCK_TTL_SECONDS = 60 * 60
const SCHEDULER_POLL_INTERVAL_MS = 5 * 60 * 1000

function getDailyRunKey(date: Date): string {
  const day = date.toISOString().slice(0, 10)
  return `forecast:nightly:last-run:${day}`
}

function getTenantLockKey(tenantId: string): string {
  return `forecast:nightly:lock:${tenantId}`
}

async function acquireTenantLock(tenantId: string): Promise<boolean> {
  try {
    const redis = getRedisClient()
    const key = getTenantLockKey(tenantId)
    const result = await redis.set(key, '1', 'EX', NIGHTLY_LOCK_TTL_SECONDS, 'NX')
    return result === 'OK'
  } catch {
    // Fail open so scheduling is not blocked by Redis disruptions.
    return true
  }
}

async function releaseTenantLock(tenantId: string): Promise<void> {
  try {
    const redis = getRedisClient()
    await redis.del(getTenantLockKey(tenantId))
  } catch {
    // Best effort lock cleanup.
  }
}

async function emitHighRiskForecastWebhook(tenantId: string, horizonDays: ForecastHorizonDays): Promise<void> {
  const candidates = await productForecastRepository.findValidForecasts(tenantId, horizonDays)
  const highRisk = candidates
    .filter((forecast) => Math.max(0, 100 - forecast.mape) < 30)
    .slice(0, 25)

  if (highRisk.length === 0) {
    return
  }

  await webhookService.emitWebhookEvent(
    tenantId,
    'forecast.generated',
    {
      horizonDays,
      generatedAt: new Date().toISOString(),
      riskLevel: 'high',
      highRiskCount: highRisk.length,
      items: highRisk.map((item) => ({
        productId: String(item.productId),
        confidence: Math.max(0, 100 - item.mape),
        mape: item.mape,
      })),
    },
  )
}

export async function enqueueNightlyForecastJob(input: {
  tenantId: string
  forecastJobId: string
  horizonDays: ForecastHorizonDays
}): Promise<void> {
  await forecastQueue.add(
    'forecast:generate',
    {
      tenantId: input.tenantId,
      forecastJobId: input.forecastJobId,
      horizonDays: input.horizonDays,
      triggeredBy: 'system',
      forceRegenerate: false,
    },
    {
      removeOnComplete: true,
      attempts: 3,
      backoff: { type: 'exponential', delay: 3000 },
    },
  )
}

export async function runNightlyForecastSweep(horizonDays: ForecastHorizonDays = 30): Promise<{
  status: 'completed' | 'partial'
  queuedTenants: number
  failedTenants: number
}> {
  const tenants = await Tenant.find(
    {
      deletedAt: { $exists: false },
      tier: 'enterprise',
      status: { $in: ['trial', 'active', 'grace_period'] },
    },
    { _id: 1 },
  ).lean()

  let queuedTenants = 0
  let failedTenants = 0

  for (const tenant of tenants) {
    const tenantId = String(tenant._id)
    const lockAcquired = await acquireTenantLock(tenantId)
    if (!lockAcquired) {
      continue
    }

    try {
      const job = await forecastJobRepository.getOrCreateScheduledJob(tenantId, horizonDays)

      await enqueueNightlyForecastJob({
        tenantId,
        forecastJobId: String(job._id),
        horizonDays,
      })

      await emitHighRiskForecastWebhook(tenantId, horizonDays)
      queuedTenants += 1
    } catch (error) {
      failedTenants += 1

      const fallbackJob = await forecastJobRepository.getOrCreateScheduledJob(tenantId, horizonDays)
      await forecastJobRepository.recordError(
        tenantId,
        String(fallbackJob._id),
        'nightly-job',
        'NIGHTLY_ENQUEUE_FAILED',
        error instanceof Error ? error.message : 'Nightly forecast enqueue failed',
      )
      await forecastJobRepository.markCompleted(tenantId, String(fallbackJob._id), 'partial')
    } finally {
      await releaseTenantLock(tenantId)
    }
  }

  return {
    status: failedTenants > 0 ? 'partial' : 'completed',
    queuedTenants,
    failedTenants,
  }
}

export function initNightlyForecastScheduler(): void {
  const tick = async () => {
    const now = new Date()

    // Run once each day around 01:00 UTC.
    if (now.getUTCHours() !== 1) {
      return
    }

    try {
      const redis = getRedisClient()
      const runKey = getDailyRunKey(now)
      const alreadyRan = await redis.get(runKey)
      if (alreadyRan) {
        return
      }

      const result = await runNightlyForecastSweep(30)
      await redis.set(runKey, JSON.stringify(result), 'EX', 36 * 60 * 60)
    } catch {
      // Scheduler must not crash the process.
    }
  }

  void tick()
  setInterval(() => {
    void tick()
  }, SCHEDULER_POLL_INTERVAL_MS)

  console.log('[ForecastNightly] Scheduler started (target=01:00 UTC)')
}
