# BabyShalls Frontend Architecture & UI Engineering Guide

**Version:** 1.0  
**Status:** Mandatory Architecture & Code Standards Reference  
**Applies To:** All UI, Hooks, Contexts, Services, and Utilities in `apps/app/` and `apps/src/`

> **CRITICAL FOR AI AGENTS:** Read this guide together with [`docs/DESIGN.md`](./DESIGN.md) (`v5.1`) and [`apps/.agents/skills/babyshalls-architecture-standards/SKILL.md`](../apps/.agents/skills/babyshalls-architecture-standards/SKILL.md) before creating or modifying any frontend feature. Every rule here reflects the live refactored codebase (`0` ESLint errors/warnings, `0` TypeScript errors, `0` UI guardrail violations, `0` `.tsx` files over `250` lines).

---

## 1. Architecture Overview & Directory Map

BabyShalls operates as a **Next.js 16 (App Router, React 19, Turbopack) + Embedded Hono REST API (`/api/[[...route]]`) + Prisma 7 PostgreSQL + Redis/Upstash Monolith** inside `apps/`.

```text
apps/
├── app/                              # Thin Next.js App Router pages & layouts ONLY
│   ├── api/[[...route]]/route.ts     # Hono REST API entry point
│   ├── layout.tsx                    # Fonts (Quicksand + Poppins), Providers, Shell
│   ├── globals.css                   # Single Source of Truth for colors & theme tokens
│   ├── page.tsx                      # Renders HomeView
│   ├── shop/, product/[id]/, cart/, checkout/, order-success/[id]/
│   ├── events/, events/[id]/, events/[id]/register/
│   ├── request-a-book/, about/, faq/, login/, account/
│   └── admin/                        # Admin dashboard & product/event editor pages
│
├── src/
│   ├── features/                     # Feature-based domain modules (UI + hooks + utils)
│   │   ├── about/                    # AboutView
│   │   ├── account/                  # components/ (AccountSidebar, ProfileTab, OrdersTab, ...) + hooks/
│   │   ├── auth/                     # CustomerAuthForm, AuthWelcomePanel, useCustomerAuthForm
│   │   ├── cart/                     # CartItemRow, CartSummaryCard, RemoveCartItemModal
│   │   ├── catalog/                  # ShopView, ProductDetailView, useCatalogFilters, product-helpers
│   │   ├── checkout/                 # Checkout* components + useCheckoutAddress/Coupon/Submit/useOrderSuccess
│   │   ├── events/                   # EventsView, EventDetailView, EventRegistrationForm, useEventRegistration
│   │   ├── faq/                      # FaqView
│   │   ├── home/                     # HomeView
│   │   ├── request-book/             # RequestBookView, RequestBookForm, useBookRequestForm
│   │   └── admin/                    # Admin feature domains:
│   │       ├── book-requests/        # AdminBookRequestsSection, BookRequestReviewDrawer
│   │       ├── broadcast/            # AdminBroadcastSection, BroadcastComposerForm, BroadcastEmailPreview
│   │       ├── cms/                  # AdminCmsSection, CmsHomeDrawer, CmsAboutDrawer, CmsFaqSection, ...
│   │       ├── dashboard/            # AdminOverviewTab, SalesAnalyticsChart, ProductsCategoryRow
│   │       ├── events/               # workshops/ + editor/ (EventEditorView, EventAgendaSection, ...)
│   │       ├── orders/               # AdminOrdersSection, OrderTable, OrderDetailDrawer
│   │       ├── products/             # catalog/ (AdminCatalogSection, ...) + editor/ (ProductEditorView, ...)
│   │       ├── shortlinks/           # AdminShortlinksSection, ShortlinkFormModal, ShortlinkTable
│   │       ├── users/                # AdminUsersSection, AdminUserDetailModal
│   │       └── vouchers/             # AdminVouchersSection, VoucherFormModal
│   │
│   ├── services/                     # Pure HTTP transport functions (ONLY layer calling apiClient)
│   │   ├── account.service.ts, auth.service.ts, book-requests.service.ts, cms.service.ts,
│   │   ├── coupons.service.ts, events.service.ts, media.service.ts, orders.service.ts,
│   │   ├── products.service.ts, reviews.service.ts, shipping.service.ts
│   │   └── admin/                    # broadcasts, coupons, dashboard, events, shortlinks, users
│   │
│   ├── hooks/                        # TanStack Query v5 hooks & reusable behavior hooks
│   │   ├── useAccount.ts, useAuth.ts, useAuthGuard.ts, useBookRequests.ts, useCms.ts,
│   │   ├── useCoupons.ts, useEvents.ts, useGoogleReviews.ts, useMediaUpload.ts,
│   │   ├── useOrders.ts, useProducts.ts, useShipping.ts, useTableFilters.ts
│   │   └── useAdminBroadcasts.ts, useAdminCoupons.ts, useAdminCsv.ts, useAdminDashboard.ts,
│   │       useAdminEvents.ts, useAdminShortlinks.ts, useAdminUsers.ts
│   │
│   ├── context/                      # Global Client Providers (strictly modularized)
│   │   ├── CartContext.tsx           # + cart-whatsapp.ts
│   │   └── CmsContext.tsx            # + cms-defaults.ts + cms-merge.ts
│   │
│   ├── components/                   # Shared, cross-feature UI primitives
│   │   ├── layout/                   # Header*, Footer*, MobileBottomNav, StorefrontShell
│   │   ├── common/                   # BackButton, FloatingWhatsApp, MegaMenu, WireProductCard, ...
│   │   ├── home/                     # HeroSection, useHeroCarousel, HampersBanner, CampaignBanner, ...
│   │   ├── events/                   # EventCard
│   │   ├── receipt/                  # OrderReceiptModal, OrderReceiptPaper
│   │   ├── seo/                      # JsonLd
│   │   ├── ui/                       # CurrencyInput, MediaPickerModal*, QueryStateBoundary, RichTextContent, ...
│   │   └── admin/                    # AdminModal, DataTableToolbar, MultiImageUploader*, RichTextEditor*, ui/
│   │
│   ├── lib/                          # Pure utilities, auth storage, query keys, domain mappers
│   │   ├── query-keys.ts             # Centralized TanStack Query key factory
│   │   ├── auth-storage.ts           # Customer & Admin session token/user storage helpers
│   │   ├── axios.ts                  # Shared apiClient & error extraction helpers
│   │   ├── utils.ts                  # formatIDR, cn(), shared formatting
│   │   ├── idempotency.ts, rich-text.ts, product-mapper.ts, seo.ts, print-receipt.ts, ...
│   │   └── domain/                   # order-status.ts, receipt-mapper.ts, catalog-taxonomy.ts
│   │
│   └── types/                        # Shared TypeScript domain interfaces (zero `any`)
```

---

## 2. Strict 4-Layer Data & Separation-of-Concerns Contract

Every data flow MUST follow this exact layering:

1. **Page / Presentation Component (`apps/app/**/page.tsx`, `apps/src/features/**/components/*.tsx`)**:
   - Thin routing wrappers in `apps/app/` delegate to feature views in `apps/src/features/<domain>/components/`.
   - Components render UI and bind event handlers — no direct HTTP requests, no multi-step checkout/form orchestration inline.
2. **Feature Hook / TanStack Query Hook (`apps/src/features/**/hooks/*.ts`, `apps/src/hooks/*.ts`)**:
   - Owns form state, client validation, filter state, and TanStack Query `useQuery` / `useMutation` composition.
3. **Pure Service Layer (`apps/src/services/*.ts` & `apps/src/services/admin/*.ts`)**:
   - **ONLY** layer allowed to import `apiClient` from `@/lib/axios`.
   - Exports typed async functions (e.g. `fetchPublicProducts`, `updateAdminOrderStatus`) with zero React state or toast side effects.
4. **Hono Backend Route (`apps/server/routes/*.ts`)** via `/api/[[...route]]`.

**DO / DON'T Rule:**
- **DO:** Call `useAdminOrders()` inside a component or `orders.service.ts` inside `useOrders.ts`.
- **DON'T:** Import `apiClient` inside any `apps/app/**` page, `features/**/components/**` component, or `features/**/hooks/**` hook. Always add a service function + query/mutation hook instead.

---

## 3. TanStack Query v5 Playbook

1. **Centralized `queryKeys` (`apps/src/lib/query-keys.ts`)**:
   - Every `useQuery` and `queryClient.invalidateQueries` MUST reference `queryKeys.*` from `@/lib/query-keys`. Never pass inline ad-hoc arrays like `['products', id]`.
2. **SSR Hydration Without Cache Poisoning**:
   - When passing server-fetched `initialProduct` or `initialEvents` to `useProductBySlug` / `usePublicEvents`, store under its specific key (`queryKeys.products.detail(idOrSlug)`) and configure `staleTime` appropriately so list caches and detail caches never overwrite each other with partial DTOs.
3. **Complete Cache Invalidation**:
   - Every mutation (`useMutation`) invalidates all affected `queryKeys` in `onSuccess` (e.g. mutating an order invalidates both `queryKeys.admin.orders` / `queryKeys.account.orders` and `queryKeys.admin.stats`).
4. **Unified Loading / Error / Empty Rendering**:
   - Wrap data-driven sections with `QueryStateBoundary` (`apps/src/components/ui/QueryStateBoundary.tsx`) instead of duplicating inconsistent loading spinners and retry banners.

---

## 4. Auth, Session & React 19 Hook Safety

### Session & Navigation Helpers
- **Auth Storage (`apps/src/lib/auth-storage.ts`)**: Always use `hasCustomerToken()`, `getCustomerToken()`, `setCustomerSession()`, `clearCustomerSession()`, `getAdminToken()`, `getAdminUser()`, `clearAdminSession()`. Never call `localStorage.getItem(USER_TOKEN_STORAGE_KEY)` directly in UI components.
- **Route Guards (`apps/src/hooks/useAuthGuard.ts`)**: Use `useCustomerGuard()` and `useAdminGuard()` on protected pages (`/account`, `/checkout`, `/admin/**`).
- **Internal Navigation**: Always use `useRouter().push(...)` / `<Link>` from `next/navigation` (including inside `CartContext`). Never assign `window.location.href = '/cart'` (triggers `@next/next/no-location-assign-relative-destination`).

### Zero `react-hooks/set-state-in-effect` Pattern
ESLint enforces `react-hooks/set-state-in-effect` and `react-hooks/exhaustive-deps` at **0 warnings**:
1. **SSR-safe mount / auth detection**: Use `useSyncExternalStore`:
   ```ts
   const emptySubscribe = () => () => {};
   const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false);
   const isLoggedIn = useSyncExternalStore(subscribeAuth, hasCustomerToken, () => false);
   ```
2. **Prop-derived or resettable UI state**: Prefer derived state (keyed by item ID, e.g. `ProductDetailView.tsx` or `failedSrc` in `AboutView.tsx`) instead of mirroring props into state via `useEffect`.
3. **External / Async Sync inside `useEffect`**: Never call `setState` synchronously at the top level of `useEffect`. Schedule via `queueMicrotask` or `setTimeout` **with cancellation cleanup**:
   ```ts
   useEffect(() => {
     let cancelled = false;
     queueMicrotask(() => {
       if (cancelled) return;
       // read localStorage / sync external params / apply state
     });
     return () => {
       cancelled = true;
     };
   }, [deps]);
   ```
4. **Dynamic `<img>` tags**: Use `<Image />` from `next/image` by default; only when rendering arbitrary dynamic upload previews, email templates, or print receipts, place `{/* eslint-disable-next-line @next/next/no-img-element */}` directly above `<img>`.

---

## 5. Clean Code, Naming & Reuse Standards

1. **Modularity Limit (`<= 250` lines/file)**:
   - Every `.tsx` file under `apps/app/` and `apps/src/` MUST stay at or below `250` lines. If a component grows beyond ~200 lines, decompose into child components or a feature hook under `apps/src/features/<domain>/`.
2. **TypeScript Strictness (`0` explicit `any`)**:
   - `: any` and `as any` are forbidden across `apps/app/` and `apps/src/`. Use shared domain DTOs or `unknown` + narrowing.
3. **Path Aliases**:
   - Always use `@/` imports (e.g. `@/lib/utils`, `@/components/common/BackButton`). Avoid `../../` deep relative imports across folders.
4. **100% English Localization (MoU Requirement)**:
   - All public/account/admin UI copy, validation errors, toasts, component filenames, and exported TypeScript identifiers MUST be English (e.g. `BackButton`, `HampersBanner` — never Indonesian component names like `TombolKembali` or `BannerHampers`).
5. **Single Canonical Helpers (DRY)**:
   - **Currency formatting**: Always import `formatIDR` from `@/lib/utils` (never define local `formatRupiah`). Use `CurrencyInput` / `FormattedNumberInput` for numeric IDR inputs.
   - **Toast notifications**: Always use `react-hot-toast` (`toast.success`, `toast.error`). Never create custom `ToastNotification` or ad-hoc inline toast divs.
   - **Receipt mapping**: Use `mapOrderToReceiptData` / `mapAccountOrderToReceiptData` in `apps/src/lib/domain/receipt-mapper.ts` and `OrderReceiptModal` (`apps/src/components/receipt/OrderReceiptModal.tsx`).
   - **Domain status badges**: Use `apps/src/lib/domain/order-status.ts` and `apps/src/lib/domain/catalog-taxonomy.ts`.
6. **Zero Dead Code & Lockfile Sync**:
   - Unused UI components, mock datasets, and dependencies (`zustand`, old `ToastNotification`, etc.) have been removed. Whenever `apps/package.json` dependencies change, run `npm install --package-lock-only --prefix apps` so CI `npm ci --prefix apps` stays synchronized.

---

## 6. Reusable UI Component Catalog & Visual Alignment

All UI styling MUST strictly follow [`apps/app/globals.css`](../apps/app/globals.css) and [`docs/DESIGN.md`](./DESIGN.md) `v5.1`:
- **Public Storefront Primitives**:
  - `BackButton` (`@/components/common/BackButton`), `HampersBanner` (`@/components/home/HampersBanner`), `WireProductCard` (`@/components/common/WireProductCard`), `EventCard` (`@/components/events/EventCard`), `FloatingWhatsApp` (`@/components/common/FloatingWhatsApp` — uses brand forest `#2A6E37`, never `#25D366`), `QueryStateBoundary` (`@/components/ui/QueryStateBoundary`), `OrderReceiptModal` (`@/components/receipt/OrderReceiptModal`).
- **Admin Dashboard Primitives (`@/components/admin/...`)**:
  - Shell & Navigation: `AdminShell`, `AdminSidebarNav`, `SellerStatusTabs`.
  - Modals & Drawers: `AdminModal`, `AdminDrawer`, `AdminConfirmDialog` (backdrop always warm `bg-[#4A2A1C]/40`–`85`, never `bg-black/*`).
  - Tables & Pagination: `DataTableToolbar`, `AdminPagination`, `ViewModeToggle`, `CsvExportButton`, `CsvImportPreviewModal`.
  - Form Controls: `AdminField`, `SellerFormRow`, `CurrencyInput`, `FormattedNumberInput`, `SlugInput`, `PhoneInput`, `HighlightsListBuilder`, `RichTextEditor`, `MultiImageUploader`, `MediaPickerModal`.

---

## 7. Mandatory Pre-Completion Verification Gate

Before finishing any code change in `apps/`, run and pass all checks from `apps/` (and `npm run build` from root):

```powershell
cd apps
npm run check:ui      # Must pass ALL .tsx files with 0 violations
npm run typecheck     # Must exit 0 (0 TypeScript errors)
npm run lint          # Must exit 0 (0 ESLint errors AND 0 warnings)
npm run test:idempotency
npm run test:checkout
npm run test:admin
npm run test:mailer
npm run test:shipping
cd ..
npm run build         # Full production Next.js + Hono build must exit 0
```

