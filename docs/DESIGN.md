# BabyShalls — Design System & Anti-Slop Guardrails
**Version:** 5.1 (Single Source of Truth — Synced with `apps/app/globals.css`)  
**Status:** Master Design Standard  
**Store Concept:** Curated Children's Bookstore & Educational Wooden Toys Boutique  
**Location:** Citraland Puncak Tidar Blok HH-26, Kota Malang, Jawa Timur  

> **CRITICAL RULE FOR AI AGENTS:** `apps/app/globals.css` is the single live source of truth for all colors, typography, and surface tokens. Do **NOT** invent off-palette Tailwind scales (`indigo`, `purple`, `violet`, `slate`, `zinc`, `fuchsia`, `cyan`, `emerald`), arbitrary hex codes, or generic dark/neon AI gradients.

---

## 1. Brand Philosophy & Aesthetic Vision

BabyShalls blends **Warm Cozy Editorial Boutique** charm with high-clarity e-commerce usability:
1. **Warmth Without Clutter:** Soft cream canvases (`#FFF6EA` / `#FFFBF5`) for commerce & dashboards, crisp `#FFFFFF` canvases for editorial storytelling pages (`/about`, `/faq`), and warm brown ink (`#4A2A1C`) instead of harsh black.
2. **Product & Story First:** Let book covers, wooden toy photography, and authentic store moments stand out with generous whitespace and hairline dividers (`#F2E4D6` / `#E6D2C0`).
3. **Zero Ornamental Slop:** No rainbow gradients, no stacked card-inside-card boxes, no floating decorative stickers/sparkles, and no emoji inside UI buttons or section headings.
4. **Purposeful Terracotta Accents:** `#B05A26` (hover `#8E431A`) is reserved for primary CTAs, active navigation indicators, and key price/order highlights.

---

## 2. Official Color Palette & Design Tokens (`apps/app/globals.css`)

### 2.1 Canvas, Surface & Border Tokens
| Token | Hex Code | Usage |
| :--- | :--- | :--- |
| `--color-bg-page` (`cream-100`) | `#FFF6EA` | Default storefront, cart, checkout, and account canvas |
| `--color-bg-subtle` (`cream-50`) | `#FFFBF5` | Soft table headers, info strips, card footers, secondary sections |
| `--color-bg-surface` | `#FFFFFF` | Primary cards, modals, and editorial page canvas (`/about`, `/faq`) |
| `--color-bg-warm` (`cream-200`) | `#F9E0C8` | Warm highlight blocks / feature callouts |
| `--color-border-subtle` (`line-100`) | `#F2E4D6` | Default card borders, dividers, and list separators |
| `--color-border-default` (`line-200`) | `#E6D2C0` | Input borders, outlined buttons, modal borders |
| `--color-border-strong` (`brown-300`) | `#C9B3A5` | Muted placeholders and disabled text |

### 2.2 Typography Ink & Brand Accents
| Token | Hex Code | Usage |
| :--- | :--- | :--- |
| `--color-brown-900` | `#4A2A1C` | Primary headings, body emphasis, active labels |
| `--color-brown-600` | `#7A5644` | Body paragraphs, subtitles, metadata |
| `--color-brown-400` | `#9A552A` | Warm secondary links / highlights |
| `--color-brick-600` | `#B05A26` | **Primary CTA**, active borders, order totals, primary icons |
| `--color-brick-700` | `#8E431A` | **Primary CTA Hover** |
| `--color-brick-100` | `#FBE6D8` | Soft terracotta tint for active sidebar pills / avatars |
| `--color-brick-500` | `#C86830` | Brand logo tone & warm accent |
| `--color-brick-300` | `#EFA27A` | Subtle warm accent border |

### 2.3 Supporting Semantic & Pastel Status Tokens
| Role | Background / Light | Accent / Border | Ink / Text |
| :--- | :--- | :--- | :--- |
| **Success / Verified / Free Pickup** | `#DDF1E5` (mint-100) | `#82BC85` / `#A7DBB8` | `#2A6E37` (mint-700) |
| **Sunny / Editorial Band / Pending** | `#FFF1C7` (sunny-100) | `#F7C94B` (sunny-400) | `#8A5A00` (sunny-800) |
| **Shipping / Info** | `#E4ECFB` (blue-100) | `#92B2F3` (blue-400) | `#3F5FA0` (blue-700) |
| **Wishlist / Sale / Accent** | `#FDE3E8` (pink-100) | `#FBA6B2` / `#F35766` | `#B83246` (pink-700) |
| **Community / Workshop** | `#F3E6F2` (lilac-100) | `#BA7EB8` (lilac-400) | `#7E4A84` (lilac-700) |
| **Teal / Sensory** | `#DDF6F9` (teal-100) | `#8DDBE6` (teal-400) | `#1F6B76` (teal-700) |
| **Error / Danger / Cancel** | `#FDF0ED` | `#F5C2B8` | `#C0392B` (red-600) |

---

## 3. Typography Architecture (`apps/app/globals.css`)

```text
Headings & Display (`font-heading`) : Quicksand (Bold / SemiBold)
Body, Nav & Forms (`font-sans`)     : Poppins (Regular / Medium / SemiBold)
```

| Level | Font Class | Size (Desktop) | Size (Mobile) | Weight |
| :--- | :--- | :--- | :--- | :--- |
| **Page Title (H1)** | `font-heading` | `30px - 36px` | `24px - 28px` | `700` (`font-bold`) |
| **Section Title (H2)** | `font-heading` | `20px - 24px` | `18px - 20px` | `700` (`font-bold`) |
| **Card / Block Title (H3)** | `font-heading` | `16px - 18px` | `14px - 16px` | `600 - 700` |
| **Body & Story Copy** | `font-sans` | `14px - 15px` | `14px` | `400`, `leading-[1.8]` on editorial |
| **Form Controls & Buttons** | `font-sans` | `12px - 14px` | `12px - 14px` | `500 - 600` |

---

## 4. Page Archetype Matrix

1. **Editorial Pages (`/about`, `/faq`, `/request-a-book`):**
   - **Canvas:** Pure `#FFFFFF` with optional full-width `#FFF1C7` or `#FFF6EA` header band (`border-b border-[#F2E4D6]`).
   - **Container:** Narrow reading width (`max-w-[660px]` intro, `max-w-[920px]` alternating 2-column zig-zag blocks).
   - **Surface Discipline:** Clean photos (`rounded-sm border border-[#F2E4D6]`) and unboxed prose — **no** heavy shadows or boxy feature grids.
2. **Storefront & Commerce Pages (`/`, `/shop`, `/product/[id]`, `/cart`, `/checkout`):**
   - **Canvas:** `#FFF6EA` or `#FFFFFF` product grid sections (`max-w-[1200px]`).
   - **Product Cards:** Crisp frames without heavy drop shadows; clear price, age badge, and quick-add CTA.
3. **Account & Admin Dashboards (`/account`, `/admin`):**
   - **Canvas:** `#FFF6EA` page canvas with structured `#FFFFFF` panels (`border border-[#F2E4D6] rounded-md shadow-xs`).
   - **Navigation:** Shopee-style left sidebar tree on desktop (`250px`), horizontal scrollable pill bar on mobile.

---

## 5. Reusable UI Primitives & Visual Patterns

Always reuse established shared primitives instead of creating duplicate one-off UI:
- **Storefront Navigation & Commerce**:
  - `BackButton` (`@/components/common/BackButton`) for back links on catalog, checkout, event registration, and book request pages.
  - `HampersBanner` (`@/components/home/HampersBanner`) for customizable gifting promo banners.
  - `WireProductCard` (`@/components/common/WireProductCard`) with `formatIDR` (`@/lib/utils`) for consistent catalog & recommendation cards.
  - `QueryStateBoundary` (`@/components/ui/QueryStateBoundary`) for uniform loading, error/retry, and empty states.
  - `FloatingWhatsApp` (`@/components/common/FloatingWhatsApp`) & footer social SVGs use BabyShalls forest `#2A6E37`, terracotta `#B05A26`, and warm brown `#4A2A1C` (avoid off-palette `#25D366` / `#FD5949` / `#111111`).
- **Notifications & Modal Overlays**:
  - Always trigger user feedback with `react-hot-toast` (`toast.success` / `toast.error`), never legacy `ToastNotification` components or inline ad-hoc toast divs.
  - Use warm brown modal/lightbox backdrops (`bg-[#4A2A1C]/40`–`85`), never raw `bg-black/*` classes.
- **Admin Dashboard Primitives (`@/components/admin/...`)**:
  - Shell & Navigation: `AdminShell`, `AdminSidebarNav`, `SellerStatusTabs`.
  - Dialogs & Drawers: `AdminModal`, `AdminDrawer`, `AdminConfirmDialog`.
  - Tables & Forms: `DataTableToolbar`, `AdminPagination`, `ViewModeToggle`, `AdminField`, `SellerFormRow`, `CurrencyInput`, `FormattedNumberInput`, `SlugInput`, `PhoneInput`, `HighlightsListBuilder`, `RichTextEditor`, `MultiImageUploader`, `MediaPickerModal`, `CsvExportButton`, `CsvImportPreviewModal`.

---

## 6. Anti-Slop Ban List & Mandatory UX Gate

### Never Do This (Zero Tolerance)
- **No off-brand Tailwind scales:** `indigo-*`, `purple-*`, `violet-*`, `slate-*`, `zinc-*`, `fuchsia-*`, `cyan-*`, `sky-*`, `emerald-*`, `rose-*`.
- **No generic AI gradients:** Avoid `bg-gradient-to-*` on cards, buttons, or hero blocks.
- **No nested boxes:** Never wrap a bordered card inside another bordered card unnecessarily.
- **No emoji clutter:** Do not put emojis (`📅`, `📍`, `🎉`) in headings, buttons, or ticket metadata; use `lucide-react` icons or clean typography.
- **No Indonesian UI leakage:** 100% of public and account UI copy must be in **English** (MoU requirement).

### Every UI Update Must Pass Before Completion
1. **States:** Loading skeleton/spinner, warm empty state with clear next-step CTA, and actionable error banner/toast.
2. **Responsiveness:** Zero horizontal overflow on `375px` mobile; minimum `44px` comfortable touch targets on primary actions.
3. **Automated Guard & Architecture Check:** Run full-repo verification from `apps/` (plus root build):
   - `npm run check:ui` (0 violations across all `.tsx` files)
   - `npm run typecheck` (0 TypeScript errors)
   - `npm run lint` (0 ESLint errors and 0 warnings)
   - `<= 250` lines per `.tsx` file under `apps/app/` and `apps/src/`
   - `npm run build` from root (0 errors)
