import type Bull from 'bull'
import { smsQueue } from '@/queues'

interface SmsJobData {
  tenantId: string
  userId: string
  title: string
  message: string
}

export function initSmsWorker(): void {
  smsQueue.process(async (job: Bull.Job<SmsJobData>) => {
    const { tenantId, userId, title } = job.data

    // Placeholder worker: integrate SMS provider in the next iteration.
    console.info(`[SmsWorker] queued sms delivered tenant=${tenantId} user=${userId} title="${title}"`)
  })

  smsQueue.on('failed', (job: Bull.Job<SmsJobData>, err: Error) => {
    console.error(`[SmsWorker] Job ${job.id} failed:`, err.message)
  })
}
