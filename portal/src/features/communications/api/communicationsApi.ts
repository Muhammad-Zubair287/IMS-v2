import api from '@/lib/axios'
import { PLATFORM_ENDPOINTS } from '@/constants/endpoints'
import type { ApiSuccess } from '@/types'
import type { Announcement, CreateAnnouncementInput } from '../types'

function normalizeAnnouncement(item: Record<string, unknown>): Announcement {
  return {
    id: String(item.id ?? item._id ?? ''),
    title: String(item.title ?? ''),
    message: item.message ? String(item.message) : item.body ? String(item.body) : undefined,
    status: String(item.status ?? 'draft'),
    severity: item.severity ? String(item.severity) : undefined,
    createdAt: item.createdAt ? String(item.createdAt) : undefined,
  }
}

export const communicationsApi = {
  listAnnouncements: async (params?: {
    status?: 'draft' | 'scheduled' | 'active' | 'expired' | 'cancelled'
    limit?: number
  }) => {
    const { data } = await api.get<ApiSuccess<{ announcements: Record<string, unknown>[] }>>(PLATFORM_ENDPOINTS.ANNOUNCEMENTS, {
      params,
    })
    return (data.data.announcements ?? []).map(normalizeAnnouncement)
  },

  createAnnouncement: async (payload: CreateAnnouncementInput) => {
    const { data } = await api.post<ApiSuccess<{ announcement: Announcement }>>(PLATFORM_ENDPOINTS.ANNOUNCEMENTS, payload)
    return data.data.announcement
  },
}
