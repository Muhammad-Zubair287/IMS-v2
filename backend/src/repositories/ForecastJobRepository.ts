import { BaseRepository } from './BaseRepository'
import type { IForecastJob } from '../models'
import { ForecastJob } from '../models'

/**
 * Forecast Job Repository
 * Tracks forecast generation jobs (scheduled, manual, on-demand)
 */
export class ForecastJobRepository extends BaseRepository<IForecastJob> {
  constructor() {
    super(ForecastJob)
  }

  /**
   * Find all jobs for a tenant
   */
  async findByTenant(tenantId: string) {
    return this.find(tenantId, {}, { sort: { createdAt: -1 } })
  }

  /**
   * Find jobs in progress (for monitoring/cancellation)
   */
  async findInProgress(tenantId: string) {
    return this.find(tenantId, { status: 'in_progress' })
  }

  /**
   * Find recently completed jobs (for statistics)
   */
  async findRecentlyCompleted(tenantId: string, limit: number = 10) {
    return this.find(
      tenantId,
      { status: 'completed' },
      { limit, sort: { completedAt: -1 } },
    )
  }

  /**
   * Find jobs by trigger type
   */
  async findByTrigger(tenantId: string, triggerType: 'scheduled' | 'manual' | 'on_demand') {
    return this.find(
      tenantId,
      { triggerType },
      { sort: { createdAt: -1 } },
    )
  }

  /**
   * Find failed jobs (for retry/alerting)
   */
  async findFailedJobs(tenantId: string) {
    return this.find(tenantId, {
      status: { $in: ['failed', 'cancelled', 'partial'] },
    })
  }

  /**
   * Get or create a pending scheduled job for a horizon
   */
  async getOrCreateScheduledJob(tenantId: string, horizonDays: number) {
    const existing = await this.findOne(tenantId, {
      triggerType: 'scheduled',
      horizonDays,
      status: 'pending',
    })

    if (existing) return existing

    return this.create({
      tenantId,
      horizonDays,
      triggerType: 'scheduled',
      status: 'pending',
      totalProducts: 0,
      processedCount: 0,
      failedCount: 0,
      skippedCount: 0,
      triggeredBy: 'system',
    } as Partial<IForecastJob> & { tenantId: string })
  }

  /**
   * Create a manual forecast job (user-initiated)
   */
  async createManualJob(
    tenantId: string,
    horizonDays: number,
    userId: string,
    productIds?: string[],
    warehouseId?: string,
  ) {
    return this.create({
      tenantId,
      horizonDays,
      triggerType: 'manual',
      status: 'pending',
      productIds,
      warehouseId,
      forceRegenerate: true,
      totalProducts: 0,
      processedCount: 0,
      failedCount: 0,
      skippedCount: 0,
      triggeredBy: userId,
    } as Partial<IForecastJob> & { tenantId: string })
  }

  /**
   * Update job status to in-progress
   */
  async markInProgress(tenantId: string, jobId: string) {
    return this.updateById(tenantId, jobId, {
      status: 'in_progress',
      startedAt: new Date(),
    })
  }

  /**
   * Update job progress
   */
  async updateProgress(
    tenantId: string,
    jobId: string,
    processedCount: number,
    failedCount: number,
    skippedCount: number,
  ) {
    return this.updateById(tenantId, jobId, {
      processedCount,
      failedCount,
      skippedCount,
    })
  }

  /**
   * Record job completion
   */
  async markCompleted(
    tenantId: string,
    jobId: string,
    finalStatus: 'completed' | 'partial' = 'completed',
    metrics?: { averageMape?: number; totalTrainingPoints?: number; averageDataPoints?: number },
  ) {
    const now = new Date()
    const job = await this.findById(tenantId, jobId)

    return this.updateById(tenantId, jobId, {
      status: finalStatus,
      completedAt: now,
      durationSeconds: job && job.startedAt ? 
        Math.round((now.getTime() - job.startedAt.getTime()) / 1000) : 
        undefined,
      ...(metrics || {}),
    })
  }

  /**
   * Record job error
   */
  async markFailed(tenantId: string, jobId: string) {
    const now = new Date()
    const job = await this.findById(tenantId, jobId)

    return this.updateById(tenantId, jobId, {
      status: 'failed',
      completedAt: now,
      durationSeconds: job && job.startedAt ? 
        Math.round((now.getTime() - job.startedAt.getTime()) / 1000) : 
        undefined,
    })
  }

  /**
   * Add error record for failed product
   */
  async recordError(
    tenantId: string,
    jobId: string,
    productId: string,
    errorCode: string,
    errorMessage: string,
  ) {
    const job = await this.findById(tenantId, jobId)

    if (!job) return null

    const newErrors = [...(job.jobErrors || []), { productId, errorCode, errorMessage }]

    return this.updateById(tenantId, jobId, {
      jobErrors: newErrors,
    })
  }

  /**
   * Get job summary statistics
   */
  async getJobSummary(tenantId: string) {
    const jobs = await this.find(tenantId)

    const completed = jobs.filter((j) => j.status === 'completed').length
    const failed = jobs.filter((j) => j.status === 'failed').length
    const inProgress = jobs.filter((j) => j.status === 'in_progress').length

    const avgDuration = jobs
      .filter((j) => j.durationSeconds)
      .reduce((sum, j) => sum + (j.durationSeconds || 0), 0) / Math.max(completed, 1)

    return {
      totalJobs: jobs.length,
      completedJobs: completed,
      failedJobs: failed,
      inProgressJobs: inProgress,
      pendingJobs: jobs.filter((j) => j.status === 'pending').length,
      averageDurationSeconds: avgDuration,
    }
  }

  /**
   * Get job history (last N jobs)
   */
  async getHistory(tenantId: string, limit: number = 50, skip: number = 0) {
    return this.find(
      tenantId,
      {},
      { limit, skip, sort: { createdAt: -1 } },
      {
        _id: 1,
        status: 1,
        triggerType: 1,
        horizonDays: 1,
        processedCount: 1,
        failedCount: 1,
        durationSeconds: 1,
        createdAt: 1,
      },
    )
  }
}

export const forecastJobRepository = new ForecastJobRepository()
