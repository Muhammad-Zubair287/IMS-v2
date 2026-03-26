import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { Bell, CheckCheck, Info, AlertTriangle, AlertCircle, CheckCircle, Loader2, ArrowRight } from 'lucide-react'
import { Link } from '@tanstack/react-router'
import {
  useDismissNotification,
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useNotifications,
} from '@/features/notifications/hooks/useNotifications'
import type { NotificationResponse } from '@/features/notifications/types'

// ── Severity config ──────────────────────────────────────────────

const SEVERITY_CONFIG: Record<string, { icon: ReactNode; bg: string; text: string; banner: string }> = {
  info: {
    icon: <Info className="w-4 h-4" />,
    bg: 'bg-blue-100',
    text: 'text-accent',
    banner: 'bg-blue-50 border-blue-200',
  },
  warning: {
    icon: <AlertTriangle className="w-4 h-4" />,
    bg: 'bg-warning-bg',
    text: 'text-warning',
    banner: 'bg-warning-bg border-warning/30',
  },
  error: {
    icon: <AlertCircle className="w-4 h-4" />,
    bg: 'bg-danger-bg',
    text: 'text-danger',
    banner: 'bg-danger-bg border-danger/30',
  },
  success: {
    icon: <CheckCircle className="w-4 h-4" />,
    bg: 'bg-success-bg',
    text: 'text-success',
    banner: 'bg-success-bg border-success/30',
  },
}

const DEFAULT_SEVERITY = SEVERITY_CONFIG.info

function severityConfig(severity: string) {
  return SEVERITY_CONFIG[severity] ?? DEFAULT_SEVERITY
}

// ── Relative time helper ─────────────────────────────────────────

function relativeTime(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime()
  const minutes = Math.floor(diff / 60_000)
  if (minutes < 1) return 'just now'
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  return `${days}d ago`
}

type NotificationFilter = 'All' | 'Unread' | 'Critical' | 'Stock' | 'Approvals' | 'Billing' | 'System'

function categoryLabel(notification: NotificationResponse): Exclude<NotificationFilter, 'All' | 'Unread'> | 'Other' {
  const normalizedType = notification.type.toLowerCase()
  const normalizedTitle = notification.title.toLowerCase()

  if (notification.severity === 'error') return 'Critical'
  if (normalizedType.includes('stock') || normalizedTitle.includes('stock')) return 'Stock'
  if (normalizedType.includes('approval') || normalizedTitle.includes('approve')) return 'Approvals'
  if (normalizedType.includes('billing') || normalizedTitle.includes('billing')) return 'Billing'
  if (normalizedType.includes('system') || normalizedType.includes('sync') || normalizedType.includes('integration')) return 'System'

  return 'Other'
}

// ── Notification list item ───────────────────────────────────────

interface NotificationListItemProps {
  notification: NotificationResponse
  isSelected: boolean
  onSelect: (id: string) => void
}

function NotificationListItem({ notification, isSelected, onSelect }: NotificationListItemProps) {
  const cfg = severityConfig(notification.severity)

  return (
    <button
      type="button"
      onClick={() => onSelect(notification.id)}
      className={[
        'w-full text-left flex items-start gap-3 px-4 py-3 border-b border-gray-100 last:border-0 transition-colors',
        isSelected ? 'bg-accent-tint border-l-2 border-l-accent' : notification.isRead ? 'bg-white hover:bg-gray-50' : 'bg-blue-50/40 hover:bg-blue-50/60',
      ].join(' ')}
    >
      <div className={`mt-0.5 w-8 h-8 rounded-full ${cfg.bg} flex items-center justify-center flex-shrink-0 ${cfg.text}`}>
        {cfg.icon}
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-2">
          <p className={`text-label-md font-medium ${notification.isRead ? 'text-gray-700' : 'text-gray-900'}`}>
            {notification.title}
          </p>
          <span className="text-label-sm text-gray-400 flex-shrink-0 tabular-nums">
            {relativeTime(notification.createdAt)}
          </span>
        </div>
        <p className="text-body-sm text-gray-500 mt-0.5 line-clamp-2">{notification.message}</p>
      </div>

      {!notification.isRead && (
        <span className="mt-1 w-2.5 h-2.5 rounded-full bg-accent flex-shrink-0" />
      )}
    </button>
  )
}

interface NotificationDetailPanelProps {
  notification: NotificationResponse | null
  onMarkRead: (id: string) => void
  onDismiss: (id: string) => void
}

function NotificationDetailPanel({ notification, onMarkRead, onDismiss }: NotificationDetailPanelProps) {
  if (!notification) {
    return (
      <div className="bg-white rounded-card shadow-level-1 h-full flex items-center justify-center p-8 text-center">
        <div>
          <Bell className="w-8 h-8 text-gray-300 mx-auto mb-2" />
          <p className="text-heading-sm font-semibold text-gray-900">Select a notification</p>
          <p className="text-body-md text-gray-500 mt-1">Choose an item from the list to view details.</p>
        </div>
      </div>
    )
  }

  const cfg = severityConfig(notification.severity)

  return (
    <div className="bg-white rounded-card shadow-level-1 overflow-hidden h-full flex flex-col">
      <div className={`h-12 px-4 border-b flex items-center gap-2 ${cfg.banner}`}>
        <div className={`w-7 h-7 rounded-full ${cfg.bg} flex items-center justify-center ${cfg.text}`}>
          {cfg.icon}
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-label-md font-semibold text-gray-900 truncate">{notification.title}</p>
        </div>
        <span className="text-label-sm text-gray-500 tabular-nums">{relativeTime(notification.createdAt)}</span>
      </div>

      <div className="p-5 space-y-4 overflow-y-auto flex-1">
        <p className="text-body-md text-gray-900 leading-relaxed">{notification.message}</p>

        {(notification.entityType || notification.entityId) && (
          <div className="rounded-card border border-gray-200 bg-gray-50 p-4">
            <p className="text-label-md font-semibold text-gray-900">Related Entity</p>
            <p className="text-body-sm text-gray-600 mt-1">
              {notification.entityType ?? 'entity'} {notification.entityId ? `(${notification.entityId})` : ''}
            </p>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2 pt-1">
          {notification.actionLabel && notification.actionUrl ? (
            <a
              href={notification.actionUrl}
              className="h-9 px-4 rounded-btn bg-accent text-white text-label-md font-medium hover:bg-accent-hover transition-colors inline-flex items-center gap-2"
            >
              {notification.actionLabel}
              <ArrowRight className="w-4 h-4" />
            </a>
          ) : null}

          {!notification.isRead ? (
            <button
              type="button"
              onClick={() => onMarkRead(notification.id)}
              className="h-9 px-4 rounded-btn border border-gray-300 text-label-md text-gray-700 hover:bg-gray-50 transition-colors"
            >
              Mark as Read
            </button>
          ) : null}

          <button
            type="button"
            onClick={() => onDismiss(notification.id)}
            className="h-9 px-4 rounded-btn border border-gray-300 text-label-md text-gray-700 hover:bg-gray-50 transition-colors"
          >
            Dismiss
          </button>
        </div>
      </div>
    </div>
  )
}

// ── Main page ────────────────────────────────────────────────────

export default function NotificationsPage() {
  const [activeFilter, setActiveFilter] = useState<NotificationFilter>('All')
  const [selectedId, setSelectedId] = useState<string | null>(null)

  const { data, isLoading, isError } = useNotifications({
    unreadOnly: activeFilter === 'Unread',
    limit: 50,
    ...(activeFilter === 'Critical' ? { severity: 'error' } : {}),
  })
  const { mutate: markRead } = useMarkNotificationRead()
  const { mutate: dismissNotification } = useDismissNotification()
  const { mutate: markAllRead, isPending: isMarkingAll } = useMarkAllNotificationsRead()

  const notifications = data?.notifications ?? []
  const total = data?.total ?? 0
  const unreadCount = data?.unreadCount ?? 0

  const filteredNotifications = useMemo(() => {
    if (activeFilter === 'All' || activeFilter === 'Unread' || activeFilter === 'Critical') {
      return notifications
    }

    return notifications.filter((item) => categoryLabel(item) === activeFilter)
  }, [activeFilter, notifications])

  useEffect(() => {
    if (filteredNotifications.length === 0) {
      setSelectedId(null)
      return
    }

    if (!selectedId || !filteredNotifications.some((item) => item.id === selectedId)) {
      setSelectedId(filteredNotifications[0].id)
    }
  }, [filteredNotifications, selectedId])

  const selectedNotification = filteredNotifications.find((item) => item.id === selectedId) ?? null

  return (
    <div className="px-8 py-6 space-y-6 max-w-7xl mx-auto">

      {/* ── Page header ────────────────────────────────────────────── */}
      <div className="flex items-center justify-between min-h-[80px]">
        <div>
          <h1 className="text-display-sm font-bold text-gray-900">Notifications</h1>
          <p className="text-body-md text-gray-500 mt-1">
            {unreadCount > 0 ? `${unreadCount} unread notification${unreadCount !== 1 ? 's' : ''}` : 'All caught up'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            to="/settings/notifications"
            className="h-10 px-4 rounded-btn border border-gray-200 text-label-md text-gray-600 hover:bg-gray-50 transition-colors inline-flex items-center"
          >
            Settings
          </Link>
          <button
            type="button"
            disabled={unreadCount === 0 || isMarkingAll}
            onClick={() => markAllRead()}
            className="flex items-center gap-2 h-10 px-4 rounded-btn border border-gray-200 text-label-md text-gray-600 hover:bg-gray-50 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {isMarkingAll ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <CheckCheck className="w-4 h-4" />
            )}
            <span>Mark all read</span>
          </button>
        </div>
      </div>

      {/* ── Filter tabs ─────────────────────────────────────────────── */}
      <div className="flex items-center justify-between gap-4 border-b border-gray-200">
        <div className="flex items-center gap-1">
          {(['All', 'Unread', 'Critical', 'Stock', 'Approvals', 'Billing', 'System'] as const).map((tab) => {
            const isActive = tab === activeFilter
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveFilter(tab)}
                className={[
                  'h-10 px-4 text-label-md font-medium border-b-2 -mb-px transition-colors',
                  isActive
                    ? 'border-accent text-accent'
                    : 'border-transparent text-gray-500 hover:text-gray-700',
                ].join(' ')}
              >
                {tab}
                {tab === 'Unread' && unreadCount > 0 && (
                  <span className="ml-1.5 px-1.5 py-0.5 rounded-full bg-accent text-white text-[10px] font-bold tabular-nums">
                    {unreadCount}
                  </span>
                )}
              </button>
            )
          })}
        </div>
      </div>

      <p className="text-label-md text-gray-500">
        Notification history may be limited by your tenant retention policy. Export critical items before retention windows expire.
      </p>

      {/* ── Two-panel layout ──────────────────────────────────────── */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 min-h-[540px]">
        <section className="xl:col-span-5 bg-white rounded-card shadow-level-1 overflow-hidden">
          {isLoading ? (
            <div className="flex items-center justify-center py-20">
              <Loader2 className="w-6 h-6 animate-spin text-accent" />
            </div>
          ) : isError ? (
            <div className="py-16 text-center space-y-2">
              <AlertCircle className="w-8 h-8 text-danger mx-auto" />
              <p className="text-heading-sm font-semibold text-gray-900">Failed to load notifications</p>
              <p className="text-body-md text-gray-500">Check your connection and try again.</p>
            </div>
          ) : filteredNotifications.length === 0 ? (
            <div className="py-20 text-center space-y-3">
              <div className="w-12 h-12 rounded-full bg-gray-100 flex items-center justify-center mx-auto">
                <Bell className="w-6 h-6 text-gray-400" />
              </div>
              <p className="text-heading-sm font-semibold text-gray-900">
                {activeFilter === 'Unread' ? 'No unread notifications' : 'No notifications yet'}
              </p>
              <p className="text-body-md text-gray-500">
                {activeFilter === 'Unread' ? 'Switch filters to see more results.' : "You're all caught up!"}
              </p>
            </div>
          ) : (
            <>
              <div className="max-h-[620px] overflow-y-auto">
                {filteredNotifications.map((n) => (
                  <NotificationListItem
                    key={n.id}
                    notification={n}
                    isSelected={n.id === selectedId}
                    onSelect={(id) => {
                      setSelectedId(id)
                      if (!n.isRead) markRead(id)
                    }}
                  />
                ))}
              </div>

              <div className="px-4 py-3 border-t border-gray-100 bg-gray-50">
                <p className="text-label-md text-gray-500">
                  Showing {filteredNotifications.length} of {total} notification{total !== 1 ? 's' : ''}
                </p>
              </div>
            </>
          )}
        </section>

        <section className="xl:col-span-7">
          <NotificationDetailPanel
            notification={selectedNotification}
            onMarkRead={(id) => markRead(id)}
            onDismiss={(id) => dismissNotification(id)}
          />
        </section>
      </div>
    </div>
  )
}
