import type { ErpAdapter } from './types'

export class SageAdapter implements ErpAdapter {
  connector = 'sage'

  async getAuthUrl(input: { state: string; redirectUri: string }): Promise<string> {
    return `https://www.sageone.com/oauth2/auth/central?state=${encodeURIComponent(input.state)}&redirect_uri=${encodeURIComponent(input.redirectUri)}`
  }

  async exchangeCode(_input: { code: string; redirectUri?: string }): Promise<{ accessToken: string; refreshToken?: string }> {
    return { accessToken: 'sage-access-token' }
  }

  async pushJournalEntry(_input: { tenantId: string; payload: Record<string, unknown> }): Promise<{ accepted: boolean }> {
    return { accepted: true }
  }
}
