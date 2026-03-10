# IMS V2 — AI Agent Onboarding Guide

> **Read this file completely before writing any code.**
> This is the single authoritative reference for all AI tools (Cursor, GitHub Copilot, Claude Projects, ChatGPT, etc.) working on this codebase.

---

## 1. Project Overview

**Product:** IMS V2 — Enterprise Inventory Management System (SaaS, multi-tenant)
**Type:** Full-stack web application
**Users:** Warehouse admins, managers, floor staff, analysts, platform operators
**Scale:** 1,000+ tenants · up to 50,000 products per tenant
**API Base:** `/api/v2`

---

## 2. Conflict Resolution Rule — READ FIRST

This project has THREE sources of rules:
1. `IMS_V2_AI_Prompts_Native.md` — **THE AUTHORITATIVE SPEC. Always wins.**
2. `backend/.cursorrules` — Follow unless it conflicts with #1.
3. `frontend/.cursorrules` — Follow unless it conflicts with #1.

**Known conflict:** `frontend/.cursorrules` says Formik + Yup for forms.
**Resolution:** The spec says React Hook Form + Zod. **Use React Hook Form + Zod.**

> When in doubt: **IMS_V2_AI_Prompts_Native.md wins.**

---

## 3. Subscription Tiers — Enforce in EVERY Feature

| Tier | Warehouses | Users | SKUs | Key Features |
|---|---|---|---|---|
| **Starter** | 1 | 5 | 500 | Basic transactions, camera scan |
| **Growth** | 10 | 20 | 5,000 | Transfers, stock takes, suppliers, Amazon SP-API, Shopify, reports |
| **Enterprise** | Unlimited | Unlimited | Unlimited | IoT/RFID, AI forecasting, SSO, SOC 2, ERP integrations, webhooks, custom fields, platform API |

Before implementing any feature, confirm: which tier is it available on? Enforce it with `featureGuard()` (backend) **and** `useFeature()` (frontend). **Never bypass. Never skip.**

---

## 4. Technology Stack — NEVER Suggest Alternatives

### Frontend (`frontend/`)
| Concern | Library |
|---|---|
| Framework | React 18+ |
| Language | TypeScript 5.x strict |
| Build | Vite |
| Styling | Tailwind CSS (no CSS modules, no styled-components) |
| Routing | TanStack Router |
| Server State | TanStack Query v5 |
| Client State | Zustand |
| Forms | React Hook Form + Zod |
| Charts | Recharts (no other chart library) |
| Icons | Lucide React (no other icon library) |
| Animations | Framer Motion (no other animation library) |
| HTTP | Axios (shared instance in `src/lib/axios.ts`) |
| Component Primitives | shadcn/ui |

### Backend (`backend/`)
| Concern | Library |
|---|---|
| Runtime | Node.js 20 LTS |
| Language | TypeScript strict |
| Framework | Express.js |
| Database | MongoDB Atlas (Mongoose) |
| Cache / Sessions | Redis 7 (ioredis) |
| Job Queues | Bull v4 |
| Real-time | Socket.io 4.x |
| Auth | JWT RS256 |
| Billing | Stripe SDK |
| Email | SendGrid |
| Secrets | HashiCorp Vault |
| Search | Elasticsearch 8 |
| Validation | Zod |
| Security | helmet.js + express-rate-limit |

### Infrastructure
| Concern | Tool |
|---|---|
| Containers | Docker + Kubernetes |
| File Storage | AWS S3 + CloudFront |
| CI/CD | GitHub Actions |
| Local Dev | `docker-compose.yml` (MongoDB 7, Redis 7, Elasticsearch 8.13) |

---

## 5. Design System Tokens — Always Use These

```
Font:        Inter
             font-feature-settings:'tnum' on ALL numeric text

Colors:
  Page bg:   #F9FAFB   (bg-gray-50)
  Cards:     #FFFFFF + shadow-sm
  Sidebar:   #0F1E35
  Accent:    #2563EB   (blue-600)
  Success:   #16A34A   (green-600)
  Warning:   #D97706   (amber-600)
  Danger:    #DC2626   (red-600)

Spacing:     Strict 4px grid
             p-1=4px · p-2=8px · p-4=16px · p-6=24px

Breakpoints: sm=640 md=768 lg=1024 xl=1280 2xl=1440
             Primary target: 1440px
```

**Rules:**
- Use only Tailwind classes matching the design tokens above.
- No arbitrary Tailwind values (e.g. `w-[347px]` is forbidden).
- All numeric/financial text must have `font-feature-settings:'tnum'` (Tailwind: `tabular-nums`).

---

## 6. Architecture Rules — NEVER VIOLATE

### 6.1 Multi-tenancy
- **EVERY** MongoDB query must include `tenantId`.
- Use `BaseRepository` (`backend/src/repositories/BaseRepository.ts`) for all DB access — it auto-injects `tenantId` on every query.
- Zero raw Mongoose queries without `tenantId`. Zero.

### 6.2 Authentication
- JWT RS256 algorithm only.
- **Access token:** 15-minute expiry. Stored **in-memory only** (Zustand `authStore`). **NEVER in localStorage. NEVER in sessionStorage.**
- **Refresh token:** 30-day expiry. Stored in **HttpOnly + Secure + SameSite=Strict cookie** only.
- On 401 response: call `/auth/refresh` once, retry original request. If refresh fails → redirect to login.
- Refresh + retry logic lives in `frontend/src/lib/axios.ts` interceptors.

### 6.3 Subscription Enforcement (Triple Layer — All Three Required)
1. **Backend route:** `featureGuard('featureName', 'minTier')` middleware on every protected route.
2. **Backend service:** Check tier in service layer before execution.
3. **Frontend:** `useFeature('featureName')` hook before rendering locked UI.

When a feature is locked: show `<LockedFeatureCard />`. **Never a 404. Never an error page.**

### 6.4 API Design
```
Method  Body required?  Idempotency-Key?
POST    yes             yes — X-Idempotency-Key header required
PUT     yes             optional
PATCH   yes             optional
DELETE  no              optional
GET     no              no

Pagination: cursor-based (not page/offset)

Success response:
{ "success": true, "data": T, "meta": { "cursor": string, "total": number } }

Error response:
{ "success": false, "error": { "code": "ERROR_CODE", "message": "Human readable" } }

Money:  integers in cents/pence (never floats, never strings)
Dates:  ISO 8601 strings (e.g. "2026-03-10T12:00:00.000Z")
```

### 6.5 Security (all required, not optional)
- Zod schema validation on **all** server-side inputs (body, query, params).
- `helmet.js` on all responses.
- CORS whitelist only (from `CORS_ALLOWED_ORIGINS` env var).
- `authLimiter` on `/api/v2/auth/*` routes (20 req / 15min per IP).
- `apiLimiter` on all `/api/v2/*` routes (200 req / min per IP).
- Audit log every mutation (POST/PUT/PATCH/DELETE) via `auditLog()` middleware — no exceptions.

---

## 7. Backend Code Standards

### 7.1 Three-Layer Architecture (strict, no shortcuts)
```
Request → Route → Controller → Service → Repository → Database
                                        ↑ BaseRepository (auto tenantId)
```
- **Controller:** Validate input (via `validate()` middleware), call service, return response. No business logic.
- **Service:** Business logic, emit events, call repository. No direct DB access.
- **Repository:** Extends `BaseRepository`. All DB queries here only.

### 7.2 Module Structure
Each backend module lives in `backend/src/modules/[name]/` and must contain:
```
[name].routes.ts       — Express Router, middleware chain per route
[name].controller.ts   — Request/response handling
[name].service.ts      — Business logic
[name].repository.ts   — DB access (extends BaseRepository)
[name].schema.ts       — Zod validation schemas
[name].types.ts        — TypeScript interfaces/types
```

### 7.3 Middleware Chain per Route
```typescript
router.post(
  '/path',
  authenticate(),
  featureGuard('feature', 'tier'),
  authorize([ROLES.ADMIN, ROLES.MANAGER]),
  validate(myZodSchema),
  asyncHandler(controller.method),
)
```

### 7.4 Database Indexes (required on every model)
```typescript
// Compound indexes — ALWAYS include these for multi-tenant queries
schema.index({ tenantId: 1, sku: 1 }, { unique: true })
schema.index({ tenantId: 1, productId: 1 })
schema.index({ tenantId: 1, warehouseId: 1 })
```

### 7.5 General Rules
- DRY, KISS, YAGNI, SRP, Separation of Concerns.
- `try/catch` everywhere async. Never swallow errors silently.
- Constants/enums for all status, type, and role fields (from `src/constants/index.ts`).
- `asyncHandler()` wrapper on every route handler.
- Select only required DB fields (never `find({})` without field projection on large collections).
- No backward-breaking changes to existing endpoints.
- Environment variables for all secrets/config (never hardcode).
- Dry-run analysis before any change: trace data path → identify affected components.
- Cron jobs documented in code and `backend/.cursorrules`. Never use cron for user-triggered flows.

---

## 8. Frontend Code Standards

### 8.1 Feature Folder Structure (mandatory)
```
frontend/src/features/[name]/
  components/   — React components specific to this feature
  hooks/        — Custom TanStack Query hooks (useProducts, useTransactions, etc.)
  api/          — API service functions using shared Axios instance
  types/        — TypeScript interfaces in types.ts
  utils/        — Feature-specific helpers
```

### 8.2 Data Fetching Rules
- **All** server data: TanStack Query (`useQuery`, `useMutation`).
- All fetching logic must be in custom hooks (`useProducts`, `useTransactions`, etc.) inside `hooks/`.
- **Zero** inline API calls in components.
- All API functions in `api/` folder, using the shared Axios instance from `src/lib/axios.ts`.
- All endpoints from `src/constants/endpoints.ts`. **Never hardcode endpoint strings.**

### 8.3 Forms
- React Hook Form + Zod (NOT Formik, NOT Yup).
- Zod schemas in a dedicated `schema.ts` file inside the feature folder.
- Never define validation logic inside component files.

### 8.4 TypeScript
- Strict mode. No `any`. No `@ts-ignore`.
- All types/interfaces in dedicated `types.ts` files, never inline in components.
- All constants in `constants.ts` files, never hardcoded.

### 8.5 Components
- Functional components only. No class components.
- All props typed via interfaces in a separate file.
- Styling: Tailwind CSS utility classes only. No inline styles. No CSS modules.
- All event handlers/helpers in separate files — no non-trivial logic in component bodies.
- Export components from `index.ts` file in feature/component folder.
- Every data-dependent component must have: **loading state + empty state + error state**.

### 8.6 Performance
- `React.lazy()` wrapping for **all** page-level components (`src/pages/`).
- Debounce search inputs at 500ms.
- `tabular-nums` (font-feature-settings:'tnum') on all numeric/financial text.

### 8.7 Subscription Gating
```typescript
// Always check before rendering locked feature UI
const canUseReports = useFeature('reports')
if (!canUseReports) return <LockedFeatureCard feature="reports" requiredTier="growth" />
```

### 8.8 State Management
- **Server state:** TanStack Query.
- **Auth:** Zustand `authStore` — access token in-memory, user object.
- **UI state:** Zustand `uiStore` — sidebar collapsed, modals.
- **Notifications:** Zustand `notificationStore` — unread count.
- No prop-drilling beyond 2 levels — use Zustand or TanStack Query.

---

## 9. Folder Structure Reference

```
IMS/
├── AGENTS.md                          ← This file. Read first.
├── IMS_V2_AI_Prompts_Native.md        ← Authoritative spec. Read this.
├── IMS_V2_Full_Spec.md                ← Full product spec.
├── docker-compose.yml                 ← Local dev: MongoDB, Redis, Elasticsearch
├── .github/workflows/                 ← CI/CD pipelines
├── docker/                            ← Dockerfile(s)
├── k8s/                               ← Kubernetes manifests
│
├── backend/
│   ├── .cursorrules                   ← Backend coding standards (follow + defer to spec)
│   ├── .env.example                   ← All required env vars
│   ├── nodemon.json                   ← ts-node + tsconfig-paths dev server
│   ├── tsconfig.json                  ← TypeScript strict, commonjs, @/* → src/*
│   ├── package.json
│   └── src/
│       ├── server.ts                  ← Entry point: DB, Redis, Socket, Queues, listen
│       ├── app.ts                     ← Express app: middleware chain + all routers
│       ├── config/
│       │   ├── database.ts            ← Mongoose connection
│       │   └── redis.ts               ← ioredis client + getRedisClient()
│       ├── constants/
│       │   └── index.ts               ← ROLES, TIERS, FEATURES, TRANSACTION_TYPES enums
│       ├── middleware/
│       │   ├── authenticate.ts        ← JWT RS256 verify + Redis blacklist check
│       │   ├── authorize.ts           ← Role-based access control
│       │   ├── featureGuard.ts        ← Subscription tier enforcement
│       │   ├── validate.ts            ← Zod request validation
│       │   ├── rateLimiter.ts         ← authLimiter (20/15min) + apiLimiter (200/min)
│       │   ├── auditLog.ts            ← Fire-and-forget audit queue on every mutation
│       │   └── errorHandler.ts        ← Global error handler (MUST be last in app.ts)
│       ├── models/                    ← Mongoose models (to be created)
│       ├── modules/                   ← Feature modules
│       │   ├── auth/
│       │   ├── products/
│       │   ├── warehouses/
│       │   ├── transactions/
│       │   ├── suppliers/
│       │   ├── users/
│       │   ├── reports/
│       │   ├── analytics/
│       │   ├── notifications/
│       │   ├── audit/
│       │   ├── billing/
│       │   ├── webhooks/
│       │   └── integrations/
│       │       ├── amazon/
│       │       ├── shopify/
│       │       ├── erp/
│       │       └── iot/
│       ├── queues/
│       │   ├── index.ts               ← importQueue, emailQueue, webhookQueue, reportQueue, syncQueue, auditQueue
│       │   └── workers/               ← Bull job processors
│       ├── repositories/
│       │   └── BaseRepository.ts      ← Abstract base — auto-injects tenantId on ALL queries
│       ├── services/                  ← Shared services (cross-module)
│       ├── socket/
│       │   └── socketServer.ts        ← Socket.io init + tenant/user room joins
│       ├── types/
│       │   └── express.d.ts           ← Augments Express.User with sub, tenantId, role, tier, etc.
│       └── utils/
│           ├── apiResponse.ts         ← sendSuccess<T>() + sendError() helpers
│           ├── asyncHandler.ts        ← Wraps async handlers, forwards errors to Express
│           └── errors.ts              ← AppError, NotFoundError, ForbiddenError, FeatureLockedError, etc.
│
└── frontend/
    ├── .cursorrules                   ← Frontend coding standards (follow + defer to spec)
    ├── .env.example
    ├── index.html
    ├── vite.config.ts
    ├── tailwind.config.js             ← Design tokens hardcoded here
    ├── tsconfig.json                  ← Strict, @/* → src/*
    ├── package.json
    └── src/
        ├── main.tsx                   ← App entry: QueryClient + RouterProvider
        ├── index.css                  ← @tailwind directives + .tabular-nums
        ├── vite-env.d.ts              ← /// <reference types="vite/client" />
        ├── api/                       ← API service functions (use shared axios, endpoint constants)
        ├── assets/
        │   ├── fonts/
        │   └── images/
        ├── components/
        │   ├── common/
        │   │   ├── LockedFeatureCard/ ← Shown for locked tier features (NEVER 404/error)
        │   │   ├── LockedFeatureButton/
        │   │   └── UpgradeBadge/
        │   └── layout/
        │       ├── AppLayout/
        │       ├── Header/
        │       └── Sidebar/           ← bg-[#0F1E35]
        ├── constants/
        │   ├── endpoints.ts           ← ALL API endpoint constants (never hardcode in api/ files)
        │   ├── features.ts            ← FEATURES enum + TIERS enum + FEATURE_TIER_MAP
        │   └── index.ts               ← Re-exports
        ├── context/                   ← React contexts (if needed beyond Zustand)
        ├── features/                  ← Feature modules (each: components/ hooks/ api/ types/ utils/)
        │   ├── auth/
        │   ├── dashboard/
        │   ├── products/
        │   ├── warehouses/
        │   ├── transactions/
        │   ├── suppliers/
        │   ├── users/
        │   ├── reports/
        │   ├── analytics/
        │   ├── notifications/
        │   ├── audit/
        │   ├── onboarding/
        │   ├── account/
        │   └── integrations/
        │       ├── amazon/
        │       ├── shopify/
        │       ├── erp/
        │       └── iot/
        ├── hooks/                     ← Shared cross-feature custom hooks
        │   └── useFeature.ts          ← Returns boolean; gates subscription features
        ├── lib/
        │   ├── axios.ts               ← Shared Axios instance + 401→refresh→retry interceptor
        │   ├── queryClient.ts         ← TanStack QueryClient (staleTime 5min, retry 1)
        │   └── utils.ts               ← cn() helper (clsx + tailwind-merge)
        ├── pages/                     ← Route-level components (React.lazy wrapped in router)
        │   ├── auth/LoginPage.tsx
        │   └── dashboard/DashboardPage.tsx
        ├── router/
        │   └── index.tsx              ← TanStack Router — rootRoute + all page routes
        ├── store/
        │   ├── authStore.ts           ← { accessToken (in-memory!), user, setAccessToken, clearAuth }
        │   ├── uiStore.ts             ← { sidebarCollapsed, toggleSidebar }
        │   └── notificationStore.ts   ← { unreadCount, setUnreadCount, incrementUnread }
        └── types/
            ├── api.types.ts           ← ApiSuccess<T>, ApiError, ApiMeta, PaginationParams
            ├── auth.types.ts          ← AuthUser, UserRole, TierLimits, LoginRequest/Response
            ├── product.types.ts       ← Product, ProductStatus, WarehouseStock
            ├── transaction.types.ts   ← Transaction, TransactionType, TransactionStatus
            └── index.ts               ← Re-exports all types
```

---

## 10. Key File Locations Quick Reference

| What you need | File |
|---|---|
| All API endpoint strings | `frontend/src/constants/endpoints.ts` |
| Feature flags + tier map | `frontend/src/constants/features.ts` |
| Shared HTTP client | `frontend/src/lib/axios.ts` |
| Auth state (in-memory token) | `frontend/src/store/authStore.ts` |
| Feature gate hook | `frontend/src/hooks/useFeature.ts` |
| Express app + middleware | `backend/src/app.ts` |
| All DB models | `backend/src/models/` |
| Base repository (tenantId) | `backend/src/repositories/BaseRepository.ts` |
| Auth middleware | `backend/src/middleware/authenticate.ts` |
| Feature guard middleware | `backend/src/middleware/featureGuard.ts` |
| Zod validation middleware | `backend/src/middleware/validate.ts` |
| Rate limiter middleware | `backend/src/middleware/rateLimiter.ts` |
| Audit log middleware | `backend/src/middleware/auditLog.ts` |
| Error classes | `backend/src/utils/errors.ts` |
| API response helpers | `backend/src/utils/apiResponse.ts` |
| Bull queues | `backend/src/queues/index.ts` |
| Socket.io server | `backend/src/socket/socketServer.ts` |
| Express type augments | `backend/src/types/express.d.ts` |
| All backend enums | `backend/src/constants/index.ts` |

---

## 11. Response Format — Always Follow This Exactly

### Success
```json
{ "success": true, "data": { ... }, "meta": { "cursor": "abc", "total": 100 } }
```
Use `sendSuccess(res, data, meta?)` from `backend/src/utils/apiResponse.ts`.

### Error
```json
{ "success": false, "error": { "code": "NOT_FOUND", "message": "Product not found" } }
```
Use `sendError(res, statusCode, code, message)` from `backend/src/utils/apiResponse.ts`.
Or throw an `AppError` subclass and let `errorHandler` handle it.

### Error Codes Reference
```
UNAUTHORIZED        401  — Not authenticated
FORBIDDEN           403  — Authenticated but lacks permission
FEATURE_LOCKED      403  — Feature not in current subscription tier
NOT_FOUND           404  — Resource does not exist
VALIDATION_ERROR    400  — Zod validation failure (includes field-level errors)
DUPLICATE_ENTITY    409  — Unique constraint violated
RATE_LIMITED        429  — Rate limit exceeded
INTERNAL_ERROR      500  — Unhandled exception
```

---

## 12. Env Variables Reference

### Backend (`.env.example`)
```
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://localhost:27017/ims_v2
REDIS_URL=redis://localhost:6379
JWT_PRIVATE_KEY_PATH=./keys/private.pem
JWT_PUBLIC_KEY_PATH=./keys/public.pem
CORS_ALLOWED_ORIGINS=http://localhost:3000
VAULT_ADDR=http://localhost:8200
VAULT_TOKEN=
ELASTICSEARCH_URL=http://localhost:9200
AWS_S3_BUCKET=
AWS_REGION=
STRIPE_SECRET_KEY=
STRIPE_WEBHOOK_SECRET=
SENDGRID_API_KEY=
```

### Frontend (`.env.example`)
```
VITE_API_BASE_URL=http://localhost:5000
VITE_APP_NAME=IMS V2
VITE_SOCKET_URL=http://localhost:5000
```

---

## 13. How to Add a New Feature — Checklist

Before writing any code, confirm:
- [ ] Which tier is this available on? (Starter / Growth / Enterprise)
- [ ] Which user roles can access it?
- [ ] Does it require new DB models/indexes?

### Backend
1. Create `backend/src/modules/[name]/` with: routes, controller, service, repository, schema, types.
2. Add `featureGuard()` + `authenticate()` + `authorize()` + `validate()` to every route.
3. Add compound indexes for `tenantId` in the Mongoose model.
4. Add `asyncHandler()` wrapper to every controller method.
5. Mount router in `backend/src/app.ts`.
6. All mutations are automatically audit-logged by `auditLog()` middleware.

### Frontend
1. Create `frontend/src/features/[name]/` with: components/, hooks/, api/, types/, utils/.
2. Add API functions in `api/` using the shared Axios instance + endpoint constants.
3. Create TanStack Query hooks in `hooks/`.
4. Wrap page components with `React.lazy()` in `router/index.tsx`.
5. Check `useFeature()` at the top of any locked feature component.
6. Build loading + empty + error states for every data-dependent component.
7. Add the route to `frontend/src/router/index.tsx`.

---

## 14. What IS and IS NOT Implemented Yet

### ✅ Scaffold — Fully implemented and compiling (0 TS errors)
- All folder structure
- All config files (tsconfig, vite, tailwind, package.json, docker-compose)
- Backend middleware chain: authenticate, authorize, featureGuard, validate, rateLimiter, auditLog, errorHandler
- Backend: BaseRepository (auto-tenantId), Bull queues, Socket.io, app.ts, server.ts
- Backend: constants, utils (asyncHandler, apiResponse, errors)
- Frontend: authStore (in-memory token), uiStore, notificationStore
- Frontend: axios interceptors (401→refresh→retry)
- Frontend: useFeature() hook, TanStack Router, all type definitions
- Frontend: constants (endpoints, features)

### 🔲 Not yet implemented (feature code)
- Mongoose models: Tenant, User, Product, Warehouse, Transaction, Supplier, AuditLog, Notification
- Auth module: login, refresh, logout, MFA, SSO (backend + frontend)
- Products module (backend + frontend)
- Warehouses module
- Transactions module (stock in/out/transfers/adjustments/stock-takes)
- Suppliers module
- Users module
- Reports module
- Analytics module
- Notifications module
- Audit log viewer
- Billing module (Stripe subscriptions)
- Webhooks module
- Integrations: Amazon SP-API, Shopify, ERP connectors, IoT/RFID

**Start with: Mongoose models → Auth module. Everything else depends on these.**

---

## 15. Testing Requirements

| Test Type | Tool | Coverage |
|---|---|---|
| Unit | Vitest | Services, utilities, Zod schemas |
| API Integration | Supertest | All REST endpoints |
| E2E | Playwright | Critical user paths (login, create product, transaction) |

Test files: `backend/tests/unit/`, `backend/tests/integration/`, `backend/tests/e2e/`

---

## 16. Before Considering Any Task Done

Run these checks:

```bash
# Backend
cd backend && npx tsc --noEmit  # Must be 0 errors

# Frontend
cd frontend && npx tsc --noEmit  # Must be 0 errors
```

And verify:
- [ ] Every DB query includes tenantId (via BaseRepository).
- [ ] Every route has `featureGuard()` where applicable.
- [ ] Every mutation is audit-logged (handled automatically by middleware).
- [ ] No access token ever written to localStorage or sessionStorage.
- [ ] All money values are integers (cents). All dates are ISO 8601.
- [ ] All endpoint strings come from `src/constants/endpoints.ts`.
- [ ] Loading + empty + error states exist for all data-dependent components.
