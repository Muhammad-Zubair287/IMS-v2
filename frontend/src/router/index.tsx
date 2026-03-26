import { createRouter, createRootRoute, createRoute, Outlet, redirect } from '@tanstack/react-router'
import { lazy, Suspense } from 'react'
import AppLayout from '@/components/layout/AppLayout/AppLayout'
import { useAuthStore } from '@/store/authStore'

// Pages — lazy-loaded per spec (React.lazy all pages)
const LoginPage       = lazy(() => import('@/pages/auth/LoginPage'))
const OnboardingPage  = lazy(() => import('@/pages/onboarding/OnboardingPage'))
const DashboardPage   = lazy(() => import('@/pages/dashboard/DashboardPage'))
const ProductsPage    = lazy(() => import('@/pages/products/ProductsPage'))
const ProductDetailPage = lazy(() => import('@/pages/products/ProductDetailPage'))
const ProductFormPage = lazy(() => import('@/pages/products/ProductFormPage'))
const AccountPage     = lazy(() => import('@/pages/account/AccountPage'))
const BillingPage     = lazy(() => import('@/pages/account/BillingPage'))
const SecuritySettingsPage = lazy(() => import('@/pages/account/SecuritySettingsPage'))
const SsoSettingsPage = lazy(() => import('@/pages/account/SsoSettingsPage'))
const WarehousesPage  = lazy(() => import('@/pages/warehouses/WarehousesPage'))
const WarehouseDetailPage = lazy(() => import('@/pages/warehouses/WarehouseDetailPage'))
const WarehouseFormPage = lazy(() => import('@/pages/warehouses/WarehouseFormPage'))
const TransactionsPage = lazy(() => import('@/pages/transactions/TransactionsPage'))
const TransfersPage   = lazy(() => import('@/pages/transfers/TransfersPage'))
const StockTakePage   = lazy(() => import('@/pages/stock-take/StockTakePage'))
const SuppliersPage   = lazy(() => import('@/pages/suppliers/SuppliersPage'))
const PurchaseOrdersPage = lazy(() => import('@/pages/purchase-orders/PurchaseOrdersPage'))
const GrnsPage        = lazy(() => import('@/pages/grns/GrnsPage'))
const ReportsPage     = lazy(() => import('@/pages/reports/ReportsPage'))
const AnalyticsPage   = lazy(() => import('@/pages/analytics/AnalyticsPage'))
const AnalyticsStockMovementPage = lazy(() => import('@/pages/analytics/AnalyticsStockMovementPage'))
const AnalyticsWarehousesPage = lazy(() => import('@/pages/analytics/AnalyticsWarehousesPage'))
const AnalyticsSuppliersPage = lazy(() => import('@/pages/analytics/AnalyticsSuppliersPage'))
const AnalyticsAiPage = lazy(() => import('@/pages/analytics/AnalyticsAiPage'))
const IntegrationsPage = lazy(() => import('@/pages/integrations/IntegrationsPage'))
const AmazonIntegrationPage = lazy(() => import('@/pages/integrations/AmazonIntegrationPage'))
const ShopifyIntegrationPage = lazy(() => import('@/pages/integrations/ShopifyIntegrationPage'))
const ErpIntegrationPage = lazy(() => import('@/pages/integrations/ErpIntegrationPage'))
const IntegrationMappingsPage = lazy(() => import('@/pages/integrations/IntegrationMappingsPage'))
const IntegrationSyncLogPage = lazy(() => import('@/pages/integrations/IntegrationSyncLogPage'))
const IoTPage         = lazy(() => import('@/pages/iot/IoTPage'))
const WebhooksPage    = lazy(() => import('@/pages/webhooks/WebhooksPage'))
const ApiKeysPage     = lazy(() => import('@/pages/settings/ApiKeysPage'))
const NewApiKeyPage   = lazy(() => import('@/pages/settings/NewApiKeyPage'))
const NotificationSettingsPage = lazy(() => import('@/pages/settings/NotificationSettingsPage'))
const GdprControlsPage = lazy(() => import('@/pages/settings/GdprControlsPage'))
const CustomFieldsPage = lazy(() => import('@/pages/settings/CustomFieldsPage'))
const WhiteLabelPage = lazy(() => import('@/pages/settings/WhiteLabelPage'))
const UsersPage       = lazy(() => import('@/pages/users/UsersPage'))
const InviteUserPage  = lazy(() => import('@/pages/users/InviteUserPage'))
const UserDetailPage  = lazy(() => import('@/pages/users/UserDetailPage'))
const AuditLogPage    = lazy(() => import('@/pages/audit-log/AuditLogPage'))
const NotificationsPage = lazy(() => import('@/pages/notifications/NotificationsPage'))
const ForgotPasswordPage = lazy(() => import('@/pages/auth/ForgotPasswordPage'))
const ResetPasswordPage  = lazy(() => import('@/pages/auth/ResetPasswordPage'))
const VerifyEmailPage = lazy(() => import('@/pages/auth/VerifyEmailPage'))

const PageFallback = () => (
  <div className="flex h-full items-center justify-center py-20">
    <div className="animate-spin w-6 h-6 rounded-full border-2 border-accent border-t-transparent" />
  </div>
)

// ── Root Route ──
const rootRoute = createRootRoute({
  component: () => (
    <Suspense fallback={<PageFallback />}>
      <Outlet />
    </Suspense>
  ),
})

// ── Auth Guard: redirect / to /login ──
const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/',
  beforeLoad: () => {
    const token = useAuthStore.getState().accessToken
    if (token) throw redirect({ to: '/dashboard' })
    throw redirect({ to: '/login' })
  },
})

// ── Login Route — redirect to /dashboard if already authenticated ──
const loginRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/login',
  beforeLoad: () => {
    const token = useAuthStore.getState().accessToken
    if (token) throw redirect({ to: '/dashboard' })
  },
  component: LoginPage,
})

// ── Signup / Onboarding Route — redirect to /dashboard if already authenticated ──
const signupRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/signup',
  beforeLoad: () => {
    const token = useAuthStore.getState().accessToken
    if (token) throw redirect({ to: '/dashboard' })
  },
  component: OnboardingPage,
})

// ── Forgot Password Route — public, no auth guard ──
const forgotPasswordRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/forgot-password',
  beforeLoad: () => {
    const token = useAuthStore.getState().accessToken
    if (token) throw redirect({ to: '/dashboard' })
  },
  component: ForgotPasswordPage,
})

// ── Reset Password Route — public, token in query string ──
const resetPasswordRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/reset-password',
  component: ResetPasswordPage,
})

// ── Verify Email Route — public, token in query string ──
const verifyEmailRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/verify-email',
  component: VerifyEmailPage,
})

// ── Authenticated Layout Route — all child routes require auth ──
const authenticatedRoute = createRoute({
  getParentRoute: () => rootRoute,
  id: '_authenticated',
  beforeLoad: () => {
    const token = useAuthStore.getState().accessToken
    if (!token) throw redirect({ to: '/login' })
  },
  component: AppLayout,
})

// ── Authenticated child routes ──
const dashboardRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/dashboard',
  component: DashboardPage,
})

const productsRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/products',
  component: ProductsPage,
})

const productCreateRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/products/new',
  component: ProductFormPage,
})

const productDetailRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/products/:productId',
  component: ProductDetailPage,
})

const productEditRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/products/:productId/edit',
  component: ProductFormPage,
})

const accountRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/account',
  component: AccountPage,
})

const securitySettingsRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/account/security',
  component: SecuritySettingsPage,
})

const billingRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/account/billing',
  component: BillingPage,
})

const ssoSettingsRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/account/sso',
  component: SsoSettingsPage,
})

const warehousesRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/warehouses',
  component: WarehousesPage,
})

const warehouseCreateRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/warehouses/new',
  component: WarehouseFormPage,
})

const warehouseDetailRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/warehouses/:warehouseId',
  component: WarehouseDetailPage,
})

const warehouseEditRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/warehouses/:warehouseId/edit',
  component: WarehouseFormPage,
})

const transactionsRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/transactions',
  component: TransactionsPage,
})

const transfersRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/transfers',
  component: TransfersPage,
})

const stockTakeRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/stock-take',
  component: StockTakePage,
})

const suppliersRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/suppliers',
  component: SuppliersPage,
})

const purchaseOrdersRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/purchase-orders',
  component: PurchaseOrdersPage,
})

const grnsRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/grns',
  component: GrnsPage,
})

const reportsRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/reports',
  component: ReportsPage,
})

const analyticsRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/analytics',
  component: AnalyticsPage,
})

const analyticsStockMovementRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/analytics/stock-movement',
  component: AnalyticsStockMovementPage,
})

const analyticsWarehousesRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/analytics/warehouses',
  component: AnalyticsWarehousesPage,
})

const analyticsSuppliersRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/analytics/suppliers',
  component: AnalyticsSuppliersPage,
})

const analyticsAiRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/analytics/ai',
  component: AnalyticsAiPage,
})

const integrationsRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/integrations',
  component: IntegrationsPage,
})

const amazonIntegrationRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/integrations/amazon',
  component: AmazonIntegrationPage,
})

const shopifyIntegrationRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/integrations/shopify',
  component: ShopifyIntegrationPage,
})

const erpIntegrationRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/integrations/erp',
  component: ErpIntegrationPage,
})

const integrationMappingsRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/integrations/:id/mappings',
  component: IntegrationMappingsPage,
})

const integrationSyncLogRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/integrations/:id/sync-log',
  component: IntegrationSyncLogPage,
})

const iotRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/iot',
  component: IoTPage,
})

const webhooksRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/webhooks',
  component: WebhooksPage,
})

const apiKeysRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/settings/api-keys',
  component: ApiKeysPage,
})

const newApiKeyRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/settings/api-keys/new',
  component: NewApiKeyPage,
})

const notificationSettingsRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/settings/notifications',
  component: NotificationSettingsPage,
})

const gdprControlsRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/settings/gdpr',
  component: GdprControlsPage,
})

const customFieldsRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/settings/custom-fields',
  component: CustomFieldsPage,
})

const whiteLabelRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/settings/white-label',
  component: WhiteLabelPage,
})

const usersRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/users',
  component: UsersPage,
})

const usersInviteRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/users/new',
  component: InviteUserPage,
})

const userDetailRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/users/:userId',
  component: UserDetailPage,
})

const auditLogRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/audit-log',
  component: AuditLogPage,
})

const notificationsRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/notifications',
  component: NotificationsPage,
})

const routeTree = rootRoute.addChildren([
  indexRoute,
  loginRoute,
  signupRoute,
  forgotPasswordRoute,
  resetPasswordRoute,
  verifyEmailRoute,
  authenticatedRoute.addChildren([
    dashboardRoute,
    productsRoute,
    productCreateRoute,
    productDetailRoute,
    productEditRoute,
    accountRoute,
    billingRoute,
    securitySettingsRoute,
    ssoSettingsRoute,
    warehousesRoute,
    warehouseCreateRoute,
    warehouseDetailRoute,
    warehouseEditRoute,
    transactionsRoute,
    transfersRoute,
    stockTakeRoute,
    suppliersRoute,
    purchaseOrdersRoute,
    grnsRoute,
    reportsRoute,
    analyticsRoute,
    analyticsStockMovementRoute,
    analyticsWarehousesRoute,
    analyticsSuppliersRoute,
    analyticsAiRoute,
    integrationsRoute,
    amazonIntegrationRoute,
    shopifyIntegrationRoute,
    erpIntegrationRoute,
    integrationMappingsRoute,
    integrationSyncLogRoute,
    iotRoute,
    webhooksRoute,
    apiKeysRoute,
    newApiKeyRoute,
    notificationSettingsRoute,
    gdprControlsRoute,
    customFieldsRoute,
    whiteLabelRoute,
    usersRoute,
    usersInviteRoute,
    userDetailRoute,
    auditLogRoute,
    notificationsRoute,
  ]),
])

export const router = createRouter({ routeTree })

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router
  }
}

