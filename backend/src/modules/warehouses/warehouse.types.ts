export interface WarehouseResponse {
  id: string
  tenantId: string
  name: string
  code: string
  status: string
  warehouseType: string
  location: string          // "City, COUNTRY" computed from address
  address: {
    line1: string
    line2?: string
    city: string
    state?: string
    postalCode?: string
    country: string
  }
  capacityUnits?: number
  capacityUsed: number      // 0–100 integer (% utilisation)
  totalSKUs: number         // distinct products with stock in this warehouse
  totalValueCents: number   // sum of qty × costPrice (cents)
  zones: Array<{ code: string; name: string; description?: string }>
  managerId?: string
  isDefault: boolean
  iotEnabled: boolean
  createdBy: string
  createdAt: string
  updatedAt: string
}
