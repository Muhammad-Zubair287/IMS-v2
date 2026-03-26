import { Link, useRouterState } from '@tanstack/react-router'
import { Lock, ChevronLeft, ChevronRight, LogOut, Settings } from 'lucide-react'
import { useAuthStore } from '@/store/authStore'
import { useLogout } from '@/features/auth/hooks/useAuth'
import { API_KEYS_SETTINGS_PATH, isApiKeysBackendEnabled } from '@/features/api-keys/constants'
import { useWhiteLabelUiPreferences } from '@/features/white-label/hooks/useWhiteLabel'
import { NAV_GROUPS } from './navConfig'

const TIER_LABEL: Record<string, string> = {  starter: 'STARTER',
  growth: 'GROWTH',
  enterprise: 'ENTERPRISE',
}

interface SidebarProps {
  collapsed: boolean
  onToggle: () => void
}

export default function Sidebar({ collapsed, onToggle }: SidebarProps) {
  const apiKeysBackendReady = isApiKeysBackendEnabled()
  const user = useAuthStore((s) => s.user)
  const { mutate: logout } = useLogout()
  const { hideStockraBranding, platformName } = useWhiteLabelUiPreferences()
  const routerState = useRouterState()
  const currentPath = routerState.location.pathname

  const tier = user?.tier ?? 'starter'
  const features = (user?.features ?? {}) as Record<string, boolean>
  const defaultTenantLabel = user?.firstName ? `${user.firstName}'s Org` : 'IMS V2'
  const tenantLabel =
    platformName?.trim() ||
    (hideStockraBranding ? (user?.firstName ? `${user.firstName}'s Organization` : 'Your Organization') : defaultTenantLabel)

  return (
    <aside
      className={[
        'flex flex-col h-screen bg-sidebar sticky top-0 transition-all duration-250 ease-in-out flex-shrink-0',
        collapsed ? 'w-16' : 'w-[260px]',
      ].join(' ')}
    >
      {/* ── Tenant header ── */}
      <div className="px-4 pt-5 pb-4">
        <div className={['flex items-center gap-3', collapsed ? 'justify-center' : ''].join(' ')}>
          {/* Tenant logo placeholder */}
          <div className="w-8 h-8 rounded-lg bg-accent flex items-center justify-center flex-shrink-0">
            <span className="text-white text-xs font-bold">
              {user?.firstName?.[0] ?? 'I'}
            </span>
          </div>
          {!collapsed && (
            <div className="flex-1 min-w-0">
              <p className="text-[15px] font-semibold text-white truncate leading-tight">
                {tenantLabel}
              </p>
              <span className={[
                'inline-block mt-0.5 px-1.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wide',
                tier === 'enterprise' ? 'bg-purple-500/20 text-purple-300'
                  : tier === 'growth' ? 'bg-[#1D4ED8]/20 text-[#93C5FD]'
                  : 'bg-slate-500/20 text-slate-400',
              ].join(' ')}>
                {TIER_LABEL[tier] ?? tier.toUpperCase()}
              </span>
            </div>
          )}
        </div>
        <div className="mt-4 h-px bg-sidebar-active" />
      </div>

      {/* ── Navigation ── */}
      <nav className="flex-1 overflow-y-auto px-3 pb-3 scrollbar-thin">
        {NAV_GROUPS.map((group) => (
          <div key={group.label} className="mt-5 first:mt-0">
            {!collapsed && (
              <p className="px-3 mb-1 text-[11px] font-semibold uppercase tracking-wider text-[#4B5563]">
                {group.label}
              </p>
            )}
            <div className="flex flex-col gap-[4px]">
              {group.items.map((item) => {
                if (item.path === API_KEYS_SETTINGS_PATH && !apiKeysBackendReady) {
                  return null
                }

                const isLocked = !!item.feature && !features[item.feature]
                const isActive = currentPath === item.path || currentPath.startsWith(item.path + '/')
                const Icon = item.icon

                return (
                  <Link
                    key={item.path}
                    to={item.path as any}
                    className={[
                      'flex items-center gap-3 h-10 rounded-r-lg transition-colors duration-150 relative',
                      collapsed ? 'px-0 justify-center' : 'pl-3 pr-2',
                      isActive
                        ? 'bg-sidebar-active text-white before:absolute before:left-0 before:top-0 before:h-full before:w-[3px] before:bg-accent before:rounded-r'
                        : 'text-[#94A3B8] hover:bg-sidebar-hover hover:text-white',
                      isLocked ? 'opacity-50 cursor-not-allowed pointer-events-none' : '',
                    ].join(' ')}
                    onClick={isLocked ? (e) => e.preventDefault() : undefined}
                    title={collapsed ? item.label : undefined}
                  >
                    <Icon
                      className={[
                        'flex-shrink-0',
                        collapsed ? 'w-5 h-5' : 'w-[18px] h-[18px]',
                        isActive ? 'text-white' : 'text-[#94A3B8] group-hover:text-white',
                      ].join(' ')}
                    />
                    {!collapsed && (
                      <>
                        <span className="text-label-lg flex-1 truncate">{item.label}</span>
                        {isLocked && <Lock className="w-3.5 h-3.5 flex-shrink-0 opacity-70" />}
                      </>
                    )}
                  </Link>
                )
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* ── User footer ── */}
      <div className="px-3 pb-4 pt-2 border-t border-sidebar-active">
        {!collapsed ? (
          <div className="flex items-center gap-2 px-2 py-2">
            {/* Avatar */}
            <div className="w-7 h-7 rounded-full bg-accent flex items-center justify-center flex-shrink-0">
              <span className="text-white text-xs font-semibold">
                {user?.firstName?.[0] ?? '?'}{user?.lastName?.[0] ?? ''}
              </span>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[13px] font-medium text-white truncate leading-tight">
                {user?.firstName} {user?.lastName}
              </p>
              <p className="text-[11px] text-[#94A3B8] truncate capitalize">{user?.role}</p>
            </div>
            <div className="flex items-center gap-1">
              <Link to="/account" className="p-1.5 rounded text-[#94A3B8] hover:text-white hover:bg-sidebar-hover transition-colors" title="Settings">
                <Settings className="w-4 h-4" />
              </Link>
              <button
                onClick={() => logout()}
                className="p-1.5 rounded text-[#94A3B8] hover:text-white hover:bg-sidebar-hover transition-colors"
                title="Log out"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>
        ) : (
          <button
            onClick={() => logout()}
            className="w-full flex justify-center p-2 text-[#94A3B8] hover:text-white hover:bg-sidebar-hover rounded transition-colors"
            title="Log out"
          >
            <LogOut className="w-5 h-5" />
          </button>
        )}

        {/* Collapse toggle */}
        <button
          onClick={onToggle}
          className="mt-2 w-full flex items-center justify-center p-2 text-[#94A3B8] hover:text-white hover:bg-sidebar-hover rounded transition-colors"
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        </button>
      </div>
    </aside>
  )
}
