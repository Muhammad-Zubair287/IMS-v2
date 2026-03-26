import { lazy, Suspense } from 'react'
import {
  createRouter,
  createRootRoute,
  createRoute,
  redirect,
  Outlet,
} from '@tanstack/react-router'
import { PLATFORM_PERMISSIONS } from '@/constants/platform'
import { useAdminAuthStore } from '@/store/adminAuthStore'
import { PortalLayout } from '@/components/layout/PortalLayout'
import type { PlatformPermission } from '@/types'

const PortalLoginPage = lazy(() => import('@/pages/auth/PortalLoginPage'))
const PlatformDashboardPage = lazy(() => import('@/pages/dashboard/PlatformDashboardPage'))
const TenantListPage = lazy(() => import('@/pages/tenants/TenantListPage'))
const TenantDetailPage = lazy(() => import('@/pages/tenants/TenantDetailPage'))
const CreateTenantPage = lazy(() => import('@/pages/tenants/CreateTenantPage'))
const BillingOperationsPage = lazy(() => import('@/pages/billing/BillingOperationsPage'))
const FeatureFlagsPage = lazy(() => import('@/pages/flags/FeatureFlagsPage'))
const SystemMonitorPage = lazy(() => import('@/pages/system/SystemMonitorPage'))
const AnnouncementsPage = lazy(() => import('@/pages/communications/AnnouncementsPage'))
const AuditLogPage = lazy(() => import('@/pages/support/AuditLogPage'))
const PlatformUsersPage = lazy(() => import('@/pages/admin/PlatformUsersPage'))

function PageSuspense({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<div className="flex items-center justify-center h-64 text-sm text-gray-400">Loading…</div>}>
      {children}
    </Suspense>
  )
}

// ─── Root route ────────────────────────────────────────────────────────────
const rootRoute = createRootRoute({
  component: Outlet,
})

// ─── Login route (public) ──────────────────────────────────────────────────
const loginRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/login',
  component: () => <PageSuspense><PortalLoginPage /></PageSuspense>,
  beforeLoad: () => {
    const token = useAdminAuthStore.getState().accessToken
    if (token) throw redirect({ to: '/dashboard' })
  },
})

/**
 * Pathless layout route — wraps all authenticated pages without
 * consuming a path segment, avoiding the duplicate '/' route conflict.
 */
const appRoute = createRoute({
  getParentRoute: () => rootRoute,
  id: 'app',
  component: PortalLayout,
  beforeLoad: () => {
    const token = useAdminAuthStore.getState().accessToken
    if (!token) throw redirect({ to: '/login' })
  },
})

function requirePermission(permission: PlatformPermission) {
  const admin = useAdminAuthStore.getState().admin
  const permissions = admin?.permissions ?? []

  if (!permissions.includes(permission)) {
    throw redirect({ to: '/dashboard' })
  }
}

// ─── Index → redirect to dashboard ────────────────────────────────────────
const indexRoute = createRoute({
  getParentRoute: () => appRoute,
  path: '/',
  beforeLoad: () => { throw redirect({ to: '/dashboard' }) },
})

// ─── Dashboard ─────────────────────────────────────────────────────────────
const dashboardRoute = createRoute({
  getParentRoute: () => appRoute,
  path: 'dashboard',
  beforeLoad: () => {
    requirePermission(PLATFORM_PERMISSIONS.DASHBOARD_READ)
  },
  component: () => <PageSuspense><PlatformDashboardPage /></PageSuspense>,
})

// ─── Tenants ───────────────────────────────────────────────────────────────
const tenantListRoute = createRoute({
  getParentRoute: () => appRoute,
  path: 'tenants',
  beforeLoad: () => {
    requirePermission(PLATFORM_PERMISSIONS.TENANTS_READ)
  },
  component: () => <PageSuspense><TenantListPage /></PageSuspense>,
})

const createTenantRoute = createRoute({
  getParentRoute: () => appRoute,
  path: 'tenants/new',
  beforeLoad: () => {
    requirePermission(PLATFORM_PERMISSIONS.TENANTS_WRITE)
  },
  component: () => <PageSuspense><CreateTenantPage /></PageSuspense>,
})

const tenantDetailRoute = createRoute({
  getParentRoute: () => appRoute,
  path: 'tenants/$tenantId',
  beforeLoad: () => {
    requirePermission(PLATFORM_PERMISSIONS.TENANTS_READ)
  },
  component: () => <PageSuspense><TenantDetailPage /></PageSuspense>,
})

const billingRoute = createRoute({
  getParentRoute: () => appRoute,
  path: 'billing',
  beforeLoad: () => {
    requirePermission(PLATFORM_PERMISSIONS.BILLING_READ)
  },
  component: () => <PageSuspense><BillingOperationsPage /></PageSuspense>,
})

const flagsRoute = createRoute({
  getParentRoute: () => appRoute,
  path: 'flags',
  beforeLoad: () => {
    requirePermission(PLATFORM_PERMISSIONS.FLAGS_READ)
  },
  component: () => <PageSuspense><FeatureFlagsPage /></PageSuspense>,
})

const systemRoute = createRoute({
  getParentRoute: () => appRoute,
  path: 'system',
  beforeLoad: () => {
    requirePermission(PLATFORM_PERMISSIONS.SYSTEM_READ)
  },
  component: () => <PageSuspense><SystemMonitorPage /></PageSuspense>,
})

const communicationsRoute = createRoute({
  getParentRoute: () => appRoute,
  path: 'communications',
  beforeLoad: () => {
    requirePermission(PLATFORM_PERMISSIONS.COMMUNICATIONS_READ)
  },
  component: () => <PageSuspense><AnnouncementsPage /></PageSuspense>,
})

const supportRoute = createRoute({
  getParentRoute: () => appRoute,
  path: 'support',
  beforeLoad: () => {
    requirePermission(PLATFORM_PERMISSIONS.AUDIT_READ)
  },
  component: () => <PageSuspense><AuditLogPage /></PageSuspense>,
})

const adminRoute = createRoute({
  getParentRoute: () => appRoute,
  path: 'admin',
  beforeLoad: () => {
    requirePermission(PLATFORM_PERMISSIONS.USERS_READ)
  },
  component: () => <PageSuspense><PlatformUsersPage /></PageSuspense>,
})

// ─── Router ────────────────────────────────────────────────────────────────
const routeTree = rootRoute.addChildren([
  loginRoute,
  appRoute.addChildren([
    indexRoute,
    dashboardRoute,
    tenantListRoute,
    createTenantRoute,
    tenantDetailRoute,
    billingRoute,
    flagsRoute,
    systemRoute,
    communicationsRoute,
    supportRoute,
    adminRoute,
  ]),
])

export const router = createRouter({ routeTree })

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router
  }
}
