export interface UserResponse {
  id: string
  tenantId: string
  email: string
  firstName: string
  lastName: string
  role: string
  status: string
  warehouseIds: string[]
  warehouseLabel: string   // "All Warehouses" | first warehouse name
  lastLoginAt?: string
  createdAt: string
  updatedAt: string
}

export interface UserSessionResponse {
  sessionId: string
  deviceName: string
  ipAddress: string
  createdAt: string
  lastActiveAt: string
}
