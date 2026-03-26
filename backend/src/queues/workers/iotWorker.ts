import type Bull from 'bull'
import { processMqttReading } from '@/modules/iot/mqtt-worker'

interface IoTIngestJobData {
  tenantId: string
  deviceId: string
  value: number
  unit: string
  timestamp?: string
  sourceType?: 'mqtt' | 'api' | 'batch_import'
  sourceId?: string
  rawPayload?: Record<string, unknown>
}

interface IoTSqsEnvelopeJobData {
  records: Array<{
    tenantId: string
    deviceId: string
    value: number
    unit: string
    timestamp?: string
    messageId?: string
    rawPayload?: Record<string, unknown>
  }>
}

export function initIoTWorker(queue: Bull.Queue): void {
  queue.process('iot:reading:ingest', async (job: Bull.Job<IoTIngestJobData>) => {
    await processMqttReading({
      tenantId: job.data.tenantId,
      deviceId: job.data.deviceId,
      value: job.data.value,
      unit: job.data.unit,
      timestamp: job.data.timestamp,
      sourceType: job.data.sourceType,
      sourceId: job.data.sourceId,
      rawPayload: job.data.rawPayload,
    })
  })

  // SQS consumer (or any external poller) can push batches to this queue job.
  queue.process('iot:sqs:ingest-batch', async (job: Bull.Job<IoTSqsEnvelopeJobData>) => {
    for (const record of job.data.records) {
      await processMqttReading({
        tenantId: record.tenantId,
        deviceId: record.deviceId,
        value: record.value,
        unit: record.unit,
        timestamp: record.timestamp,
        sourceType: 'mqtt',
        sourceId: record.messageId,
        rawPayload: record.rawPayload,
      })
    }
  })

  queue.on('failed', (job, error) => {
    console.error(`[IoTWorker] Job ${job?.id} failed:`, error.message)
  })
}
