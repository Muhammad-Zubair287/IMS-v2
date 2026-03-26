export interface WarehouseResponse {
  id: string
  tenantId: string
  name: string
  code: string
  status: string
  warehouseType: string
  location: string
  address: {
    line1: string
    line2?: string
    city: string
    state?: string
    postalCode?: string
    country: string
  }
  capacityUnits?: number
  capacityUsed: number
  totalSKUs: number
  totalValueCents: number
  zones: Array<{ code: string; name: string; description?: string }>
  managerId?: string
  isDefault: boolean
  iotEnabled: boolean
  createdBy: string
  createdAt: string
  updatedAt: string
}

export interface WarehouseSimple {
  id: string
  name: string
  code: string
}

export interface ListWarehousesParams {
  cursor?: string
  limit?: number
  status?: 'active' | 'inactive'
  search?: string
}

export interface PaginatedWarehouses {
  warehouses: WarehouseResponse[]
  nextCursor?: string
  total: number
}

export interface CreateWarehouseBody {
  name: string
  code: string
  warehouseType: 'owned' | 'leased' | '3pl'
  address: {
    line1: string
    line2?: string
    city: string
    state?: string
    postalCode?: string
    country: string
  }
  capacityUnits?: number
  managerId?: string
  isDefault?: boolean
  customFields?: Record<string, unknown>
}
