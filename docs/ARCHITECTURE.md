# ARCHITECTURE BLUEPRINT
# BabyShalls E-Commerce Platform

**Versi:** 2.0.0  
**Status:** Approved Monolith Architecture Reference  
**Lingkungan Target:** Monolith (`apps/`) — Next.js 16 + Hono REST API (`/api/[[...route]]`) + Prisma 7 PostgreSQL + Redis/Upstash Graceful Fallback

---

## 1. Ikhtisar Arsitektur Sistem (High-Level Architecture)

Arsitektur BabyShalls berjalan sebagai **Single Next.js + Hono Monolith** di direktori `apps/`. Pendekatan ini menyatukan Next.js 16 App Router (Server Components + Client Features) dengan embedded Hono REST API di [`apps/app/api/[[...route]]/route.ts`](../apps/app/api/[[...route]]/route.ts) untuk performa maksimal, deployment sederhana (VPS standalone maupun Cloudflare OpenNext), serta latensi rendah tanpa overhead antar-service.

```mermaid
flowchart TD
    subgraph Client["Client Devices"]
        Mobile["Mobile Web (Responsive)"]
        Desktop["Desktop Browser"]
    end

    subgraph AppMonolith["BabyShalls Monolith (apps/)"]
        NextUI["Next.js 16 App Router (SSR & Feature UI)\napps/app + apps/src/features"]
        QueryLayer["TanStack Query v5 + Services\napps/src/hooks + apps/src/services"]
        HonoAPI["Embedded Hono REST API\n/api/[[...route]] + apps/server/routes"]
    end

    subgraph DataTier["Data & Cache Layer"]
        Redis["Redis / Upstash Cache\n(Rate Limits, Ongkir Cache, Idempotency)\n+ In-Memory Fallback"]
        DB[("PostgreSQL Database\nPrisma 7 ORM Managed")]
    end

    subgraph External["Third-Party Integrations"]
        Midtrans["Midtrans Payment Gateway\n(Snap Token & Webhook Callback)"]
        Shipping["KiriminAja / RajaOngkir Logistics\n(Origin: Kota Malang)"]
        WhatsApp["WhatsApp Direct Chat CTA"]
    end

    Client -->|HTTPS| NextUI
    NextUI --> QueryLayer
    QueryLayer -->|REST JSON| HonoAPI
    HonoAPI -->|Prisma Client| DB
    HonoAPI -->|Cache-Aside| Redis
    HonoAPI -->|Check Ongkir| Shipping
    HonoAPI -->|Snap Transaction| Midtrans
    Midtrans -.->|Webhook Notification| HonoAPI
    Client -.->|Floating WA CTA| WhatsApp
```

---

## 2. Lapisan Komponen & Tanggung Jawab (`apps/`)

Lihat panduan teknis lengkap pengembangan frontend di [`docs/FRONTEND_ARCHITECTURE_GUIDE.md`](./FRONTEND_ARCHITECTURE_GUIDE.md).

### 2.1 Frontend & Feature Tier (`apps/app/` & `apps/src/`)
- **Framework**: Next.js 16.4.5 (App Router, Turbopack, React 19).
- **Styling**: Tailwind CSS v4 dengan Design Tokens BabyShalls (`Quicksand` heading, `Poppins` body — [`apps/app/globals.css`](../apps/app/globals.css) & [`docs/DESIGN.md`](./DESIGN.md) v5.1).
- **Arsitektur 4-Lapisan Ketat**:
  1. `apps/app/**/page.tsx`: Routing wrapper tipis yang mendelegasikan UI ke `apps/src/features/`.
  2. `apps/src/features/<domain>/{components,hooks,utils}/`: Domain terisolasi (`about`, `account`, `auth`, `cart`, `catalog`, `checkout`, `events`, `faq`, `home`, `request-book`, serta 10 domain `admin/*`) dengan batas ketebalan ketat **`<= 250` baris per file `.tsx`**.
  3. `apps/src/hooks/` & `apps/src/lib/query-keys.ts`: TanStack Query v5 hooks dengan factory `queryKeys` terpusat dan invalidasi mutasi menyeluruh.
  4. `apps/src/services/`: Fungsi HTTP murni (`public` + `admin/`) — **satu-satunya lapisan** yang mengimpor `apiClient` (`apps/src/lib/axios.ts`).
- **Session & Client State**:
  - Cart & CMS globals: `CartContext.tsx` (`+ cart-whatsapp.ts`) dan `CmsContext.tsx` (`+ cms-defaults.ts`, `cms-merge.ts`).
  - Session storage & route guards terpusat di `apps/src/lib/auth-storage.ts` dan `apps/src/hooks/useAuthGuard.ts`.

### 2.2 Server API Tier (`apps/server/`)
- **Framework**: Hono v4 TypeScript mounted di `apps/app/api/[[...route]]/route.ts`.
- **ORM & Data Access**: Prisma 7 (`apps/prisma/schema.prisma` + `apps/prisma.config.ts`) dengan adapter `@prisma/adapter-pg` / `@prisma/adapter-neon`.
- **Cache & Accelerator**: `ioredis` & `@upstash/redis` via wrapper aman (`apps/server/lib/redis.ts` dan `idempotency-store.ts`) dengan fallback in-memory otomatis.
- **Security & Middlewares**:
  - JWT stateless signing/verification via `jose` untuk role `USER` dan `ADMIN`.
  - Validasi payload runtime via `zod` v4 + proteksi SSRF, XSS sanitization, dan idempotency key transaksi.

### 2.3 Caching Strategy (Redis & TanStack Query)
1. **Shipping Rates Cache**: Menyimpan tarif ongkir dari Kota Malang per destinasi & berat agar checkout cepat dan hemat kuota API kurir.
2. **Idempotency Key Transaksi & Pendaftaran Event**: Mencegah double-order, race condition stok, dan duplikasi webhook notifikasi.
3. **Graceful Fallback**: Jika Redis tidak tersedia atau `ECONNREFUSED`, aplikasi tetap berjalan normal dengan memory store / query langsung ke PostgreSQL.
4. **Frontend Query Caching**: TanStack Query v5 mengelola cache client/SSR `initialData` melalui `queryKeys` factory tanpa cache poisoning antar list dan detail.

---

## 3. Alur Data Utama (Data Flows)

### 3.1 Alur Transaksi & Checkout (End-to-End)
```mermaid
sequenceDiagram
    autonumber
    actor User as Pelanggan
    participant FE as "Next.js Feature UI & Hooks"
    participant SVC as "Frontend Services Layer"
    participant API as "Hono API (/api/*)"
    participant RD as "Redis / Memory Cache"
    participant SHIP as "Logistics API (Malang)"
    participant MT as "Midtrans Snap"
    participant DB as "PostgreSQL (Prisma 7)"

    User->>FE: Buka Halaman Checkout (Item di Cart)
    FE->>SVC: useSearchRegions & useShippingRates
    SVC->>API: POST /api/shipping/rates (Destinasi, Berat)
    API->>RD: Cek Cache Tarif Ongkir
    alt Cache Hit
        RD-->>API: Return Cached Rates
    else Cache Miss
        API->>SHIP: Request Cek Ongkir (Origin Kota Malang)
        SHIP-->>API: Daftar Tarif Kurir
        API->>RD: Simpan Cache Tarif (TTL)
    end
    API-->>SVC: Opsi Kurir & Biaya Ongkir
    SVC-->>FE: Update Query Cache & Tampilkan Kurir
    User->>FE: Pilih Kurir & Klik Pay Now
    FE->>SVC: Submit Checkout + Idempotency-Key
    SVC->>API: POST /api/orders
    API->>DB: Transaksi Atomik Order & Stok (PENDING_PAYMENT)
    API->>MT: Buat Snap Token
    MT-->>API: Snap Token & Redirect URL
    API-->>FE: Return Snap Token
    FE->>User: Munculkan Midtrans Snap Popup
    User->>MT: Selesaikan Pembayaran
    MT->>API: POST /api/orders/midtrans-webhook (settlement)
    API->>DB: Update Status Pesanan -> PAID
    API-->>MT: 200 OK
```

---

## 4. Topologi Deployment (`apps/`)

Aplikasi dibangun sebagai satu bundel produksi monolith:
- **Standalone Node/VPS (`npm run build`)**: Output Next.js standalone (`output: 'standalone'` di `apps/next.config.ts`) menyajikan frontend SSR + `/api/[[...route]]` Hono API dalam satu proses di port `3000`.
- **Cloudflare Workers Option (`opennextjs-cloudflare`)**: Tersedia skrip `cf:build`, `cf:preview`, dan `cf:deploy` di `apps/package.json`.
