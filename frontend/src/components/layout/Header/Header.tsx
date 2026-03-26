import { useState, useEffect, useRef } from 'react'
import { Bell, Search, HelpCircle, LogOut, Settings, User, ChevronDown } from 'lucide-react'
import { Link } from '@tanstack/react-router'
import { useAuthStore } from '@/store/authStore'
import { useNotificationStore } from '@/store/notificationStore'
import { useRouterState } from '@tanstack/react-router'
import { useLogout } from '@/features/auth/hooks/useAuth'
import { useNotificationsRealtimeSync, useUnreadCount } from '@/features/notifications/hooks/useNotifications'
import { GlobalSearchModal } from '@/components/common/GlobalSearch/GlobalSearchModal'

// Page title map — overrides auto-generated breadcrumb label
const PAGE_LABELS: Record<string, string> = {
  dashboard: 'Dashboard',
  products: 'Products',
  warehouses: 'Warehouses',
  transactions: 'Transactions',
  transfers: 'Transfers',
  'stock-take': 'Stock Take',
  suppliers: 'Suppliers',
  'purchase-orders': 'Purchase Orders',
  grns: 'GRNs',
  reports: 'Reports',
  analytics: 'Analytics',
  integrations: 'Integrations',
  iot: 'IoT & RFID',
  webhooks: 'Webhooks',
  users: 'Users',
  'audit-log': 'Audit Log',
  account: 'Account',
  notifications: 'Notifications',
}

// Build breadcrumb segments from the current path
function useBreadcrumbs(): { label: string; path: string }[] {
  const routerState = useRouterState()
  const segments = routerState.location.pathname.split('/').filter(Boolean)
  return segments.map((seg, i) => ({
    label: PAGE_LABELS[seg] ?? (seg.charAt(0).toUpperCase() + seg.slice(1).replace(/-/g, ' ')),
    path: '/' + segments.slice(0, i + 1).join('/'),
  }))
}

export default function Header() {
  const user = useAuthStore((s) => s.user)
  const accessToken = useAuthStore((s) => s.accessToken)
  const unreadCount = useNotificationStore((s) => s.unreadCount)
  const breadcrumbs = useBreadcrumbs()
  const { mutate: logout } = useLogout()

  // Keep unread badge synced even when user is not on Notifications page.
  useUnreadCount(Boolean(user), 60_000)
  useNotificationsRealtimeSync(accessToken, user?.tenantId)

  // Global search modal state
  const [searchOpen, setSearchOpen] = useState(false)

  // User dropdown state
  const [userMenuOpen, setUserMenuOpen] = useState(false)
  const userMenuRef = useRef<HTMLDivElement>(null)

  // Close user menu on outside click
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setUserMenuOpen(false)
      }
    }
    if (userMenuOpen) document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [userMenuOpen])

  // Global ⌘K shortcut to open search modal
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault()
        setSearchOpen(true)
      }
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [])

  return (
    <>
    {searchOpen && <GlobalSearchModal onClose={() => setSearchOpen(false)} />}
    <header className="sticky top-0 z-30 h-16 bg-white border-b border-gray-200 flex items-center gap-4 px-6 flex-shrink-0">
      {/* ── Breadcrumb ── */}
      <nav className="flex items-center gap-1.5 flex-1 min-w-0" aria-label="Breadcrumb">
        {breadcrumbs.map((crumb, index) => {
          const isLast = index === breadcrumbs.length - 1
          return (
            <span key={crumb.path} className="flex items-center gap-1.5">
              {index > 0 && <span className="text-gray-400 text-label-md">/</span>}
              {isLast ? (
                <span className="text-label-md font-semibold text-gray-900 truncate max-w-[200px]">
                  {crumb.label}
                </span>
              ) : (
                <Link
                  to={crumb.path as any}
                  className="text-label-md text-gray-500 hover:text-gray-700 transition-colors truncate max-w-[160px]"
                >
                  {crumb.label}
                </Link>
              )}
            </span>
          )
        })}
      </nav>

      {/* ── Search button (⌘K) ── */}
      <button
        className="hidden md:flex items-center gap-2 w-[280px] h-9 px-3 rounded-btn border border-gray-200 bg-gray-50 text-gray-400 text-label-md hover:border-gray-300 hover:bg-white transition-colors flex-shrink-0"
        onClick={() => setSearchOpen(true)}
        type="button"
        aria-label="Open search (⌘K)"
      >
        <Search className="w-4 h-4 flex-shrink-0" />
        <span className="flex-1 text-left">Search anything...</span>
        <kbd className="hidden lg:flex items-center gap-0.5 px-1.5 py-0.5 rounded border border-gray-200 bg-white text-[10px] font-medium text-gray-400">
          ⌘K
        </kbd>
      </button>

      {/* ── Right zone ── */}
      <div className="flex items-center gap-2">
        {/* Help icon */}
        <a
          href="https://docs.example.com"
          target="_blank"
          rel="noopener noreferrer"
          className="p-2 rounded-btn text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors"
          aria-label="Help documentation"
        >
          <HelpCircle className="w-5 h-5" />
        </a>

        {/* Notification bell — navigates to /notifications */}
        <Link
          to={'/notifications' as any}
          className="relative p-2 rounded-btn text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors"
          aria-label={`Notifications${unreadCount > 0 ? ` (${unreadCount} unread)` : ''}`}
        >
          <Bell className="w-5 h-5" />
          {unreadCount > 0 && (
            <span className="absolute top-1.5 right-1.5 w-4 h-4 bg-danger rounded-full ring-2 ring-white flex items-center justify-center">
              <span className="text-white text-[9px] font-bold leading-none">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            </span>
          )}
        </Link>

        {/* User avatar + dropdown ── */}
        <div className="relative" ref={userMenuRef}>
          <button
            className="flex items-center gap-1.5 h-9 px-2 rounded-btn hover:bg-gray-100 transition-colors"
            onClick={() => setUserMenuOpen((v) => !v)}
            aria-label="User menu"
            aria-expanded={userMenuOpen}
          >
            <div className="w-7 h-7 rounded-full bg-accent flex items-center justify-center flex-shrink-0">
              <span className="text-white text-xs font-semibold select-none">
                {user?.firstName?.[0] ?? '?'}{user?.lastName?.[0] ?? ''}
              </span>
            </div>
            <span className="hidden lg:block text-label-md font-medium text-gray-700 max-w-[120px] truncate">
              {user?.firstName} {user?.lastName}
            </span>
            <ChevronDown className={`w-3.5 h-3.5 text-gray-400 transition-transform ${userMenuOpen ? 'rotate-180' : ''}`} />
          </button>

          {/* Dropdown menu */}
          {userMenuOpen && (
            <div className="absolute right-0 top-full mt-1 w-52 bg-white rounded-card shadow-level-2 border border-gray-100 py-1 z-50">
              {/* User info header */}
              <div className="px-3 py-2 border-b border-gray-100">
                <p className="text-label-md font-semibold text-gray-900 truncate">
                  {user?.firstName} {user?.lastName}
                </p>
                <p className="text-label-sm text-gray-500 truncate">{user?.email ?? ''}</p>
              </div>

              <Link
                to="/account"
                className="flex items-center gap-2.5 px-3 py-2 text-body-sm text-gray-700 hover:bg-gray-50 transition-colors w-full"
                onClick={() => setUserMenuOpen(false)}
              >
                <User className="w-4 h-4 text-gray-400" />
                Profile & Account
              </Link>

              <Link
                to="/account"
                className="flex items-center gap-2.5 px-3 py-2 text-body-sm text-gray-700 hover:bg-gray-50 transition-colors w-full"
                onClick={() => setUserMenuOpen(false)}
              >
                <Settings className="w-4 h-4 text-gray-400" />
                Settings
              </Link>

              <hr className="my-1 border-gray-100" />

              <button
                onClick={() => { setUserMenuOpen(false); logout() }}
                className="flex items-center gap-2.5 px-3 py-2 text-body-sm text-danger hover:bg-danger-bg transition-colors w-full"
              >
                <LogOut className="w-4 h-4" />
                Sign out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
    </>
  )
}

