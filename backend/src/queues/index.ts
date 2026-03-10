import Bull from 'bull'

export let importQueue: Bull.Queue
export let emailQueue: Bull.Queue
export let webhookQueue: Bull.Queue
export let reportQueue: Bull.Queue
export let syncQueue: Bull.Queue
export let auditQueue: Bull.Queue

export function initQueues(): void {
  const redisUrl = process.env.REDIS_URL ?? 'redis://localhost:6379'
  const opts = { redis: redisUrl }

  importQueue = new Bull('import', opts)
  emailQueue = new Bull('email', opts)
  webhookQueue = new Bull('webhook', opts)
  reportQueue = new Bull('report', opts)
  syncQueue = new Bull('sync', opts)
  auditQueue = new Bull('audit', opts)

  console.log('[Queues] Bull queues initialized')
}
