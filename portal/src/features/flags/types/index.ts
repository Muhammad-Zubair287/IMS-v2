export interface FeatureFlag {
  key: string
  name?: string
  description?: string
  enabled: boolean
  isBeta: boolean
  rolloutPercentage?: number
  overrides?: Array<{ tenantId: string; enabled: boolean }>
}

export interface BetaProgrammeItem {
  key: string
  tenantId: string
}
