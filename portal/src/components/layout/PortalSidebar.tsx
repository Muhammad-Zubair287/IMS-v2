import { Link, useRouterState } from '@tanstack/react-router'
import { BellRing, Building2, Gauge, LayoutDashboard, Megaphone, ShieldCheck, Users, Wrench } from 'lucide-react'
import { cn } from '@/lib/utils'
import { PLATFORM_PERMISSIONS } from '@/constants/platform'
import { usePlatformAccess } from '@/hooks/usePlatformAccess'

const NAV_GROUPS = [
  {
    label: 'Overview',
    items: [
      {
        to: '/dashboard',
        label: 'Dashboard',
        icon: LayoutDashboard,
        requiredPermission: PLATFORM_PERMISSIONS.DASHBOARD_READ,
      },
    ],
  },
  {
    label: 'Tenants',
    items: [
      {
        to: '/tenants',
        label: 'Tenants',
        icon: Building2,
        requiredPermission: PLATFORM_PERMISSIONS.TENANTS_READ,
      },
    ],
  },
  {
    label: 'Billing',
    items: [
      {
        to: '/billing',
        label: 'Billing',
        icon: Gauge,
        requiredPermission: PLATFORM_PERMISSIONS.BILLING_READ,
      },
    ],
  },
  {
    label: 'System',
    items: [
      {
        to: '/flags',
        label: 'Feature Flags',
        icon: Wrench,
        requiredPermission: PLATFORM_PERMISSIONS.FLAGS_READ,
      },
      {
        to: '/system',
        label: 'System Monitor',
        icon: BellRing,
        requiredPermission: PLATFORM_PERMISSIONS.SYSTEM_READ,
      },
    ],
  },
  {
    label: 'Communications',
    items: [
      {
        to: '/communications',
        label: 'Announcements',
        icon: Megaphone,
        requiredPermission: PLATFORM_PERMISSIONS.COMMUNICATIONS_READ,
      },
    ],
  },
  {
    label: 'Support',
    items: [
      {
        to: '/support',
        label: 'Audit Log',
        icon: ShieldCheck,
        requiredPermission: PLATFORM_PERMISSIONS.AUDIT_READ,
      },
    ],
  },
  {
    label: 'Admin',
    items: [
      {
        to: '/admin',
        label: 'Platform Users',
        icon: Users,
        requiredPermission: PLATFORM_PERMISSIONS.USERS_READ,
      },
    ],
  },
] as const

export function PortalSidebar() {
  const routerState = useRouterState()
  const pathname = routerState.location.pathname
  const { hasPermission } = usePlatformAccess()

  const visibleGroups = NAV_GROUPS
    .map(group => ({
      ...group,
      items: group.items.filter(item => hasPermission(item.requiredPermission)),
    }))
    .filter(group => group.items.length > 0)

  return (
    <aside className="w-56 shrink-0 bg-sidebar flex flex-col py-4">
      {/* Logo area */}
      <div className="px-4 mb-6">
        <div className="flex items-center gap-2">
          <div className="h-8 w-8 rounded-lg bg-accent flex items-center justify-center">
            <span className="text-white text-sm font-bold">P</span>
          </div>
          <span className="text-white text-sm font-semibold">Portal</span>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-2">
        {visibleGroups.map((group) => (
          <div key={group.label} className="mb-4">
            <p className="px-2 pb-1 text-[11px] font-semibold uppercase tracking-wide text-gray-500">{group.label}</p>
            <div className="space-y-1">
              {group.items.map(({ to, label, icon: Icon }) => {
                const isActive = pathname === to || pathname.startsWith(`${to}/`)
                return (
                  <Link
                    key={to}
                    to={to}
                    className={cn(
                      'flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors',
                      isActive
                        ? 'bg-accent text-white'
                        : 'text-gray-400 hover:bg-white/10 hover:text-white',
                    )}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    {label}
                  </Link>
                )
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Footer */}
      <div className="px-4 pt-4 border-t border-white/10">
        <p className="text-gray-500 text-xs">IMS V2 &copy; {new Date().getFullYear()}</p>
      </div>
    </aside>
  )
}
