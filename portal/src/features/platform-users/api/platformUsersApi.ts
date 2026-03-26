import api from '@/lib/axios'
import { PLATFORM_ENDPOINTS } from '@/constants/endpoints'
import type { ApiSuccess } from '@/types'
import type { InvitePlatformUserInput, PlatformUser } from '../types'

export const platformUsersApi = {
  listUsers: async () => {
    const { data } = await api.get<ApiSuccess<{ users: PlatformUser[] }>>(PLATFORM_ENDPOINTS.PLATFORM_USERS)
    return data.data.users
  },

  inviteUser: async (payload: InvitePlatformUserInput) => {
    const { data } = await api.post<ApiSuccess<{ user: PlatformUser }>>(PLATFORM_ENDPOINTS.PLATFORM_USERS_INVITE, payload)
    return data.data.user
  },
}
