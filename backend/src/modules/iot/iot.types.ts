export interface ListDevicesQuery {
  warehouseId?: string
  deviceType?: string
  status?: string
}

export interface CreateDeviceInput {
  warehouseId: string
  deviceId: string
  name: string
  deviceType: string
  sensorModel: string
  readingUnit: string
  readingInterval?: number
  readingThresholdMin?: number
  readingThresholdMax?: number
  alertsEnabled?: boolean
  alertRecipients?: string[]
  zone?: string
  aisle?: string
  bay?: string
  mqttTopic?: string
  certificateId?: string
}

export interface UpdateDeviceInput {
  name?: string
  status?: 'active' | 'offline' | 'paused' | 'error' | 'decommissioned'
  readingInterval?: number
  readingThresholdMin?: number
  readingThresholdMax?: number
  alertsEnabled?: boolean
  alertRecipients?: string[]
  zone?: string
  aisle?: string
  bay?: string
}

export interface ReadingsQuery {
  deviceId: string
  limit?: number
}

export interface ReadingsHistoryQuery {
  deviceId: string
  from: string
  to: string
}

export interface WarehouseReadingsQuery {
  warehouseId: string
  limit?: number
}

export interface LatestReadingsQuery {
  limit?: number
}

export interface SetDeviceIntervalInput {
  readingInterval: number
}

export interface AlertHistoryQuery {
  limit?: number
}

export interface CreateEpcMappingInput {
  epc: string
  productId: string
  warehouseId: string
  notes?: string
}

export interface AcknowledgeAlertInput {
  note?: string
}
