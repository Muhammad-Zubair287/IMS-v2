export interface UserResponse {
  id: string
  tenantId: string
  email: string
  firstName: string
  lastName: string
  role: string
  status: string
  warehouseIds: string[]
  warehouseLabel: string
  lastLoginAt?: string
  createdAt: string
  updatedAt: string
}

export interface ListUsersParams {
  cursor?: string
  limit?: number
  role?: string
  status?: 'active' | 'inactive'
  search?: string
}

export interface PaginatedUsers {
  users: UserResponse[]
  nextCursor?: string
  total: number
}
