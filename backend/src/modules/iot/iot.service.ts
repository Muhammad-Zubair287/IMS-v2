import { randomUUID } from 'crypto'

import { AppError, NotFoundError } from '@/utils/errors'
import { iotAlertQueue } from '@/queues'
import { emitIoTEvent } from '@/socket/socketServer'

import { iotRepository } from './iot.repository'
import { processMqttReading } from './mqtt-worker'
import { generateRfidIdempotencyKey } from './rfid-idempotency'
import { evaluateSustainedBreach } from './threshold-engine'
import {
  AlertHistoryQuery,
  CreateDeviceInput,
  CreateEpcMappingInput,
  LatestReadingsQuery,
  ListDevicesQuery,
  ReadingsHistoryQuery,
  ReadingsQuery,
  SetDeviceIntervalInput,
  UpdateDeviceInput,
  WarehouseReadingsQuery,
} from './iot.types'

export class IoTService {
  private buildProvisionedMqttTopic(tenantId: string, warehouseId: string, deviceId: string): string {
    const normalizedWarehouse = warehouseId.trim().toLowerCase().replace(/[^a-z0-9_-]/g, '-')
    const normalizedDevice = deviceId.trim().toLowerCase().replace(/[^a-z0-9_-]/g, '-')
    return `ims/${tenantId}/warehouses/${normalizedWarehouse}/devices/${normalizedDevice}/readings`
  }

  private async provisionAwsIotResources(tenantId: string, payload: CreateDeviceInput): Promise<{
    mqttTopic: string
    certificateId: string
  }> {
    const mqttTopic = payload.mqttTopic?.trim() || this.buildProvisionedMqttTopic(
      tenantId,
      payload.warehouseId,
      payload.deviceId,
    )
    const certificateId = payload.certificateId?.trim() || `aws-iot-cert-${randomUUID()}`

    return {
      mqttTopic,
      certificateId,
    }
  }

  async listDevices(tenantId: string, query: ListDevicesQuery) {
    const filter: Record<string, unknown> = {
      deletedAt: { $exists: false },
    }

    if (query.deviceType) {
      filter.deviceType = query.deviceType
    }

    if (query.status) {
      filter.status = query.status
    }

    if (query.warehouseId) {
      filter.warehouseId = query.warehouseId
    }

    return iotRepository.listDevicesFiltered(tenantId, filter)
  }

  async getDeviceById(tenantId: string, id: string) {
    const device = await iotRepository.getDeviceById(tenantId, id)
    if (!device) {
      throw new NotFoundError('IoT device not found')
    }

    return device
  }

  async createDevice(tenantId: string, userId: string, payload: CreateDeviceInput) {
    const existing = await iotRepository.getDeviceByDeviceId(tenantId, payload.deviceId.toLowerCase())
    if (existing) {
      throw new AppError(409, 'DUPLICATE_ENTITY', 'Device ID already exists')
    }

    const provisioned = await this.provisionAwsIotResources(tenantId, payload)

    return iotRepository.createDevice({
      ...payload,
      ...provisioned,
      tenantId,
      createdBy: userId,
      status: 'active',
      alertsEnabled: payload.alertsEnabled ?? true,
      readingInterval: payload.readingInterval ?? 300,
    })
  }

  async updateDevice(tenantId: string, id: string, payload: UpdateDeviceInput) {
    const updated = await iotRepository.updateDevice(tenantId, id, payload as Record<string, unknown>)
    if (!updated) {
      throw new NotFoundError('IoT device not found')
    }

    if (payload.status) {
      emitIoTEvent(tenantId, 'iot:status_change', {
        tenantId,
        deviceId: String(updated.deviceId),
        status: payload.status,
        changedAt: new Date().toISOString(),
      })
    }

    return updated
  }

  async updateDeviceConfig(tenantId: string, id: string, payload: UpdateDeviceInput) {
    return this.updateDevice(tenantId, id, payload)
  }

  async decommissionDevice(tenantId: string, deviceId: string) {
    const updated = await iotRepository.decommissionDevice(tenantId, deviceId)
    if (!updated) {
      throw new NotFoundError('IoT device not found')
    }

    emitIoTEvent(tenantId, 'iot:status_change', {
      tenantId,
      deviceId,
      status: 'decommissioned',
      changedAt: new Date().toISOString(),
    })

    return updated
  }

  async restartDevice(tenantId: string, id: string) {
    const updated = await iotRepository.updateDevice(tenantId, id, {
      status: 'active',
      connectionStatus: 'offline',
    })

    if (!updated) {
      throw new NotFoundError('IoT device not found')
    }

    emitIoTEvent(tenantId, 'iot:status_change', {
      tenantId,
      deviceId: String(updated.deviceId),
      status: 'active',
      changedAt: new Date().toISOString(),
    })

    return {
      id,
      restarted: true,
      restartedAt: new Date().toISOString(),
    }
  }

  async setDeviceInterval(tenantId: string, id: string, payload: SetDeviceIntervalInput) {
    const updated = await iotRepository.updateDevice(tenantId, id, {
      readingInterval: payload.readingInterval,
    })

    if (!updated) {
      throw new NotFoundError('IoT device not found')
    }

    return updated
  }

  async getRecentReadings(tenantId: string, query: ReadingsQuery) {
    return iotRepository.getRecentReadings(tenantId, query.deviceId, query.limit ?? 100)
  }

  async getLatestReadings(tenantId: string, query: LatestReadingsQuery) {
    const devices = await iotRepository.listDevices(tenantId)
    const limitedDevices = devices.slice(0, query.limit ?? 50)

    const latestByDevice = await Promise.all(
      limitedDevices.map(async (device) => {
        const rows = await iotRepository.getRecentReadings(tenantId, String(device.deviceId), 1)
        return rows[0] ?? null
      }),
    )

    return latestByDevice.filter(Boolean)
  }

  async getWarehouseReadings(tenantId: string, query: WarehouseReadingsQuery) {
    const devices = await iotRepository.listDevicesByWarehouse(tenantId, query.warehouseId)

    const rows = await Promise.all(
      devices.map((device) =>
        iotRepository.getRecentReadings(
          tenantId,
          String(device.deviceId),
          Math.max(1, Math.floor((query.limit ?? 100) / Math.max(1, devices.length))),
        ),
      ),
    )

    return rows
      .flat()
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
      .slice(0, query.limit ?? 100)
  }

  async getReadingsHistory(tenantId: string, query: ReadingsHistoryQuery) {
    const from = new Date(query.from)
    const to = new Date(query.to)

    return iotRepository.getReadingsByDateRange(tenantId, query.deviceId, from, to)
  }

  async getReadingsTimeRange(tenantId: string, query: ReadingsHistoryQuery) {
    return this.getReadingsHistory(tenantId, query)
  }

  async processIotMessage(payload: {
    tenantId: string
    deviceId: string
    value: number
    unit?: string
    timestamp?: string
    sensorType?: string
    thresholdMin?: number
    thresholdMax?: number
    thresholdCount?: number
    thresholdSeconds?: number
    suppressionSeconds?: number
    sourceType?: 'mqtt' | 'api' | 'batch_import'
    sourceId?: string
    rawPayload?: Record<string, unknown>
  }) {
    await processMqttReading(payload)
    return { processed: true }
  }

  async evaluateThresholds(input: {
    tenantId: string
    deviceId: string
    sensorType?: string
    value: number
    min?: number
    max?: number
    thresholdCount: number
    thresholdSeconds: number
    suppressionSeconds: number
    now?: Date
  }) {
    return evaluateSustainedBreach(input)
  }

  async fireIoTAlert(payload: {
    tenantId: string
    deviceId: string
    value?: number
    thresholdMin?: number
    thresholdMax?: number
    breachCount?: number
    breachDurationSeconds?: number
    breachStartedAt?: string
    sensorType?: string
    severity?: 'info' | 'warning' | 'critical'
    status?: 'triggered' | 'resolved'
  }) {
    const createdAt = new Date().toISOString()
    const status = payload.status ?? 'triggered'

    await iotAlertQueue.add('iot:alert', {
      ...payload,
      status,
      createdAt,
    })

    emitIoTEvent(payload.tenantId, 'iot:alert', {
      ...payload,
      status,
      createdAt,
    })

    return { queued: true, status, createdAt }
  }

  async createEpcMapping(tenantId: string, _userId: string, payload: CreateEpcMappingInput) {
    const existing = await iotRepository.getEpcMapping(tenantId, payload.epc)
    if (existing) {
      throw new AppError(409, 'DUPLICATE_ENTITY', 'EPC mapping already exists')
    }

    return iotRepository.createEpcMapping({
      tenantId,
      ...payload,
      epc: payload.epc.toUpperCase(),
      createdBy: _userId,
    })
  }

  async getEpcMapping(tenantId: string, epc: string) {
    const mapping = await iotRepository.getEpcMapping(tenantId, epc)

    if (!mapping) {
      throw new NotFoundError('EPC mapping')
    }

    return mapping
  }

  async deleteEpcMapping(tenantId: string, epc: string) {
    const deleted = await iotRepository.deleteEpcMapping(tenantId, epc)
    if (!deleted) {
      throw new NotFoundError('EPC mapping')
    }

    return {
      epc: epc.toUpperCase(),
      deleted: true,
    }
  }

  async listUnmappedRfid(_tenantId: string) {
    // Unmapped EPCs require live RFID scan ingestion pipeline and staging table.
    // Return empty list until scan ingestion is implemented.
    return []
  }

  async mapUnmappedRfid(tenantId: string, userId: string, payload: CreateEpcMappingInput) {
    return this.createEpcMapping(tenantId, userId, payload)
  }

  async processRfidScan(
    tenantId: string,
    userId: string,
    payload: { epc: string; warehouseId: string; scannedAt?: string },
  ) {
    const mapping = await iotRepository.getEpcMapping(tenantId, payload.epc)
    if (!mapping) {
      throw new NotFoundError('EPC mapping')
    }

    const idempotencyKey = generateRfidIdempotencyKey({
      tenantId,
      warehouseId: payload.warehouseId,
      epc: payload.epc,
      scanTimestamp: payload.scannedAt ?? new Date().toISOString(),
    })

    const scannedAt = payload.scannedAt ?? new Date().toISOString()

    emitIoTEvent(tenantId, 'iot:rfid_scan', {
      tenantId,
      epc: payload.epc,
      productId: String(mapping.productId),
      warehouseId: payload.warehouseId,
      scannedBy: userId,
      scannedAt,
    })

    return {
      processed: true,
      idempotencyKey,
      tenantId,
      productId: String(mapping.productId),
      warehouseId: payload.warehouseId,
      scannedBy: userId,
      scannedAt,
    }
  }

  async listAllMappings(tenantId: string) {
    return iotRepository.listEpcMappings(tenantId)
  }

  async listAlerts(tenantId: string) {
    const breaches = await iotRepository.getActiveBreaches(tenantId)

    return breaches.map((breach) => ({
      id: `${breach.deviceId}:${new Date(breach.timestamp).toISOString()}`,
      deviceId: breach.deviceId,
      timestamp: new Date(breach.timestamp).toISOString(),
      value: breach.value,
      breachStartedAt: breach.breachStartedAt,
      breachDurationSeconds: breach.breachDurationSeconds,
    }))
  }

  async listAlertHistory(tenantId: string, query: AlertHistoryQuery) {
    const devices = await iotRepository.listDevices(tenantId)
    const perDeviceLimit = Math.max(1, Math.floor((query.limit ?? 100) / Math.max(1, devices.length)))

    const anomalies = await Promise.all(
      devices.map((device) =>
        iotRepository.getDeviceAnomalies(tenantId, String(device.deviceId), perDeviceLimit),
      ),
    )

    return anomalies
      .flat()
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
      .slice(0, query.limit ?? 100)
  }

  async acknowledgeAlert(_tenantId: string, alertId: string, note?: string) {
    return {
      id: alertId,
      acknowledged: true,
      note,
      acknowledgedAt: new Date().toISOString(),
    }
  }
}

export const iotService = new IoTService()
