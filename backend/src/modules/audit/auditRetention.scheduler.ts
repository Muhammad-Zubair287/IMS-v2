import { Tenant } from '@/models/Tenant'
import { auditService } from './audit.service'

const DEFAULT_INTERVAL_MS = 24 * 60 * 60 * 1000

function resolveIntervalMs(): number {
  const raw = process.env.AUDIT_RETENTION_SWEEP_INTERVAL_MS
  if (!raw) return DEFAULT_INTERVAL_MS

  const parsed = Number(raw)
  if (!Number.isFinite(parsed) || parsed < 60_000) return DEFAULT_INTERVAL_MS
  return parsed
}

async function runSweepOnce(): Promise<void> {
  const tenants = await Tenant.find(
    { deletedAt: { $exists: false } },
    { _id: 1, tier: 1 },
  ).lean()

  for (const tenant of tenants) {
    if (!tenant._id || !tenant.tier) continue

    try {
      await auditService.purgeByTierRetention(String(tenant._id), String(tenant.tier))
    } catch {
      // Continue with remaining tenants; sweep is best-effort.
    }
  }
}

export function initAuditRetentionScheduler(): void {
  const intervalMs = resolveIntervalMs()

  void runSweepOnce()

  setInterval(() => {
    void runSweepOnce()
  }, intervalMs)

  console.log(`[AuditRetention] Scheduler started (intervalMs=${intervalMs})`)
}
