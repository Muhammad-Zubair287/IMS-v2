import apiClient from '@/lib/axios'
import { AUTH_ENDPOINTS } from '@/constants/endpoints'
import type { LoginRequest, LoginResponse } from '@/types/auth.types'

export const authApi = {
  login: async (payload: LoginRequest): Promise<LoginResponse> => {
    const { data } = await apiClient.post<{ success: true; data: LoginResponse }>(
      AUTH_ENDPOINTS.LOGIN,
      payload,
    )
    return data.data
  },

  logout: async (): Promise<void> => {
    await apiClient.post(AUTH_ENDPOINTS.LOGOUT)
  },

  refresh: async (): Promise<{ accessToken: string }> => {
    const { data } = await apiClient.post<{ success: true; data: { accessToken: string } }>(
      AUTH_ENDPOINTS.REFRESH,
    )
    return data.data
  },

  forgotPassword: async (email: string): Promise<{ devResetUrl?: string }> => {
    const { data } = await apiClient.post<{ success: true; data: { message: string; devResetUrl?: string } }>(
      AUTH_ENDPOINTS.FORGOT_PASSWORD,
      { email },
    )
    return { devResetUrl: data.data.devResetUrl }
  },

  resetPassword: async (token: string, newPassword: string): Promise<void> => {
    await apiClient.post(AUTH_ENDPOINTS.RESET_PASSWORD, { token, newPassword })
  },

  verifyEmail: async (token: string, email?: string): Promise<{ message: string }> => {
    const { data } = await apiClient.get<{ success: true; data: { message: string } }>(
      AUTH_ENDPOINTS.VERIFY_EMAIL,
      { params: { token, ...(email ? { email } : {}) } },
    )
    return data.data
  },

  resendVerification: async (email: string): Promise<{ message: string; devVerificationUrl?: string }> => {
    const { data } = await apiClient.post<{
      success: true
      data: { message: string; devVerificationUrl?: string }
    }>(AUTH_ENDPOINTS.RESEND_VERIFY_EMAIL, { email })
    return data.data
  },
}
