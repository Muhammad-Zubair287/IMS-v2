import type Bull from 'bull'
import { customFieldSearchQueue } from '@/queues'

interface CustomFieldSearchJobData {
  tenantId: string
  entityType: string
  fieldKey: string
  searchable: boolean
}

export function initCustomFieldSearchWorker(): void {
  customFieldSearchQueue.process(async (job: Bull.Job<CustomFieldSearchJobData>) => {
    const { tenantId, entityType, fieldKey, searchable } = job.data

    // Placeholder worker: integrate Elasticsearch mapping updates in a follow-up.
    console.info(
      `[CustomFieldSearchWorker] mapping update queued tenant=${tenantId} entityType=${entityType} field=${fieldKey} searchable=${searchable}`,
    )
  })

  customFieldSearchQueue.on('failed', (job: Bull.Job<CustomFieldSearchJobData>, err: Error) => {
    console.error(`[CustomFieldSearchWorker] Job ${job.id} failed:`, err.message)
  })
}
