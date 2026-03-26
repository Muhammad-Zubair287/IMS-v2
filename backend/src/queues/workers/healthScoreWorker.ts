import Bull from 'bull'
import { Tenant } from '@/models/Tenant'
import { User } from '@/models/User'
import { Transaction } from '@/models/Transaction'
import { Product } from '@/models/Product'
import { Warehouse } from '@/models/Warehouse'

const NIGHTLY_HEALTH_SCORE_JOB = 'health-score-nightly'

interface HealthComputation {
  healthScore: number
  churnRisk: number
  churnRiskFactors: string[]
}

function clampScore(value: number): number {
  return Math.min(100, Math.max(0, Math.round(value)))
}

async function computeTenantHealth(tenantId: string): Promise<HealthComputation> {
  const now = new Date()
  const last30Days = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)

  const [transactionCount, userCount, productCount, warehouseCount] = await Promise.all([
    Transaction.countDocuments({ tenantId, createdAt: { $gte: last30Days } }),
    User.countDocuments({ tenantId, isActive: true }),
    Product.countDocuments({ tenantId }),
    Warehouse.countDocuments({ tenantId, isActive: true }),
  ])

  let deductions = 0
  const factors: string[] = []

  if (transactionCount === 0) {
    deductions += 40
    factors.push('no_recent_activity')
  } else if (transactionCount < 20) {
    deductions += 20
    factors.push('low_activity')
  }

  if (userCount <= 1) {
    deductions += 15
    factors.push('low_team_adoption')
  }

  if (productCount < 10) {
    deductions += 15
    factors.push('low_inventory_adoption')
  }

  if (warehouseCount === 0) {
    deductions += 10
    factors.push('no_active_warehouse')
  }

  const healthScore = clampScore(100 - deductions)
  const churnRisk = clampScore(100 - healthScore)

  return {
    healthScore,
    churnRisk,
    churnRiskFactors: factors,
  }
}

export function initHealthScoreWorker(queue: Bull.Queue): void {
  queue.process(NIGHTLY_HEALTH_SCORE_JOB, async () => {
    const tenants = await Tenant.find({ status: { $in: ['active', 'trial', 'grace_period'] } })
      .select('_id')
      .lean()

    for (const tenant of tenants) {
      const tenantId = String(tenant._id)
      const result = await computeTenantHealth(tenantId)
      await Tenant.updateOne(
        { _id: tenant._id },
        {
          $set: {
            healthScore: result.healthScore,
            churnRisk: result.churnRisk,
            churnRiskFactors: result.churnRiskFactors,
          },
        },
      )
    }
  })

  queue
    .add(
      NIGHTLY_HEALTH_SCORE_JOB,
      {},
      {
        repeat: { cron: '0 2 * * *' },
        removeOnComplete: true,
      },
    )
    .catch((error: unknown) => {
      console.error('[Queues] Failed to schedule health score job', error)
    })
}
