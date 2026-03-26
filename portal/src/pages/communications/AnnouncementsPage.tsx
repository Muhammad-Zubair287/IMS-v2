import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { EmptyState, ErrorState, LoadingState } from '@/components/common'
import { useAnnouncements, useCreateAnnouncement } from '@/features/communications/hooks/useAnnouncements'

const announcementSchema = z.object({
  title: z.string().min(3, 'Title is required'),
  message: z.string().min(3, 'Message is required'),
})

type AnnouncementForm = z.infer<typeof announcementSchema>

export default function AnnouncementsPage() {
  const announcements = useAnnouncements()
  const createAnnouncement = useCreateAnnouncement()

  const form = useForm<AnnouncementForm>({
    resolver: zodResolver(announcementSchema),
    defaultValues: {
      title: '',
      message: '',
    },
  })

  const onSubmit = async (values: AnnouncementForm) => {
    await createAnnouncement.mutateAsync({ ...values, status: 'draft' })
    form.reset()
  }

  if (announcements.isLoading) return <LoadingState message="Loading announcements..." />
  if (announcements.isError) return <ErrorState message="Failed to load announcements." />

  const items = announcements.data ?? []

  return (
    <div className="mx-auto max-w-screen-xl space-y-6">
      <div>
        <h1 className="text-xl font-bold text-gray-900">Announcements</h1>
        <p className="mt-1 text-sm text-gray-500">Compose and manage platform announcements.</p>
      </div>

      <section className="rounded-xl border border-gray-200 bg-white p-4 shadow-card">
        <h2 className="text-sm font-semibold text-gray-900">Create Announcement</h2>
        <form className="mt-3 space-y-3" onSubmit={form.handleSubmit(onSubmit)}>
          <input
            className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm"
            placeholder="Title"
            {...form.register('title')}
          />
          <textarea
            className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm"
            placeholder="Message"
            rows={4}
            {...form.register('message')}
          />
          <button
            type="submit"
            disabled={createAnnouncement.isPending}
            className="rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-hover disabled:opacity-50"
          >
            {createAnnouncement.isPending ? 'Saving...' : 'Save Draft'}
          </button>
        </form>
      </section>

      <section className="rounded-xl border border-gray-200 bg-white p-4 shadow-card">
        <h2 className="text-sm font-semibold text-gray-900">Recent Announcements</h2>
        {items.length === 0 ? (
          <div className="mt-4">
            <EmptyState title="No announcements yet" description="Draft or publish your first announcement." />
          </div>
        ) : (
          <ul className="mt-3 space-y-2">
            {items.slice(0, 10).map((item) => (
              <li key={item.id} className="rounded-lg border border-gray-200 p-3">
                <p className="text-sm font-semibold text-gray-900">{item.title}</p>
                <p className="mt-1 text-xs text-gray-500">{item.status}</p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
