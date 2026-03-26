import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ssoApi } from '../api/ssoApi'
import type { SsoConfigUpdateInput, SsoTestInput } from '../types/sso.types'

export function useSsoConfig() {
  return useQuery({
    queryKey: ['settings', 'sso'],
    queryFn: ssoApi.getConfig,
    staleTime: 60 * 1_000,
    retry: 1,
  })
}

export function useUpdateSsoConfig() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (payload: SsoConfigUpdateInput) => ssoApi.updateConfig(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['settings', 'sso'] })
    },
  })
}

export function useTestSsoConfig() {
  return useMutation({
    mutationFn: (payload: SsoTestInput) => ssoApi.testConfig(payload),
  })
}
