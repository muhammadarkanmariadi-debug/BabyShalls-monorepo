# BabyShalls — Curated Children's Books & Educational Toys Boutique

> **Brand Identity:** Curated Children's Storybooks, Montessori Wooden Toys, Personal Gift Hampers & Storytelling Workshops (100% English Public UI per MoU).  
> **Store Location:** Citraland Puncak Tidar Blok HH-26, Kota Malang, Jawa Timur  
> **Instagram:** [@babyshalls](https://instagram.com/babyshalls)  
> **Design System:** *Warm Cozy Editorial Boutique* — [`apps/app/globals.css`](./apps/app/globals.css) & [`docs/DESIGN.md`](./docs/DESIGN.md) `v5.1` (`#FFF6EA` / `#FFFFFF`, `Quicksand` + `Poppins`, Terracotta `#B05A26`, Ink `#4A2A1C`).

---

## 🏗️ Arsitektur & Struktur Proyek (Next.js 16 + Hono Monolith)

```text
BabyShalls/
├── AGENTS.md                         # AI Context Hub & Anti-Bias Guardrails
├── docs/                             # Dokumentasi Resmi Sistem, Desain & API
│   ├── FRONTEND_ARCHITECTURE_GUIDE.md # Panduan Arsitektur 4-Lapisan, TanStack Query & UI Reuse
│   ├── DESIGN.md                     # Design System v5.1 & Anti-Slop Tokens
│   ├── ARCHITECTURE.md               # Monolith Architecture Blueprint (v2.0)
│   ├── PRD.md, TRD.md, RULES.md, API_SPECIFICATION.md, DATABASE_SCHEMA.md
│   └── DEPLOYMENT_AND_ENV_GUIDE.md
├── apps/                             # Monolith Next.js 16 + Embedded Hono REST API
│   ├── app/                          # App Router pages & /api/[[...route]] Hono handler
│   ├── src/
│   │   ├── features/                 # Domain-driven UI + Hooks (Public + Admin, <= 250 lines/.tsx)
│   │   ├── services/                 # Pure HTTP services (ONLY layer importing apiClient)
│   │   ├── hooks/                    # TanStack Query v5 hooks & auth guards (useAuthGuard)
│   │   ├── components/               # Shared primitives (BackButton, HampersBanner, WireProductCard, Admin UI)
│   │   ├── context/                  # Modular CartContext & CmsContext providers
│   │   ├── lib/                      # query-keys.ts, auth-storage.ts, utils.ts, domain/*
│   │   └── types/                    # Strict TypeScript types (0 explicit any)
│   ├── server/                       # Embedded Hono API routes, Prisma 7, Redis fallback & unit tests
│   ├── prisma/                       # PostgreSQL Prisma 7 schema, migrations & seed
│   └── .agents/skills/               # AI Guardrail Skills (architecture + UI anti-slop)
└── package.json                      # Root workspace script orchestrator
```

---

## 🚀 Perintah Operasional Cepat

Jalankan langsung dari root repositori `BabyShalls/`:

```powershell
# 1. Menjalankan Monolith Dev Server (Storefront + API di http://localhost:3000):
npm run dev
# atau di Windows:
.\dev.bat

# 2. Verifikasi Kualitas & Build Produksi (WAJIB 0 Error & 0 Warning):
npm run check:ui --prefix apps       # Anti-slop palette, gradient & hex guardrails
npm run typecheck --prefix apps      # TypeScript strict check (tsc --noEmit)
npm run lint --prefix apps           # ESLint Next.js + React 19 hooks (0 warnings)
npm run build                        # Next.js 16 + Hono production bundle

# 3. Unit Tests (Backend Hardening, Validation, Mailer & Shipping):
npm run test:idempotency --prefix apps
npm run test:checkout --prefix apps
npm run test:admin --prefix apps
npm run test:mailer --prefix apps
npm run test:shipping --prefix apps

# 4. Database Prisma 7 (apps/prisma.config.ts):
npm run prisma:generate
npm run prisma:push
npm run prisma:seed
```

---

## 📖 Panduan AI Agent & Developer

Sebelum menulis atau memodifikasi kode apa pun:
1. Baca [`AGENTS.md`](./AGENTS.md) dan [`docs/FRONTEND_ARCHITECTURE_GUIDE.md`](./docs/FRONTEND_ARCHITECTURE_GUIDE.md).
2. Patuhi [`apps/.agents/skills/babyshalls-architecture-standards/SKILL.md`](./apps/.agents/skills/babyshalls-architecture-standards/SKILL.md) dan [`apps/.agents/skills/babyshalls-ui-guardrails/SKILL.md`](./apps/.agents/skills/babyshalls-ui-guardrails/SKILL.md).
3. Pastikan setiap file `.tsx` tetap modular (`<= 250` baris), memakai `formatIDR`, `react-hot-toast`, `queryKeys`, serta seluruh teks antarmuka berbahasa Inggris sesuai kesepakatan MoU.
