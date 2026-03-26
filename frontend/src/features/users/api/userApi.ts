import apiClient from '@/lib/axios'
import { USER_ENDPOINTS } from '@/constants/endpoints'
import type { UserResponse, ListUsersParams, PaginatedUsers } from '../types'

export const userApi = {
  list: async (params?: ListUsersParams): Promise<PaginatedUsers> => {
    const { data } = await apiClient.get<{
      success: true
      data: UserResponse[]
      meta: { cursor?: string; total: number }
    }>(USER_ENDPOINTS.LIST, { params })
    return { users: data.data, nextCursor: data.meta?.cursor, total: data.meta?.total ?? 0 }
  },

  getById: async (id: string): Promise<UserResponse> => {
    const { data } = await apiClient.get<{ success: true; data: UserResponse }>(
      USER_ENDPOINTS.DETAIL(id),
    )
    return data.data
  },

  invite: async (payload: {
    email: string
    firstName: string
    lastName: string
    role: string
    warehouseIds?: string[]
    customPermissions?: Record<string, unknown>
    enforceMfa?: boolean
  }): Promise<UserResponse> => {
    const { data } = await apiClient.post<{ success: true; data: UserResponse }>(
      USER_ENDPOINTS.INVITE,
      payload,
    )
    return data.data
  },

  reinvite: async (id: string): Promise<UserResponse> => {
    const { data } = await apiClient.post<{ success: true; data: UserResponse }>(
      USER_ENDPOINTS.REINVITE(id),
      {},
    )
    return data.data
  },

  update: async (id: string, payload: {
    firstName?: string
    lastName?: string
    role?: string
    warehouseIds?: string[]
  }): Promise<UserResponse> => {
    const { data } = await apiClient.patch<{ success: true; data: UserResponse }>(
      USER_ENDPOINTS.UPDATE(id),
      payload,
    )
    return data.data
  },

  deactivate: async (id: string): Promise<void> => {
    await apiClient.delete(USER_ENDPOINTS.DEACTIVATE(id))
  },

  suspend: async (id: string): Promise<void> => {
    await apiClient.post(USER_ENDPOINTS.SUSPEND(id), {})
  },

  unsuspend: async (id: string): Promise<void> => {
    await apiClient.post(USER_ENDPOINTS.UNSUSPEND(id), {})
  },

  transferOwnership: async (id: string): Promise<void> => {
    await apiClient.post(USER_ENDPOINTS.TRANSFER_OWNERSHIP(id), {})
  },

  enforceMfa: async (id: string, enforce: boolean): Promise<void> => {
    await apiClient.post(USER_ENDPOINTS.ENFORCE_MFA(id), { enforce })
  },

  changePassword: async (currentPassword: string, newPassword: string): Promise<void> => {
    await apiClient.post(USER_ENDPOINTS.CHANGE_PASSWORD, { currentPassword, newPassword })
  },

  listSessions: async () => {
    const { data } = await apiClient.get<{
      success: true
      data: Array<{ id: string; userAgent: string; createdAt: string; lastUsedAt: string }>
    }>(USER_ENDPOINTS.MY_SESSIONS)
    return data.data
  },

  revokeSession: async (sessionId: string): Promise<void> => {
    await apiClient.delete(USER_ENDPOINTS.REVOKE_MY_SESSION(sessionId))
  },

  revokeAllSessions: async (): Promise<void> => {
    await apiClient.delete(USER_ENDPOINTS.REVOKE_ALL_MY_SESSIONS)
  },
}
