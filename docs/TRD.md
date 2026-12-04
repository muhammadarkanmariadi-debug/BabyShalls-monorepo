# TECHNICAL REQUIREMENTS DOCUMENT (TRD)
# BabyShalls E-Commerce Platform

**Versi:** 2.0.0  
**Tujuan Dokumen:** Spesifikasi teknis stack monolith (`apps/`), standar dependensi, caching Redis & TanStack Query, kontrak transaksi, serta cakupan unit testing.

---

## 1. Spesifikasi Teknis & Stack Dependencies (`apps/package.json`)

BabyShalls berjalan sebagai monolith terpadu di dalam folder `apps/`:

### 1.1 Frontend & UI Layer (`apps/app` & `apps/src`)
- **Core Framework**: `next` (`16.4.5` — App Router, Turbopack), `react` (`19.3.0`), `react-dom` (`19.3.0`), `typescript` (`^5`).
- **Styling & Animation**: `tailwindcss` (`^4`), `@tailwindcss/postcss`, `@tailwindcss/turbopack`, `framer-motion`, `gsap`, `clsx`, `tailwind-merge` (`cn()`).
- **State Management & Data Fetching**:
  - `@tanstack/react-query` (`^5.107.1`) sebagai standar tunggal data fetching, SSR hydration, dan invalidasi cache terpusat via `apps/src/lib/query-keys.ts`.
  - React Context modular (`CartContext.tsx` + `CmsContext.tsx`) untuk state lokal UI/keranjang.
  - *(Catatan: `zustand` sudah dihapus dari dependensi dan `apps/package-lock.json` karena tidak digunakan).*
- **UI Primitives & Rich Features**:
  - `lucide-react` untuk seluruh ikon antarmuka.
  - `react-hot-toast` untuk seluruh notifikasi toast (menggantikan custom toast lama).
  - `@tiptap/react`, `@tiptap/starter-kit`, `@tiptap/extension-link`, `@tiptap/extension-underline` untuk Rich Text Editor Admin.
  - `recharts` untuk grafik analitik dashboard Admin.
  - `qrcode.react` & `html5-qrcode` untuk tiket QR event dan scanner check-in Admin.
  - `@react-oauth/google` untuk login Google pelanggan.
  - `axios` melalui instance tunggal `apiClient` di `apps/src/lib/axios.ts` dan dikonsumsi eksklusif oleh `apps/src/services/`.

### 1.2 Embedded Backend & Data Layer (`apps/server` & `apps/prisma`)
- **API Framework**: `hono` (`^4.13.19`) di-mount pada Next.js Catch-All Route Handler (`apps/app/api/[[...route]]/route.ts`).
- **Database & Prisma 7**: `prisma` (`^7.10.1`), `@prisma/client` (`^7.10.1`), `pg`, `@prisma/adapter-pg`, `@prisma/adapter-neon`, `@neondatabase/serverless`, konfigurasi di `apps/prisma.config.ts`.
- **Cache & Rate Limit**: `ioredis`, `@upstash/redis`, `@upstash/ratelimit` dengan mode fallback otomatis ke in-memory saat Redis lokal tidak tersedia.
- **Security, Validation & Email**:
  - `jose` untuk JWT token signing & verification.
  - `zod` (`^4.6.7`) untuk skema validasi payload REST API.
  - `nodemailer` untuk pengiriman OTP, reset password, order receipt, dan email broadcast.
- **Deployment Adapters**: `@opennextjs/cloudflare` & `wrangler` untuk opsi target Cloudflare, atau Node standalone (`output: 'standalone'`).

---

## 2. Kebijakan Caching (Redis Backend & TanStack Query Frontend)

### 2.1 Backend Cache-Aside & Idempotency (Redis + Memory Fallback)
| Kategori | Mekanisme / Key Pattern | Kebijakan Fallback & Keamanan |
| :--- | :--- | :--- |
| **Ongkir Kurir (Malang Origin)** | Redis Cache-Aside per destinasi subdistrict & total berat (`apps/server/lib/shipping-calculator.ts`, `shipping-regions.ts`) | Fallback langsung ke API/tarif authoritative + backup JSON lokal jika Redis tidak aktif. |
| **Checkout & Event Idempotency** | `runWithIdempotency` (`apps/server/lib/idempotency-store.ts`) memakai Redis `SET NX EX` | Fallback transparan ke in-memory store bila Redis `ECONNREFUSED`; memblokir request paralel (`409`) & mismatch payload (`422`), isolasi IDOR per user. |
| **Rate Limiter Auth & Public Form** | `@upstash/ratelimit` / `ioredis` per IP (`apps/server/lib/redis.ts`) | Graceful bypass dengan warning log bila Redis mati agar alur user tetap berjalan. |

### 2.2 Frontend TanStack Query Key Factory (`apps/src/lib/query-keys.ts`)
Seluruh hooks (`apps/src/hooks/*.ts`) wajib menggunakan `queryKeys`:
- Public domains: `queryKeys.products.*`, `queryKeys.events.*`, `queryKeys.cms.*`, `queryKeys.coupons.*`, `queryKeys.shipping.*`, `queryKeys.orders.*`, `queryKeys.account.*`, `queryKeys.auth.*`, `queryKeys.reviews.*`.
- Admin domains: `queryKeys.admin.*` (`stats`, `analytics`, `products`, `orders`, `events`, `bookRequests`, `coupons`, `cms`, `shortlinks`, `users`, `broadcasts`).
- Mutasi wajib memanggil `queryClient.invalidateQueries(...)` ke seluruh query key terdampak agar UI selalu konsisten tanpa reload manual.

---

## 3. Kontrak Keamanan & Validasi Inti

1. **Proteksi Webhook Midtrans**: Verifikasi signature `SHA-512` dalam waktu konstan (`verifyMidtransSignature`) sebelum memperbarui status pesanan ke `PAID`.
2. **Transaksi Stok & Kuota Atomik**: Pengurangan stok produk, kuota kupon, serta restorasi saat pembatalan order dijalankan secara atomik di Prisma transaction (`checkout-hardening`).
3. **SSRF, XSS & CSV Injection Guard**: Validasi URL target shortlink & SSRF (`isSafePublicHttpUrl`), sanitasi HTML konten/broadcast (`sanitizeBroadcastHtml`), dan escape sel CSV (`escapeCsvCell`).
4. **Kredensial & Environment**: Tidak ada secret hardcoded di repositori; seluruh environment variable dimuat melalui `.env.local` / environment server (lihat [`docs/DEPLOYMENT_AND_ENV_GUIDE.md`](./DEPLOYMENT_AND_ENV_GUIDE.md)).

---

## 4. Standar Verification & Automated Unit Testing (`tsx --test`)

Setiap perubahan kode diverifikasi dengan 5 unit test suite backend + static guards frontend di `apps/`:
- `npm run test:idempotency` (`server/lib/__tests__/idempotency.test.ts`): replay, 409 conflict, IDOR isolation, Redis fallback.
- `npm run test:checkout` (`server/lib/__tests__/checkout-hardening.test.ts`): Midtrans signature, authoritative Malang shipping rates, atomic stock/coupon guards.
- `npm run test:admin` (`server/lib/__tests__/admin-validation.test.ts`): product/coupon schemas, SSRF/XSS/CSV/rich-text sanitizers.
- `npm run test:mailer` (`server/lib/__tests__/mailer-receipt.test.ts`): template email HTML OTP/receipt/broadcast & printable A4 receipt.
- `npm run test:shipping` (`server/lib/__tests__/shipping-regions.test.ts`): normalisasi region & Malang origin backup integrity.
- Static verification: `npm run check:ui`, `npm run typecheck`, `npm run lint` (`0` error & `0` warning), dan `npm run build` di root.
