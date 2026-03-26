import { BaseRepository } from './BaseRepository'
import type { IProductForecast } from '../models'
import { ProductForecast } from '../models'

/**
 * Product Forecast Repository
 * Manages AI-generated demand forecasts (ARIMA/SARIMA)
 */
export class ProductForecastRepository extends BaseRepository<IProductForecast> {
  constructor() {
    super(ProductForecast)
  }

  /**
   * Find all forecasts for a tenant
   */
  async findByTenant(tenantId: string) {
    return this.find(tenantId)
  }

  /**
   * Get forecast for a specific product and horizon
   */
  async getForecast(tenantId: string, productId: string, horizonDays: number) {
    return this.findOne(tenantId, {
      productId,
      horizonDays,
    })
  }

  /**
   * Find all forecasts for a product (all horizons)
   */
  async findByProduct(tenantId: string, productId: string) {
    return this.find(tenantId, { productId }, {}, { status: 1, horizonDays: 1 })
  }

  /**
   * Find valid forecasts (status = 'valid')
   */
  async findValidForecasts(tenantId: string, horizonDays?: number) {
    const filter: Record<string, unknown> = { status: 'valid' }
    if (horizonDays) {
      filter.horizonDays = horizonDays
    }

    return this.find(tenantId, filter)
  }

  /**
   * Find stale forecasts that need regeneration (status = 'stale' OR createdAt > 7 days)
   */
  async findStaleForecasts(tenantId: string, horizonDays?: number) {
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)

    const filter: Record<string, unknown> = {
      $or: [{ status: 'stale' }, { generatedAt: { $lt: sevenDaysAgo } }],
    }

    if (horizonDays) {
      filter.horizonDays = horizonDays
    }

    return this.find(tenantId, filter)
  }

  /**
   * Find forecasts that failed generation (status = 'error' or 'insufficient_data')
   */
  async findFailedForecasts(tenantId: string, horizonDays?: number) {
    const filter: Record<string, unknown> = {
      status: { $in: ['error', 'insufficient_data'] },
    }

    if (horizonDays) {
      filter.horizonDays = horizonDays
    }

    return this.find(tenantId, filter)
  }

  /**
   * Get forecasts due for regeneration (every 7 days by default)
   */
  async findDueForRegeneration(tenantId: string, horizonDays?: number) {
    const now = new Date()

    const filter: Record<string, unknown> = {
      nextRegenDate: { $lte: now },
      status: { $in: ['valid', 'stale'] },
    }

    if (horizonDays) {
      filter.horizonDays = horizonDays
    }

    return this.find(tenantId, filter)
  }

  /**
   * Create new forecast
   */
  async createForecast(
    tenantId: string,
    productId: string,
    forecastData: Partial<IProductForecast>,
  ) {
    return this.create({
      tenantId,
      productId,
      ...forecastData,
    } as Partial<IProductForecast> & { tenantId: string })
  }

  /**
   * Mark forecast as stale (usually called by cron after 7 days)
   */
  async markAsStale(tenantId: string, forecastId: string) {
    return this.updateById(tenantId, forecastId, { status: 'stale' })
  }

  /**
   * Record forecast generation error
   */
  async recordError(
    tenantId: string,
    forecastId: string,
    errorCode: string,
    errorMessage: string,
  ) {
    return this.updateById(tenantId, forecastId, {
      status: 'error',
      errorCode,
      errorMessage,
    })
  }

  /**
   * Update forecast (after regeneration)
   */
  async updateForecast(
    tenantId: string,
    forecastId: string,
    updateData: Partial<IProductForecast>,
  ) {
    return this.updateById(tenantId, forecastId, {
      ...updateData,
      generatedAt: new Date(),
      nextRegenDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // +7 days
    })
  }

  /**
   * Get quality metrics (MAPE, RMSE) for all forecasts
   */
  async getQualityMetrics(tenantId: string) {
    const validForecasts = await this.find(tenantId, { status: 'valid' })

    if (validForecasts.length === 0) {
      return {
        averageMape: 0,
        averageRmse: 0,
        totalForecasts: 0,
      }
    }

    const avgMape = validForecasts.reduce((sum, f) => sum + f.mape, 0) / validForecasts.length
    const avgRmse = validForecasts.reduce((sum, f) => sum + f.rmse, 0) / validForecasts.length

    return {
      averageMape: avgMape,
      averageRmse: avgRmse,
      totalForecasts: validForecasts.length,
    }
  }

  /**
   * Count forecasts by status
   */
  async countByStatus(tenantId: string) {
    const statuses = ['valid', 'stale', 'error', 'insufficient_data']
    const counts: Record<string, number> = {}

    for (const status of statuses) {
      counts[status] = await this.count(tenantId, { status })
    }

    return counts
  }

  /**
   * Get forecast coverage (% of products with valid forecasts)
   */
  async getCoverageSummary(tenantId: string, horizonDays: number) {
    const validCount = await this.count(tenantId, {
      status: 'valid',
      horizonDays,
    })

    const totalCount = await this.count(tenantId, {
      horizonDays,
    })

    return {
      validForecasts: validCount,
      totalForecasts: totalCount,
      coveragePercent: totalCount > 0 ? (validCount / totalCount) * 100 : 0,
    }
  }
}

export const productForecastRepository = new ProductForecastRepository()
