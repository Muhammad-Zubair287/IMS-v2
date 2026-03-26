import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { platformUsersApi } from '../api/platformUsersApi'
import type { InvitePlatformUserInput } from '../types'

export function usePlatformUsers() {
  return useQuery({
    queryKey: ['platform', 'users'],
    queryFn: platformUsersApi.listUsers,
  })
}

export function useInvitePlatformUser() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (payload: InvitePlatformUserInput) => platformUsersApi.inviteUser(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['platform', 'users'] })
    },
  })
}
