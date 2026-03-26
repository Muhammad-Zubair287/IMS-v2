import type { ErpAdapter } from './types'

export class QuickBooksAdapter implements ErpAdapter {
  connector = 'quickbooks'

  async getAuthUrl(input: { state: string; redirectUri: string }): Promise<string> {
    return `https://appcenter.intuit.com/connect/oauth2?state=${encodeURIComponent(input.state)}&redirect_uri=${encodeURIComponent(input.redirectUri)}`
  }

  async exchangeCode(_input: { code: string; redirectUri?: string }): Promise<{ accessToken: string; refreshToken?: string }> {
    return { accessToken: 'qbo-access-token' }
  }

  async pushJournalEntry(_input: { tenantId: string; payload: Record<string, unknown> }): Promise<{ accepted: boolean }> {
    return { accepted: true }
  }
}
