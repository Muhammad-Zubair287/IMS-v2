import { create } from 'zustand'
import type { AdminUser } from '@/types'

interface AdminAuthState {
  accessToken: string | null
  admin: AdminUser | null
  setTokens: (accessToken: string) => void
  setAdmin: (admin: AdminUser) => void
  clearAuth: () => void
}

export const useAdminAuthStore = create<AdminAuthState>(set => ({
  accessToken: null,
  admin: null,
  setTokens: (accessToken: string) => set({ accessToken }),
  setAdmin: (admin: AdminUser) => set({ admin }),
  clearAuth: () => set({ accessToken: null, admin: null }),
}))
