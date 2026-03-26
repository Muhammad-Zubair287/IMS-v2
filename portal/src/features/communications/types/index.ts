export interface Announcement {
  id: string
  title: string
  message?: string
  status: string
  severity?: string
  createdAt?: string
}

export interface CreateAnnouncementInput {
  title: string
  message: string
  status?: 'draft' | 'published' | 'scheduled'
}
