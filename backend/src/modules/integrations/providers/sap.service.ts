import type { ErpAdapter } from './types'

export class SapBusinessOneAdapter implements ErpAdapter {
  connector = 'sap_b1'

  async getAuthUrl(input: { state: string; redirectUri: string }): Promise<string> {
    return `https://sap.example.com/oauth/authorize?state=${encodeURIComponent(input.state)}&redirect_uri=${encodeURIComponent(input.redirectUri)}`
  }

  async exchangeCode(_input: { code: string; redirectUri?: string }): Promise<{ accessToken: string; refreshToken?: string }> {
    return { accessToken: 'sap-access-token' }
  }

  async pushJournalEntry(_input: { tenantId: string; payload: Record<string, unknown> }): Promise<{ accepted: boolean }> {
    return { accepted: true }
  }
}
