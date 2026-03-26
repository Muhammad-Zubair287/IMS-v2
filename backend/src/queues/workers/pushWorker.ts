import type Bull from 'bull'
import { pushQueue } from '@/queues'

interface PushJobData {
  tenantId: string
  userId: string
  title: string
  message: string
  actionUrl?: string
}

export function initPushWorker(): void {
  pushQueue.process(async (job: Bull.Job<PushJobData>) => {
    const { tenantId, userId, title } = job.data

    // Placeholder worker: integrate APNs/FCM provider in the next iteration.
    console.info(`[PushWorker] queued push delivered tenant=${tenantId} user=${userId} title="${title}"`)
  })

  pushQueue.on('failed', (job: Bull.Job<PushJobData>, err: Error) => {
    console.error(`[PushWorker] Job ${job.id} failed:`, err.message)
  })
}
