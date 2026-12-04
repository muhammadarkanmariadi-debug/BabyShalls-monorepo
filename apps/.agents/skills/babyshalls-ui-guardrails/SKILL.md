---
name: babyshalls-ui-guardrails
description: Mandatory UI/UX design guardrails and anti-slop checklist for all BabyShalls storefront, account, and admin UI updates. Read this before editing any `.tsx` file under `apps/app/` or `apps/src/`.
---

# BabyShalls UI/UX Anti-Slop Design Guardrails

## 1. When to Use This Skill
Read and enforce this skill **before** writing or modifying any UI component, page, or modal in `apps/app/**/*.tsx` or `apps/src/**/*.tsx`. Also read `apps/.agents/skills/babyshalls-architecture-standards/SKILL.md` and `docs/FRONTEND_ARCHITECTURE_GUIDE.md` so data flow, hooks, and modularity standards match visual standards.

The live single source of truth for all colors and fonts is `apps/app/globals.css` (and `docs/DESIGN.md` v5.1).

---

## 2. Allowed Color Tokens (Strict Allowlist)
Use **only** colors defined in `apps/app/globals.css` (or semantic functional neutrals):

- **Canvases & Surfaces:**
  - `#FFF6EA` (cream-100: commerce / account page canvas)
  - `#FFFBF5` (cream-50: subtle row, header strip, card footer)
  - `#FFFFFF` (white: card surface, editorial page canvas)
  - `#F9E0C8` (cream-200: warm highlight)
- **Borders & Muted Text:**
  - `#F2E4D6` (line-100: default hairline border & divider)
  - `#E6D2C0` (line-200: input & secondary button border)
  - `#C9B3A5` (brown-300: muted placeholder / disabled text)
- **Text Ink:**
  - `#4A2A1C` (brown-900: headings & primary text)
  - `#7A5644` (brown-600: body copy & metadata)
  - `#9A552A` (brown-400: warm link hover)
- **Primary Brand Accent (Terracotta):**
  - `#B05A26` (brick-600: primary CTA, active border, order totals)
  - `#8E431A` (brick-700: primary CTA hover)
  - `#FBE6D8` (brick-100: active pill / avatar bg)
  - `#C86830` (brick-500), `#EFA27A` (brick-300)
- **Semantic Pastels (Badges & Statuses Only):**
  - **Success / Verified:** bg `#DDF1E5`, border `#82BC85` / `#A7DBB8`, text `#2A6E37`
  - **Sunny / Editorial Band / Pending:** bg `#FFF1C7`, border `#F7C94B`, text `#8A5A00`
  - **Info / Shipping:** bg `#E4ECFB`, border `#92B2F3`, text `#3F5FA0`
  - **Wishlist / Sale:** bg `#FDE3E8`, border `#FBA6B2` / `#F35766`, text `#B83246`
  - **Community / Workshop:** bg `#F3E6F2`, border `#BA7EB8`, text `#7E4A84`
  - **Teal / Sensory:** bg `#DDF6F9`, border `#8DDBE6`, text `#1F6B76`
  - **Error / Cancel:** bg `#FDF0ED`, border `#F5C2B8`, text `#C0392B`

---

## 3. Typography, Radius & Layout Archetypes
- **Fonts:** Use `font-heading` (`Quicksand`) for headings/titles and `font-sans` (`Poppins`) for body, forms, and buttons.
- **Radii:** Use crisp, warm radii (`rounded-sm`, `rounded-md`, `rounded-lg`, `rounded-full` for pills/avatars). Avoid oversized `rounded-3xl` blobs on standard cards.
- **Page Archetypes & Reusable Primitives:**
  1. **Editorial Pages (`/about`, `/faq`, `/request-a-book`):** Pure `#FFFFFF` canvas, optional full-width `#FFF1C7` or `#FFF6EA` header band (`border-b border-[#F2E4D6]`), narrow text measure (`max-w-[660px]`–`920px`), generous vertical spacing (`space-y-16 sm:space-y-24`), unboxed copy & crisp photography.
  2. **Storefront & Commerce (`/`, `/shop`, `/product/[id]`, `/cart`, `/checkout`):** `#FFF6EA` or `#FFFFFF` canvas (`max-w-[1200px]`), product-first cards (`WireProductCard`), shared `BackButton` and `HampersBanner`, clean terracotta primary CTAs.
  3. **Dashboards (`/account`, `/admin`):** `#FFF6EA` canvas, structured `#FFFFFF` panels (`border border-[#F2E4D6] rounded-md shadow-xs`), shared `QueryStateBoundary` and Admin UI primitives (`AdminShell`, `AdminModal`, `AdminDrawer`, `AdminConfirmDialog`, `DataTableToolbar`, `SellerStatusTabs`, `SellerFormRow`, `AdminField`, `CurrencyInput`, `FormattedNumberInput`).
  4. **Modals, Toasts & Social Icons:** Use warm brown modal backdrops (`bg-[#4A2A1C]/40`–`85`, never `bg-black/*`), brand forest `#2A6E37` for WhatsApp icons (never `#25D366`), and `react-hot-toast` for all notifications.

---

## 4. Anti-Slop Ban List (Zero Tolerance)
Do **NOT** ship any of the following in BabyShalls UI:
1. **Off-brand Tailwind colors:** `indigo-*`, `purple-*`, `violet-*`, `slate-*`, `zinc-*`, `fuchsia-*`, `cyan-*`, `sky-*`, `emerald-*`, `rose-*`.
2. **Generic AI gradients:** No `bg-gradient-to-*` on cards, buttons, or hero panels.
3. **Box-in-box clutter:** Do not nest bordered cards inside other bordered cards unless functionally required (e.g., an itemized sub-list with `divide-y` inside a single card).
4. **Emoji UI clutter:** Never put emojis inside buttons, headings, tabs, or ticket details. Use `lucide-react` icons or clean typography.
5. **Fake/dead handlers:** Never leave dummy `localStorage` mocks, hardcoded profile names, or `alert()` stubs when a real API endpoint exists.
6. **Non-English UI copy:** All public and account UI labels, buttons, empty states, toasts, and `aria-label`s must be **100% English** (MoU requirement).
7. **Loose TypeScript & File Bloat:** Zero `any` in components or hooks; keep every `.tsx` file `<= 250` lines.

---

## 5. Mandatory Pre-Completion Verification Gate
Before marking any UI task complete, you MUST verify:
1. **UX States:** Loading skeleton/spinner, warm empty state with next action CTA (via `QueryStateBoundary` where applicable), and clear error feedback via `react-hot-toast` are implemented.
2. **Mobile & Accessibility:** No horizontal overflow at `375px`; readable contrast (`#4A2A1C` / `#7A5644` on light surfaces); accessible labels on icon buttons.
3. **Automated Checks (from `apps/`, plus root build):**
   ```powershell
   cd apps
   npm run check:ui
   npm run typecheck
   npm run lint
   cd ..
   npm run build
   ```
   All commands must pass with **0 errors and 0 warnings**.

