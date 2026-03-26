import type Bull from 'bull'
import { webhookQueue } from '@/queues'

interface IotAlertJobData {
  tenantId: string
  deviceId: string
  value?: number
  thresholdMin?: number
  thresholdMax?: number
  breachCount?: number
  breachDurationSeconds?: number
  breachStartedAt?: string
  status?: 'triggered' | 'resolved'
  createdAt?: string
  sensorType?: string
  severity?: 'info' | 'warning' | 'critical'
}

export function initIotAlertWorker(queue: Bull.Queue): void {
  queue.process('iot:alert', async (job: Bull.Job<IotAlertJobData>) => {
    const status = job.data.status ?? 'triggered'
    const eventType = status === 'resolved' ? 'iot.alert.resolved' : 'iot.alert.triggered'
    const createdAt = job.data.createdAt ?? new Date().toISOString()

    await webhookQueue.add(
      'webhook:deliver',
      {
        tenantId: job.data.tenantId,
        eventType,
        eventId: `${job.data.deviceId}-${status}-${new Date(createdAt).getTime()}`,
        payload: {
          tenantId: job.data.tenantId,
          deviceId: job.data.deviceId,
          value: job.data.value,
          thresholdMin: job.data.thresholdMin,
          thresholdMax: job.data.thresholdMax,
          breachCount: job.data.breachCount,
          breachDurationSeconds: job.data.breachDurationSeconds,
          breachStartedAt: job.data.breachStartedAt,
          sensorType: job.data.sensorType,
          severity: job.data.severity ?? (status === 'resolved' ? 'info' : 'warning'),
          status,
          createdAt,
        },
      },
      {
        removeOnComplete: true,
        attempts: 3,
        backoff: { type: 'exponential', delay: 2000 },
      },
    )
  })
}
