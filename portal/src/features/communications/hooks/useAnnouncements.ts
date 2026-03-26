import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { communicationsApi } from '../api/communicationsApi'
import type { CreateAnnouncementInput } from '../types'

export function useAnnouncements(params?: {
  status?: 'draft' | 'scheduled' | 'active' | 'expired' | 'cancelled'
  limit?: number
}) {
  return useQuery({
    queryKey: ['platform', 'announcements', params],
    queryFn: () => communicationsApi.listAnnouncements(params),
  })
}

export function useCreateAnnouncement() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (payload: CreateAnnouncementInput) => communicationsApi.createAnnouncement(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['platform', 'announcements'] })
    },
  })
}
