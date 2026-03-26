import { iotAlertQueue } from '@/queues'
import { iotDeviceRepository, iotReadingRepository } from '@/repositories'
import { emitIoTEvent } from '@/socket/socketServer'

import { evaluateSustainedBreach } from './threshold-engine'

export interface MqttReadingPayload {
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
}

export async function processMqttReading(payload: MqttReadingPayload): Promise<void> {
  const device = await iotDeviceRepository.findOne(payload.tenantId, {
    deviceId: payload.deviceId,
    deletedAt: { $exists: false },
  })

  if (!device) {
    throw new Error(`IoT device not found: ${payload.deviceId}`)
  }

  if (device.status === 'decommissioned') {
    return
  }

  const timestamp = payload.timestamp ? new Date(payload.timestamp) : new Date()
  const thresholdResult = await evaluateSustainedBreach({
    tenantId: payload.tenantId,
    deviceId: payload.deviceId,
    sensorType: payload.sensorType,
    value: payload.value,
    min: payload.thresholdMin ?? device.readingThresholdMin,
    max: payload.thresholdMax ?? device.readingThresholdMax,
    thresholdCount: payload.thresholdCount ?? device.breachThresholdCount ?? 3,
    thresholdSeconds: payload.thresholdSeconds ?? device.breachThresholdSeconds ?? 300,
    suppressionSeconds: payload.suppressionSeconds ?? 3600,
    now: timestamp,
  })

  await iotReadingRepository.recordReading(payload.tenantId, payload.deviceId, {
    timestamp,
    metadata: {
      tenantId: payload.tenantId,
      deviceId: payload.deviceId,
      warehouseId: device.warehouseId,
      sensorModel: device.sensorModel,
    },
    value: payload.value,
    unit: payload.unit ?? device.readingUnit,
    isAnomaly: thresholdResult.isOutOfRange,
    isInRange: thresholdResult.isInRange,
    isOutOfRange: thresholdResult.isOutOfRange,
    breachStartedAt: thresholdResult.breachStartedAt ? new Date(thresholdResult.breachStartedAt) : undefined,
    breachDurationSeconds: thresholdResult.breachDurationSeconds,
    breachCount: thresholdResult.breachCount,
    sourceType: payload.sourceType ?? 'mqtt',
    sourceId: payload.sourceId,
    rawPayload: payload.rawPayload,
  })

  await iotDeviceRepository.recordReading(payload.tenantId, payload.deviceId, payload.value)

  emitIoTEvent(payload.tenantId, 'iot:reading', {
    tenantId: payload.tenantId,
    deviceId: payload.deviceId,
    value: payload.value,
    unit: payload.unit ?? device.readingUnit,
    sensorType: payload.sensorType,
    timestamp: timestamp.toISOString(),
    isOutOfRange: thresholdResult.isOutOfRange,
    breachCount: thresholdResult.breachCount,
    breachDurationSeconds: thresholdResult.breachDurationSeconds,
  })

  if (thresholdResult.shouldAlert && device.alertsEnabled) {
    await iotAlertQueue.add('iot:alert', {
      tenantId: payload.tenantId,
      deviceId: payload.deviceId,
      value: payload.value,
      thresholdMin: payload.thresholdMin ?? device.readingThresholdMin,
      thresholdMax: payload.thresholdMax ?? device.readingThresholdMax,
      breachCount: thresholdResult.breachCount,
      breachDurationSeconds: thresholdResult.breachDurationSeconds,
      breachStartedAt: thresholdResult.breachStartedAt,
      createdAt: timestamp.toISOString(),
    })
  }

  if (thresholdResult.breachCleared) {
    await iotAlertQueue.add('iot:alert', {
      tenantId: payload.tenantId,
      deviceId: payload.deviceId,
      status: 'resolved',
      createdAt: timestamp.toISOString(),
    })
  }
}
