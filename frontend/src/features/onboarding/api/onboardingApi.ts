import apiClient from '@/lib/axios'
import { AUTH_ENDPOINTS } from '@/constants/endpoints'
import type { RegisterRequest, RegisterResponse } from '@/types/auth.types'

export const onboardingApi = {
  register: async (payload: RegisterRequest): Promise<RegisterResponse> => {
    const { data } = await apiClient.post<{ success: true; data: RegisterResponse }>(
      AUTH_ENDPOINTS.REGISTER,
      payload,
    )
    return data.data
  },
}
