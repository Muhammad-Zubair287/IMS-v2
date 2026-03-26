import Bull from 'bull'
import { initCustomFieldSearchWorker } from './workers/customFieldSearchWorker'
import { initEmailWorker } from './workers/emailWorker'
import { initForecastWorker } from './workers/forecastWorker'
import { initHealthScoreWorker } from './workers/healthScoreWorker'
import { initIotAlertWorker } from './workers/iotAlertWorker'
import { initIoTWorker } from './workers/iotWorker'
import { initPushWorker } from './workers/pushWorker'
import { initReportWorker } from './workers/reportWorker'
import { initSmsWorker } from './workers/smsWorker'
import { initSyncWorker } from './workers/syncWorker'
import { initApiKeyExpiryWorker } from './workers/apiKeyExpiryWorker'
import { initWebhookDeliveryWorker } from './workers/webhookDeliveryWorker'
import { initWhiteLabelWorker } from './workers/whiteLabelWorker'

function attachQueueLifecycleLogging(queue: Bull.Queue, name: string): void {
  queue.on('global:progress', (jobId, progress) => {
    console.log(`[Queue:${name}] job ${jobId} progress`, progress)
  })

  queue.on('global:completed', (jobId) => {
    console.log(`[Queue:${name}] job ${jobId} completed`)
  })

  queue.on('global:failed', (jobId, error) => {
    console.error(`[Queue:${name}] job ${jobId} failed`, error)
  })
}

export let importQueue: Bull.Queue
export let emailQueue: Bull.Queue
export let customFieldSearchQueue: Bull.Queue
export let pushQueue: Bull.Queue
export let smsQueue: Bull.Queue
export let webhookQueue: Bull.Queue
export let webhookDeliveryQueue: Bull.Queue
export let iotQueue: Bull.Queue
export let iotAlertQueue: Bull.Queue
export let forecastQueue: Bull.Queue
export let apiKeyExpiryQueue: Bull.Queue
export let reportQueue: Bull.Queue
export let syncQueue: Bull.Queue
export let auditQueue: Bull.Queue

export function initQueues(): void {
  const redisUrl = process.env.REDIS_URL ?? 'redis://localhost:6379'
  const opts = { redis: redisUrl }

  importQueue = new Bull('import', opts)
  emailQueue = new Bull('email', opts)
  customFieldSearchQueue = new Bull('custom-field-search', opts)
  pushQueue = new Bull('push', opts)
  smsQueue = new Bull('sms', opts)
  webhookQueue = new Bull('webhook', opts)
  webhookDeliveryQueue = new Bull('webhook-delivery', opts)
  iotQueue = new Bull('iot', opts)
  iotAlertQueue = new Bull('iot-alert', opts)
  forecastQueue = new Bull('forecast', opts)
  apiKeyExpiryQueue = new Bull('api-key-expiry', opts)
  reportQueue = new Bull('report', opts)
  syncQueue = new Bull('sync', opts)
  auditQueue = new Bull('audit', opts)

  console.log('[Queues] Bull queues initialized')

  // Start workers
  initEmailWorker()
  initCustomFieldSearchWorker()
  initPushWorker()
  initSmsWorker()
  initIoTWorker(iotQueue)
  initIotAlertWorker(iotAlertQueue)
  initForecastWorker(forecastQueue)
  initWebhookDeliveryWorker(webhookDeliveryQueue)
  initApiKeyExpiryWorker(apiKeyExpiryQueue)
  initHealthScoreWorker(syncQueue)
  initReportWorker(reportQueue)
  initSyncWorker(syncQueue)
  initWhiteLabelWorker(syncQueue)

  attachQueueLifecycleLogging(forecastQueue, 'forecast')
  attachQueueLifecycleLogging(webhookDeliveryQueue, 'webhook-delivery')
  attachQueueLifecycleLogging(iotQueue, 'iot')
  attachQueueLifecycleLogging(iotAlertQueue, 'iot-alert')
}
