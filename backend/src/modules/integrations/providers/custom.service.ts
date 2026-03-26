import type { ErpAdapter } from './types'

export class CustomErpAdapter implements ErpAdapter {
  connector = 'custom'

  async getAuthUrl(input: { state: string; redirectUri: string }): Promise<string> {
    return `${process.env.CUSTOM_ERP_AUTH_URL ?? 'https://custom-erp.example.com/auth'}?state=${encodeURIComponent(input.state)}&redirect_uri=${encodeURIComponent(input.redirectUri)}`
  }

  async exchangeCode(_input: { code: string; redirectUri?: string }): Promise<{ accessToken: string; refreshToken?: string }> {
    return { accessToken: 'custom-access-token' }
  }

  async pushJournalEntry(_input: { tenantId: string; payload: Record<string, unknown> }): Promise<{ accepted: boolean }> {
    return { accepted: true }
  }
}
