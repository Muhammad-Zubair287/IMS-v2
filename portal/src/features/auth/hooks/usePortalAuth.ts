import { useMutation } from '@tanstack/react-query'
import { useRouter } from '@tanstack/react-router'
import { useAdminAuthStore } from '@/store/adminAuthStore'
import { authApi } from '../api/authApi'

export function usePortalAuth() {
  const router = useRouter()
  const { setTokens, setAdmin, clearAuth } = useAdminAuthStore()

  const loginMutation = useMutation({
    mutationFn: ({ email, password }: { email: string; password: string }) =>
      authApi.login(email, password),
    onSuccess: result => {
      setTokens(result.accessToken)
      setAdmin(result.admin)
      void router.navigate({ to: '/dashboard' as never })
    },
  })

  const logoutMutation = useMutation({
    mutationFn: authApi.logout,
    onSettled: () => {
      clearAuth()
      void router.navigate({ to: '/login' as never })
    },
  })

  return {
    login: loginMutation.mutateAsync,
    logout: logoutMutation.mutate,
    isLoggingIn: loginMutation.isPending,
    loginError: loginMutation.error,
  }
}
