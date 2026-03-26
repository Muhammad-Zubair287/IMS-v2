import type Bull from 'bull'

interface ApiKeyExpiryJobData {
  tenantId: string
  apiKeyId?: string
}

export function initApiKeyExpiryWorker(queue: Bull.Queue): void {
  queue.process('api-key:expire', async (_job: Bull.Job<ApiKeyExpiryJobData>) => {
    // Stub worker for Section 13 queue wiring.
    // Real expiration/revocation workflow will be implemented in API key module phase.
    return
  })
}
