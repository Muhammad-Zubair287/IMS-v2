import api from '@/lib/axios'
import { PLATFORM_ENDPOINTS } from '@/constants/endpoints'
import type { ApiSuccess } from '@/types'
import type { AdminUser } from '@/types'

export interface LoginResponse {
  accessToken: string
  admin: AdminUser
}

export const authApi = {
  login: async (email: string, password: string): Promise<LoginResponse> => {
    const { data } = await api.post<ApiSuccess<LoginResponse>>(PLATFORM_ENDPOINTS.LOGIN, {
      email,
      password,
    })
    return data.data
  },

  logout: async (): Promise<void> => {
    await api.post(PLATFORM_ENDPOINTS.LOGOUT)
  },
}
