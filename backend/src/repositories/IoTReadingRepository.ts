import { BaseRepository } from './BaseRepository'
import type { IIoTReading } from '../models'
import { IoTReading } from '../models'

/**
 * IoT Reading Repository
 * Handles Time Series queries for sensor readings
 * Note: MongoDB Time Series collections have limited query support compared to regular collections
 */
export class IoTReadingRepository extends BaseRepository<IIoTReading> {
  constructor() {
    super(IoTReading)
  }

  /**
   * Get recent readings for a device
   * Limited to last N readings (for performance with time series)
   */
  async getRecentReadings(
    tenantId: string,
    deviceId: string,
    limit: number = 100,
  ): Promise<IIoTReading[]> {
    return this.find(
      tenantId,
      { deviceId },
      { limit, sort: { timestamp: -1 } },
    )
  }

  /**
   * Get readings within a time range for a device
   */
  async getReadingsByDateRange(
    tenantId: string,
    deviceId: string,
    startDate: Date,
    endDate: Date,
  ): Promise<IIoTReading[]> {
    return this.find(tenantId, {
      deviceId,
      timestamp: {
        $gte: startDate,
        $lte: endDate,
      },
    })
  }

  /**
   * Get all readings for a device (use with caution — potentially huge result set)
   */
  async getAllReadings(tenantId: string, deviceId: string) {
    return this.find(
      tenantId,
      { deviceId },
      { sort: { timestamp: -1 } },
    )
  }

  /**
   * Find anomalies for a device (readings marked as out of range)
   */
  async findAnomalies(tenantId: string, deviceId: string, limit: number = 50) {
    return this.find(
      tenantId,
      {
        deviceId,
        isOutOfRange: true,
      },
      { limit, sort: { timestamp: -1 } },
    )
  }

  /**
   * Get average reading over time period
   * Note: This is a simplified aggregation; for complex analysis use aggregation pipeline
   */
  async getAverageReading(
    tenantId: string,
    deviceId: string,
    startDate: Date,
    endDate: Date,
  ): Promise<number | null> {
    const readings = await this.getReadingsByDateRange(
      tenantId,
      deviceId,
      startDate,
      endDate,
    )

    if (readings.length === 0) return null

    const sum = readings.reduce((acc, r) => acc + r.value, 0)
    return sum / readings.length
  }

  /**
   * Get min/max readings over time period
   */
  async getMinMaxReadings(
    tenantId: string,
    deviceId: string,
    startDate: Date,
    endDate: Date,
  ) {
    const readings = await this.getReadingsByDateRange(
      tenantId,
      deviceId,
      startDate,
      endDate,
    )

    if (readings.length === 0) {
      return { min: null, max: null }
    }

    const values = readings.map((r) => r.value)
    return {
      min: Math.min(...values),
      max: Math.max(...values),
    }
  }

  /**
   * Record a new reading (called by MQTT → SQS → worker)
   */
  async recordReading(
    tenantId: string,
    deviceId: string,
    reading: Partial<IIoTReading>,
  ) {
    return this.create({
      ...reading,
      tenantId,
      deviceId,
    } as Partial<IIoTReading> & { tenantId: string; deviceId: string })
  }

  /**
   * Find readings with active breach (for alert detection)
   */
  async findActiveBreaches(tenantId: string) {
    return this.find(
      tenantId,
      {
        breachStartedAt: { $exists: true, $ne: null },
        isOutOfRange: true,
      },
      { sort: { breachStartedAt: 1 } },
      {
        deviceId: 1,
        timestamp: 1,
        value: 1,
        breachStartedAt: 1,
        breachDurationSeconds: 1,
      },
    )
  }

  /**
   * Get reading frequency metrics for device health
   */
  async getReadingFrequency(
    tenantId: string,
    deviceId: string,
    hoursBack: number = 24,
  ) {
    const since = new Date(Date.now() - hoursBack * 60 * 60 * 1000)

    const readings = await this.find(
      tenantId,
      {
        deviceId,
        timestamp: { $gte: since },
      },
      {},
      { timestamp: 1 },
    )

    return {
      totalReadingsLastHours: readings.length,
      expectedReadings: hoursBack * (60 / 5), // assuming 5-minute interval
      frequency: hoursBack > 0 ? readings.length / hoursBack : 0,
    }
  }

  /**
   * Cleanup old readings (called by cron, Time Series TTL handles automatic deletion)
   */
  async cleanupOldReadings(tenantId: string, daysOld: number = 90) {
    const cutoffDate = new Date(Date.now() - daysOld * 24 * 60 * 60 * 1000)

    const result = await this.model.deleteMany({
      tenantId,
      timestamp: { $lt: cutoffDate },
    })

    return result.deletedCount
  }
}

export const iotReadingRepository = new IoTReadingRepository()
