import { BaseRepository } from './BaseRepository'
import type { IIoTDevice } from '../models'
import { IoTDevice } from '../models'

/**
 * IoT Device Repository
 * Manages IoT device configuration, status, and queries for monitoring/alerts
 */
export class IoTDeviceRepository extends BaseRepository<IIoTDevice> {
  constructor() {
    super(IoTDevice)
  }

  /**
   * Find all devices for a tenant that are not deleted
   */
  async findByTenant(tenantId: string) {
    return this.find(tenantId, { deletedAt: { $exists: false } })
  }

  /**
   * Find devices in a specific warehouse
   */
  async findByWarehouse(tenantId: string, warehouseId: string) {
    return this.find(tenantId, {
      warehouseId,
      deletedAt: { $exists: false },
    })
  }

  /**
   * Find online devices (for real-time monitoring dashboard)
   */
  async findOnlineDevices(tenantId: string) {
    return this.find(tenantId, {
      connectionStatus: 'online',
      deletedAt: { $exists: false },
    })
  }

  /**
   * Find offline devices (for alerting, troubleshooting)
   */
  async findOfflineDevices(tenantId: string) {
    return this.find(tenantId, {
      connectionStatus: 'offline',
      deletedAt: { $exists: false },
    })
  }

  /**
   * Find devices by type (e.g., all RFID readers, all temperature sensors)
   */
  async findByType(tenantId: string, deviceType: string) {
    return this.find(tenantId, {
      deviceType,
      deletedAt: { $exists: false },
    })
  }

  /**
   * Find devices with alerts enabled (for breach detection worker)
   */
  async findAlertsEnabled(tenantId: string) {
    return this.find(
      tenantId,
      {
        alertsEnabled: true,
        status: 'active',
        deletedAt: { $exists: false },
      },
      {},
      {
        _id: 1,
        deviceId: 1,
        name: 1,
        readingThresholdMin: 1,
        readingThresholdMax: 1,
        breachThresholdCount: 1,
        breachThresholdSeconds: 1,
        alertRecipients: 1,
      },
    )
  }

  /**
   * Find by unique deviceId (global across all tenants)
   */
  async findByDeviceId(deviceId: string) {
    return this.model.findOne({ deviceId }).lean() as Promise<IIoTDevice | null>
  }

  /**
   * Check if deviceId is unique (for creation validation)
   */
  async isDeviceIdUnique(deviceId: string): Promise<boolean> {
    const existing = await this.model.countDocuments({ deviceId })
    return existing === 0
  }

  /**
   * Update device connection status
   */
  async updateConnectionStatus(
    tenantId: string,
    deviceId: string,
    status: 'online' | 'offline' | 'error',
    lastConnectedAt?: Date,
  ) {
    const device = await this.findOne(tenantId, { deviceId })
    if (!device) return null

    const update: Record<string, unknown> = {
      connectionStatus: status,
    }

    if (status === 'online') {
      update.lastConnectedAt = lastConnectedAt || new Date()
    } else {
      update.lastDisconnectedAt = new Date()
    }

    return this.updateById(tenantId, String(device._id), { $set: update })
  }

  /**
   * Record a new reading (increments reading count, updates average)
   */
  async recordReading(
    tenantId: string,
    deviceId: string,
    value: number,
  ) {
    const device = await this.findOne(tenantId, { deviceId })
    if (!device) return null

    return this.updateById(tenantId, String(device._id), {
      $inc: { totalReadings: 1 },
      $set: {
        lastReadingAt: new Date(),
        lastReadingValue: value,
      },
      // Note: Moving average calculation is better done at service layer
      // as it requires fetching current values
    })
  }

  /**
   * Find devices in a specific zone/location (warehouse management)
   */
  async findByZone(tenantId: string, zone: string) {
    return this.find(tenantId, {
      zone,
      deletedAt: { $exists: false },
    })
  }

  /**
   * Get device status summary for dashboard
   */
  async getStatusSummary(tenantId: string) {
    const devices = await this.find(tenantId, { deletedAt: { $exists: false } })

    return {
      total: devices.length,
      online: devices.filter((d) => d.connectionStatus === 'online').length,
      offline: devices.filter((d) => d.connectionStatus === 'offline').length,
      error: devices.filter((d) => d.connectionStatus === 'error').length,
      byType: devices.reduce(
        (acc, d) => {
          acc[d.deviceType] = (acc[d.deviceType] || 0) + 1
          return acc
        },
        {} as Record<string, number>,
      ),
    }
  }

  /**
   * Decommission a device (soft delete)
   */
  async decommissionDevice(tenantId: string, deviceId: string) {
    const device = await this.findOne(tenantId, { deviceId })
    if (!device) return null

    return this.updateById(tenantId, String(device._id), {
      status: 'decommissioned',
      deletedAt: new Date(),
    })
  }

  /**
   * Find recently inactive devices (potential issues)
   */
  async findInactiveDevices(tenantId: string, hoursThreshold: number = 24) {
    const cutoffTime = new Date(Date.now() - hoursThreshold * 60 * 60 * 1000)

    return this.find(tenantId, {
      status: 'active',
      connectionStatus: 'offline',
      lastDisconnectedAt: { $lt: cutoffTime },
      deletedAt: { $exists: false },
    })
  }
}

export const iotDeviceRepository = new IoTDeviceRepository()
