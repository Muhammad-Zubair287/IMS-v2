import type { ErpAdapter } from './types'

export class XeroAdapter implements ErpAdapter {
  connector = 'xero'

  async getAuthUrl(input: { state: string; redirectUri: string }): Promise<string> {
    return `https://login.xero.com/identity/connect/authorize?state=${encodeURIComponent(input.state)}&redirect_uri=${encodeURIComponent(input.redirectUri)}`
  }

  async exchangeCode(_input: { code: string; redirectUri?: string }): Promise<{ accessToken: string; refreshToken?: string }> {
    return { accessToken: 'xero-access-token' }
  }

  async pushJournalEntry(_input: { tenantId: string; payload: Record<string, unknown> }): Promise<{ accepted: boolean }> {
    return { accepted: true }
  }
}
