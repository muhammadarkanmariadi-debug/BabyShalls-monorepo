---
name: babyshalls-architecture-standards
description: Mandatory engineering architecture, Clean Code, 4-layer data fetching (TanStack Query v5 + services), React 19 hook safety, and <=250 line modularity standards for all BabyShalls frontend and feature work. Read this before creating or modifying `.ts`/`.tsx` files in `apps/app/` or `apps/src/`.
---

# BabyShalls Frontend Architecture & Clean Code Standards

Read and enforce this skill **before** writing or modifying any route, feature module, component, hook, or service under `apps/app/` or `apps/src/`. For visual styling, also follow `apps/.agents/skills/babyshalls-ui-guardrails/SKILL.md` and `docs/FRONTEND_ARCHITECTURE_GUIDE.md`.

---

## 1. Feature-Based Folder Placement
- **`apps/app/`**: Thin route entry pages & layouts ONLY. Complex UI and logic belong in `apps/src/features/<domain>/`.
- **`apps/src/features/<domain>/{components,hooks,utils}/`**: Domain-specific UI (`account`, `auth`, `cart`, `catalog`, `checkout`, `events`, `home`, `request-book`, `admin/*`).
- **`apps/src/components/`**: Truly shared cross-domain UI primitives (`layout/`, `common/`, `home/`, `events/`, `receipt/`, `ui/`, `admin/`).
- **`apps/src/services/`**: Pure HTTP functions (`public` + `admin/`).
- **`apps/src/hooks/`**: TanStack Query v5 hooks (`useProducts`, `useEvents`, `useOrders`, `useAccount`, `useAdmin*`, etc.) and `useAuthGuard`.
- **`apps/src/lib/`**: Pure utilities (`query-keys.ts`, `auth-storage.ts`, `axios.ts`, `utils.ts`, `domain/*`).

---

## 2. Hard Modularity & TypeScript Rules
1. **Strict `<= 250` Lines Per `.tsx` File**: Split oversized components/pages into focused sub-components and a custom feature hook.
2. **Zero Explicit `any`**: Never write `: any` or `as any` anywhere in `apps/app/` or `apps/src/`.
3. **Path Aliases (`@/`)**: Always import via `@/...` across folders; never use deep relative `../../` imports.
4. **100% English Naming & Copy (MoU)**: File names, exported components/types, UI labels, toasts, and validation errors must be English (e.g., `BackButton`, `HampersBanner`).

---

## 3. 4-Layer Data Fetching & TanStack Query v5 Contract
1. **Never Call `apiClient` in UI or Hooks Outside `services/`**:
   - Flow must be: `Component -> Hook -> Service (apps/src/services/) -> apiClient -> /api/*`.
2. **Centralized `queryKeys` (`@/lib/query-keys`)**:
   - Every `useQuery` and `invalidateQueries` must use `queryKeys.*`. Never write ad-hoc array keys.
3. **Mutation Cache Invalidation**:
   - Every mutation must invalidate all impacted `queryKeys` in `onSuccess`.
4. **Loading / Error / Empty Boundary**:
   - Prefer `QueryStateBoundary` (`@/components/ui/QueryStateBoundary`) for consistent query UI states.

---

## 4. React 19 ESLint & Session Safety (`0` Warnings Allowed)
1. **Session Helpers**: Use `hasCustomerToken()`, `getCustomerToken()`, `getAdminToken()` from `@/lib/auth-storage`, and `useCustomerGuard()` / `useAdminGuard()` from `@/hooks/useAuthGuard`. Never read raw token storage keys directly inside UI components.
2. **Internal Navigation**: Always use `useRouter().push()` / `<Link>` from `next/navigation`, never `window.location.href = '/...'`.
3. **Zero `react-hooks/set-state-in-effect`**:
   - Use `useSyncExternalStore` for SSR-safe `mounted` and auth token state.
   - Use derived state instead of syncing props with `useEffect`.
   - When syncing external/async browser state inside `useEffect`, wrap `setState` in `queueMicrotask` or `setTimeout` with a `let cancelled = false` cleanup return.

---

## 5. Mandatory Reuse Primitives (Never Reimplement)
- **Formatting**: `formatIDR` from `@/lib/utils` (no local `formatRupiah`).
- **Notifications**: `toast` from `react-hot-toast` (no custom toast components).
- **Navigation / Common UI**: `BackButton`, `HampersBanner`, `WireProductCard`, `EventCard`, `OrderReceiptModal` (`@/lib/domain/receipt-mapper`).
- **Admin Primitives**: `AdminShell`, `AdminModal`, `AdminDrawer`, `AdminConfirmDialog`, `AdminField`, `DataTableToolbar`, `SellerStatusTabs`, `SellerFormRow`, `AdminPagination`, `ViewModeToggle`, `CurrencyInput`, `FormattedNumberInput`, `SlugInput`, `RichTextEditor`, `MultiImageUploader`, `CsvExportButton`, `CsvImportPreviewModal`.

---

## 6. Mandatory Pre-Completion Gate
Run from `apps/` (plus root build) before reporting completion:
```powershell
cd apps
npm run check:ui
npm run typecheck
npm run lint
npm run test:idempotency; npm run test:checkout; npm run test:admin; npm run test:mailer; npm run test:shipping
cd ..
npm run build
```
If `apps/package.json` dependencies changed, also run `npm install --package-lock-only --prefix apps`.

