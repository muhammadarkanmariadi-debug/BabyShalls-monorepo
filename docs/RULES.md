# DEVELOPMENT RULES & ANTI-BIAS GOVERNANCE
# BabyShalls Engineering Guardrails

**Dokumen Acuan:** `docs/RULES.md` (v2.0)  
**Status:** Wajib Dipatuhi oleh Seluruh Pengembang & AI Agents  
**Tujuan:** Mencegah *scope creep*, menjaga arsitektur modular 4-lapisan, konsistensi UI/UX BabyShalls v5.1, serta menjamin kualitas kode produksi.

---

## 1. Aturan Penguncian Ruang Lingkup (Scope Locking Rules)

### RULE 01: Single-Store Boutique Only (Dilarang Membawa Logika Multi-Tenant)
- **Larangan Keras:** Dilarang menambahkan entitas `Tenant`, `TenantStaff`, `Store`, `Merchant`, atau alur *multi-seller marketplace* ke dalam codebase BabyShalls.
- **Prinsip:** BabyShalls adalah toko tunggal milik sendiri di Kota Malang. Semua produk dan pesanan dimiliki secara eksklusif oleh BabyShalls.

### RULE 02: Dilarang Menghidupkan Kembali Service AI / Machine Learning di Fase 1
- **Larangan Keras:** Tidak ada microservice FastAPI, LangChain, ChromaDB, Ollama, model Qwen, atau Voice Assistant di Fase 1.
- **Prinsip:** Pencarian memakai query/filter terstruktur dan bantuan pelanggan memakai **WhatsApp Direct CTA**.

### RULE 03: Logistik Mutlak Terkunci di Kota Malang
- **Prinsip:** Titik awal (*origin*) pengiriman harus selalu berasal dari **Kota Malang, Jawa Timur** (lokasi butik fisik BabyShalls).
- **Larangan Keras:** Dilarang mengimplementasikan multi-origin atau kalkulasi pengiriman dari gudang luar Malang.

---

## 2. Standar Clean Code, Modularitas & Arsitektur Frontend

### RULE 04: Modularitas Berbasis Fitur (`<= 250` Baris per File `.tsx`)
- **Prinsip:** Setiap komponen dan halaman `.tsx` di `apps/app/` dan `apps/src/` **WAJIB `<= 250` baris** dengan tanggung jawab tunggal (*Single Responsibility Principle*).
- **Struktur:**
  - Halaman `apps/app/**/page.tsx` harus tipis dan mendelegasikan tampilan ke `apps/src/features/<domain>/components/`.
  - Pisahkan komponen beranda ke `apps/src/components/home/` (contoh: `HeroSection.tsx`, `HampersBanner.tsx`, `CampaignBanner.tsx`) dan komponen lintas-fitur ke `apps/src/components/{common,layout,ui,admin,events,receipt}/`.
  - Seluruh impor lintas direktori wajib memakai alias `@/` (hindari deep relative path `../../`).
  - Dilarang meninggalkan dead code, mock file tidak terpakai, atau dependensi kosong (contoh: `zustand` sudah dihapus; sinkronkan `apps/package-lock.json` setiap kali `apps/package.json` berubah).

### RULE 05: Konsistensi Desain Visual (*BabyShalls Design System v5.1 & Anti-Slop*)
- **Single Source of Truth:** [`apps/app/globals.css`](../apps/app/globals.css), [`docs/DESIGN.md`](./DESIGN.md) v5.1, dan [`apps/.agents/skills/babyshalls-ui-guardrails/SKILL.md`](../apps/.agents/skills/babyshalls-ui-guardrails/SKILL.md).
- **Token Resmi:**
  - Kanvas & Surface: `#FFF6EA` (page canvas), `#FFFBF5` (subtle strip/header), `#FFFFFF` (cards, modals & editorial canvas), `#F9E0C8` (warm highlight).
  - Teks & Border: `#4A2A1C` (headings/primary ink), `#7A5644` (body/muted text), `#F2E4D6` & `#E6D2C0` (borders), `#C9B3A5` (disabled).
  - Aksen Utama: `#B05A26` / hover `#8E431A` (Terracotta CTA).
  - Semantik: Forest Green `#2A6E37` (WhatsApp CTA & Verified badge di `#DDF1E5`), Danger `#C0392B`, overlay modal hangat `bg-[#4A2A1C]/40`–`85`.
  - Tipografi: `font-heading` (`Quicksand`) untuk heading dan `font-sans` (`Poppins`) untuk body, form, & navigasi.
- **Anti-Slop Guardrail:** Dilarang keras warna Tailwind di luar palet (`indigo-*`, `purple-*`, `slate-*`, `zinc-*`, `emerald-*`, dll.), gradien AI `bg-gradient-to-*`, emoji di heading/tombol, maupun hex di luar daftar resmi `apps/app/globals.css`. Wajib lolos penuh `npm run check:ui --prefix apps` (`0` violations).

---

## 3. Aturan Data Fetching, React 19, Backend & Caching

### RULE 06: Redis Graceful Degradation
- Backend (`apps/server/lib/redis.ts` dan `idempotency-store.ts`) wajib memiliki fallback aman ke in-memory / DB jika Redis tidak aktif — **TIDAK BOLEH CRASH**.

### RULE 07: Integritas Migrasi Prisma 7
- Dilarang mengedit file migrasi yang sudah diterapkan. Skema berada di `apps/prisma/schema.prisma` (`apps/prisma.config.ts`). Kolom mata uang wajib memakai `Decimal`, bukan `Float`.

### RULE 08: Idempotensi Transaksi & Webhook Pembayaran
- Checkout, pendaftaran event, dan webhook `/api/orders/midtrans-webhook` wajib idempoten (`runWithIdempotency` + transaksi stok atomik).

### RULE 09: Full English Localization (Strict Language Governance — MoU)
- Seluruh antarmuka publik, akun, dan admin, nama komponen/simbol TypeScript (contoh: `BackButton`, `HampersBanner`), pesan validasi, notifikasi toast, email transaksional, dan error response API **WAJIB menggunakan Bahasa Inggris**.

### RULE 10: Pemisahan 4-Lapisan Data Fetching & TanStack Query v5
- Dilarang keras memanggil `apiClient` langsung di komponen UI atau halaman Next.js. Alur wajib: `UI Component -> Hook -> Service (apps/src/services/) -> apiClient`.
- Seluruh query dan invalidasi mutasi wajib menggunakan `queryKeys` terpusat di `apps/src/lib/query-keys.ts`, serta menggunakan `QueryStateBoundary` untuk state loading/error/empty dan `auth-storage.ts` / `useAuthGuard.ts` untuk sesi auth.

### RULE 11: Keamanan Hook React 19, TypeScript Ketat & Nol Warning ESLint
- **Zero explicit `any`**: Dilarang menulis `: any` atau `as any` di `apps/app/` dan `apps/src/`.
- **Zero ESLint warnings/errors**: Patuhi `react-hooks/set-state-in-effect` (gunakan `useSyncExternalStore` untuk hydration/auth, derived state untuk sinkronisasi props, atau `queueMicrotask` + cancellation flag untuk state eksternal), gunakan `useRouter().push()` alih-alih `window.location.href` untuk rute internal, serta standarisasi notifikasi pada `react-hot-toast` dan format rupiah pada `formatIDR` (`@/lib/utils`).

---

## 4. Protokol Verifikasi Wajib Sebelum Commit & Deploy

Setiap perubahan kode wajib lolos seluruh perintah verifikasi berikut tanpa exception:
```powershell
cd apps
npm run check:ui      # 0 violations di seluruh .tsx
npm run typecheck     # 0 TypeScript errors
npm run lint          # 0 ESLint errors AND 0 warnings
npm run test:idempotency; npm run test:checkout; npm run test:admin; npm run test:mailer; npm run test:shipping
cd ..
npm run build         # 0 production build errors
```
