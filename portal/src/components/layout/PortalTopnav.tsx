import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from '@tanstack/react-router'
import { useAdminAuthStore } from '@/store/adminAuthStore'
import { usePortalAuth } from '@/features/auth/hooks/usePortalAuth'
import { useTenantSearch } from '@/features/tenants/hooks/useTenants'
import { useAnnouncements } from '@/features/communications/hooks/useAnnouncements'
import { usePlatformAccess } from '@/hooks/usePlatformAccess'
import { PLATFORM_PERMISSIONS } from '@/constants/platform'
import { Bell, LogOut, Search, Shield } from 'lucide-react'

export function PortalTopnav() {
  const admin = useAdminAuthStore(s => s.admin)
  const { logout } = usePortalAuth()
  const { hasPermission } = usePlatformAccess()
  const [query, setQuery] = useState('')
  const [debouncedQuery, setDebouncedQuery] = useState('')
  const [isSearchOpen, setIsSearchOpen] = useState(false)
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false)
  const [lastSeenAnnouncementAt, setLastSeenAnnouncementAt] = useState<string | null>(null)
  const searchRef = useRef<HTMLDivElement | null>(null)
  const notificationsRef = useRef<HTMLDivElement | null>(null)

  const canSearchTenants = hasPermission(PLATFORM_PERMISSIONS.TENANTS_READ)
  const canReadCommunications = hasPermission(PLATFORM_PERMISSIONS.COMMUNICATIONS_READ)

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      setDebouncedQuery(query.trim())
    }, 400)

    return () => window.clearTimeout(timeout)
  }, [query])

  useEffect(() => {
    if (typeof window === 'undefined') return
    const stored = window.localStorage.getItem('portal:lastSeenAnnouncementAt')
    if (stored) setLastSeenAnnouncementAt(stored)
  }, [])

  useEffect(() => {
    const onDocumentClick = (event: MouseEvent) => {
      const target = event.target as Node

      if (searchRef.current && !searchRef.current.contains(target)) {
        setIsSearchOpen(false)
      }

      if (notificationsRef.current && !notificationsRef.current.contains(target)) {
        setIsNotificationsOpen(false)
      }
    }

    document.addEventListener('mousedown', onDocumentClick)
    return () => document.removeEventListener('mousedown', onDocumentClick)
  }, [])

  const searchResults = useTenantSearch({ q: debouncedQuery, limit: 8 })
  const announcements = useAnnouncements(
    canReadCommunications
      ? {
          status: 'active',
          limit: 8,
        }
      : undefined,
  )

  const notificationItems = announcements.data ?? []
  const unreadCount = useMemo(() => {
    if (!lastSeenAnnouncementAt) return notificationItems.length

    const lastSeen = new Date(lastSeenAnnouncementAt).getTime()
    if (Number.isNaN(lastSeen)) return notificationItems.length

    return notificationItems.filter((item) => {
      const createdAt = item.createdAt ? new Date(item.createdAt).getTime() : 0
      return createdAt > lastSeen
    }).length
  }, [lastSeenAnnouncementAt, notificationItems])

  const searchItems = searchResults.data ?? []

  const handleOpenNotifications = () => {
    setIsNotificationsOpen((prev) => {
      const next = !prev
      if (next) {
        const now = new Date().toISOString()
        setLastSeenAnnouncementAt(now)
        if (typeof window !== 'undefined') {
          window.localStorage.setItem('portal:lastSeenAnnouncementAt', now)
        }
      }
      return next
    })
  }

  const formatRelativeTime = (iso?: string) => {
    if (!iso) return 'Recently'
    const timestamp = new Date(iso).getTime()
    if (Number.isNaN(timestamp)) return 'Recently'

    const diffMinutes = Math.floor((Date.now() - timestamp) / 60000)
    if (diffMinutes < 1) return 'Just now'
    if (diffMinutes < 60) return `${diffMinutes}m ago`
    const diffHours = Math.floor(diffMinutes / 60)
    if (diffHours < 24) return `${diffHours}h ago`
    const diffDays = Math.floor(diffHours / 24)
    return `${diffDays}d ago`
  }

  return (
    <header className="flex items-center justify-between h-16 px-6 bg-accent text-white shrink-0 shadow-md">
      {/* Left: branding + breadcrumb */}
      <div className="flex items-center gap-2">
        <Shield className="h-5 w-5 text-purple-200" />
        <span className="font-semibold text-sm tracking-wide">IMS V2 Platform Admin</span>
      </div>

      {/* Right: search + notifications + admin info + logout */}
      <div className="flex items-center gap-4">
        <div ref={searchRef} className="relative hidden lg:block">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-purple-200" />
          <input
            value={query}
            onChange={(event) => {
              setQuery(event.target.value)
              setIsSearchOpen(true)
            }}
            onFocus={() => setIsSearchOpen(true)}
            disabled={!canSearchTenants}
            placeholder={canSearchTenants ? 'Search tenants by name, email, or slug...' : 'Tenant search requires permission'}
            className="w-72 rounded-lg border border-purple-300/40 bg-white/10 py-1.5 pl-8 pr-3 text-sm text-white placeholder:text-purple-200 focus:border-white/70 focus:outline-none"
          />

          {isSearchOpen && canSearchTenants && debouncedQuery.length >= 2 && (
            <div className="absolute right-0 top-11 z-50 w-96 overflow-hidden rounded-lg border border-gray-200 bg-white text-gray-900 shadow-lg">
              {searchResults.isLoading && (
                <p className="px-3 py-2 text-sm text-gray-500">Searching tenants...</p>
              )}

              {searchResults.isError && (
                <p className="px-3 py-2 text-sm text-danger">Failed to search. Please try again.</p>
              )}

              {!searchResults.isLoading && !searchResults.isError && searchItems.length === 0 && (
                <p className="px-3 py-2 text-sm text-gray-500">No tenants found for "{debouncedQuery}".</p>
              )}

              {!searchResults.isLoading && !searchResults.isError && searchItems.length > 0 && (
                <div className="max-h-80 overflow-y-auto">
                  {searchItems.map((tenant) => (
                    <Link
                      key={tenant._id}
                      to="/tenants/$tenantId"
                      params={{ tenantId: tenant._id }}
                      onClick={() => {
                        setIsSearchOpen(false)
                        setQuery('')
                        setDebouncedQuery('')
                      }}
                      className="block border-b border-gray-100 px-3 py-2 hover:bg-gray-50"
                    >
                      <p className="text-sm font-medium text-gray-900">{tenant.name}</p>
                      <p className="text-xs text-gray-500">{tenant.ownerEmail} · {tenant.slug}</p>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        <div ref={notificationsRef} className="relative">
          <button
            type="button"
            onClick={handleOpenNotifications}
            title="Notifications"
            className="relative rounded-lg bg-white/10 p-2 text-purple-100 transition-colors hover:bg-white/20 hover:text-white"
          >
            <Bell className="h-4 w-4" />
            {unreadCount > 0 && (
              <span className="absolute -right-1 -top-1 inline-flex min-h-4 min-w-4 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-semibold text-white tabular-nums">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>

          {isNotificationsOpen && (
            <div className="absolute right-0 top-11 z-50 w-96 overflow-hidden rounded-lg border border-gray-200 bg-white text-gray-900 shadow-lg">
              <div className="flex items-center justify-between border-b border-gray-100 px-3 py-2">
                <p className="text-sm font-semibold text-gray-900">Announcements</p>
                <Link to="/communications" className="text-xs font-medium text-accent hover:underline">
                  View all
                </Link>
              </div>

              {!canReadCommunications && (
                <p className="px-3 py-3 text-sm text-gray-500">You do not have permission to view announcements.</p>
              )}

              {canReadCommunications && announcements.isLoading && (
                <p className="px-3 py-3 text-sm text-gray-500">Loading notifications...</p>
              )}

              {canReadCommunications && announcements.isError && (
                <p className="px-3 py-3 text-sm text-danger">Failed to load notifications.</p>
              )}

              {canReadCommunications && !announcements.isLoading && !announcements.isError && notificationItems.length === 0 && (
                <p className="px-3 py-3 text-sm text-gray-500">No active announcements.</p>
              )}

              {canReadCommunications && !announcements.isLoading && !announcements.isError && notificationItems.length > 0 && (
                <div className="max-h-80 overflow-y-auto">
                  {notificationItems.map((item) => (
                    <Link
                      key={item.id}
                      to="/communications"
                      onClick={() => setIsNotificationsOpen(false)}
                      className="block border-b border-gray-100 px-3 py-2 hover:bg-gray-50"
                    >
                      <p className="text-sm font-medium text-gray-900">{item.title}</p>
                      <p className="mt-0.5 line-clamp-2 text-xs text-gray-500">{item.message ?? 'No message preview available.'}</p>
                      <p className="mt-1 text-[11px] text-gray-400 tabular-nums">{formatRelativeTime(item.createdAt)}</p>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {admin && (
          <div className="flex items-center gap-2 text-sm">
            <span className="text-purple-200 hidden sm:inline">{admin.email}</span>
            <span className="bg-purple-400/30 text-purple-100 text-xs px-2 py-0.5 rounded-full capitalize">
              {admin.role.replace('_', ' ')}
            </span>
          </div>
        )}
        <button
          onClick={() => void logout()}
          className="flex items-center gap-1.5 text-purple-200 hover:text-white text-sm transition-colors"
          title="Sign out"
        >
          <LogOut className="h-4 w-4" />
          <span className="hidden sm:inline">Sign out</span>
        </button>
      </div>
    </header>
  )
}
