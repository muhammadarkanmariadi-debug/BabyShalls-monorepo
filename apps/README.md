# BabyShalls Monolith Application (`apps/`)

Unified **Next.js 16 (App Router, React 19, Turbopack) + Embedded Hono REST API (`/api/[[...route]]`) + Prisma 7 PostgreSQL + Redis/Upstash** application.

## Quick Commands (run inside `apps/`)

```powershell
npm run dev              # Start Next.js storefront + embedded Hono API on http://localhost:3000
npm run check:ui         # Verify BabyShalls anti-slop UI guardrails across all .tsx files
npm run typecheck        # Run tsc --noEmit (must exit 0)
npm run lint             # Run ESLint (must exit 0 with 0 errors and 0 warnings)
npm run build            # Build production standalone bundle
npm run test:idempotency # Idempotency store & replay tests
npm run test:checkout    # Midtrans signature, Malang shipping & stock atomicity tests
npm run test:admin       # Zod schemas, SSRF/XSS/CSV validation tests
npm run test:mailer      # HTML receipt & email template tests
npm run test:shipping    # Malang origin & shipping region backup tests
```

## Architecture & Coding Standards

All code edits in `apps/app/` and `apps/src/` MUST follow:
- [`../AGENTS.md`](../AGENTS.md) — Workspace rules & anti-bias guardrails
- [`../docs/FRONTEND_ARCHITECTURE_GUIDE.md`](../docs/FRONTEND_ARCHITECTURE_GUIDE.md) — Feature-based structure (`<= 250` lines/file), 4-layer `services/` + TanStack Query v5 (`queryKeys`), React 19 hook rules
- [`../docs/DESIGN.md`](../docs/DESIGN.md) `v5.1` & [`app/globals.css`](./app/globals.css) — Color palette (`#FFF6EA`, `#FFFBF5`, `#FFFFFF`, `#B05A26`, `#4A2A1C`), `Quicksand` + `Poppins`
- `.agents/skills/babyshalls-architecture-standards/SKILL.md` & `.agents/skills/babyshalls-ui-guardrails/SKILL.md`

> If you add or remove packages in `apps/package.json`, run `npm install --package-lock-only --prefix apps` from the repo root so CI `npm ci --prefix apps` remains in sync.
