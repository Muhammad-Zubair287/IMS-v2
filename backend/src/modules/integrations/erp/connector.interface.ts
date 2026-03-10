export interface ConnectorConfig {
  tenantId: string
  credentials: Record<string, string>
  settings?: Record<string, unknown>
}

export interface AuthResult {
  accessToken: string
  refreshToken?: string
  expiresAt: Date
}

export interface SyncResult {
  synced: number
  skipped: number
  errors: Array<{ record: string; error: string }>
  syncedAt: Date
}

export interface FieldMapping {
  imsField: string
  externalField: string
  transformer?: (value: unknown) => unknown
}

export interface IMSRecord {
  [key: string]: unknown
}

/**
 * Universal connector interface that all ERP/CRM connectors must implement.
 * Each connector is a self-contained module — add new connectors in /connectors/.
 */
export interface IConnector {
  // Authentication
  authenticate(config: ConnectorConfig): Promise<AuthResult>
  refreshCredentials(config: ConnectorConfig): Promise<AuthResult>
  testConnection(config: ConnectorConfig): Promise<boolean>

  // Data sync
  syncProducts(tenantId: string, direction: 'pull' | 'push' | 'both'): Promise<SyncResult>
  syncSuppliers(tenantId: string, direction: 'pull' | 'push' | 'both'): Promise<SyncResult>
  syncPurchaseOrders(tenantId: string): Promise<SyncResult>
  syncStockLevels(tenantId: string): Promise<SyncResult>

  // Field mapping
  getFieldMappings(): FieldMapping[]
  applyFieldMapping(externalRecord: Record<string, unknown>, mapping: FieldMapping[]): IMSRecord
}
