export interface ErpAdapter {
  connector: string
  getAuthUrl(input: { state: string; redirectUri: string }): Promise<string>
  exchangeCode(input: { code: string; redirectUri?: string }): Promise<{ accessToken: string; refreshToken?: string }>
  pushJournalEntry(input: { tenantId: string; payload: Record<string, unknown> }): Promise<{ accepted: boolean }>
}
