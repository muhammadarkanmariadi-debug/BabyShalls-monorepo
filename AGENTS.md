# AGENTS.MD - AI AGENT CONTEXT & WORKSPACE GUIDE
# BabyShalls E-Commerce Platform

Selamat datang di repositori **BabyShalls**. Dokumen ini adalah panduan navigasi konteks utama (*Context Hub*) bagi setiap AI Agent dan pengembang manusia untuk memastikan konsistensi kode, mencegah bias peninggalan masa lalu (*legacy bias*), dan menjaga arsitektur tetap bersih, modular, serta *scalable*.

---

## 1. Ringkasan Proyek & Identitas Brand
- **Bisnis**: Butik Toko Buku Anak Kurasi & Mainan Kayu Edukasi (Single-Store D2C) berbasis di **Kota Malang, Jawa Timur**.
- **Konsep Desain**: *Warm Cozy Editorial Boutique* — Single Source of Truth di [`apps/app/globals.css`](file:///e:/Project/OWN%20PROJECT/BabyShalls/apps/app/globals.css) & [`docs/DESIGN.md`](file:///e:/Project/OWN%20PROJECT/BabyShalls/docs/DESIGN.md) v5.1 (Latar `#FFF6EA` / `#FFFFFF`, font heading `Quicksand`, body `Poppins`, aksen Terracotta `#B05A26`, tinta Warm Brown `#4A2A1C`).
- **Target Rilis**: Fase 1 (Toko & Pembayaran Midtrans, Cek Ongkir Otomatis KiriminAja Malang, Event/Workshop, Jastip Book Request, Admin Semi-CMS).

---

## 2. Peta Navigasi Dokumentasi (`docs/`)

Setiap kali Anda menerima tugas atau instruksi baru, **baca dokumen acuan terkait di folder `docs/` terlebih dahulu**:

| Kebutuhan Tugas / Pertanyaan | Dokumen Acuan Wajib |
| :--- | :--- |
| **Persyaratan Fitur & Ruang Lingkup Bisnis** | [`docs/PRD.md`](file:///e:/Project/OWN%20PROJECT/BabyShalls/docs/PRD.md) |
| **Arsitektur Sistem, Alur Data & Deployment** | [`docs/ARCHITECTURE.md`](file:///e:/Project/OWN%20PROJECT/BabyShalls/docs/ARCHITECTURE.md) |
| **Standar Arsitektur Frontend, Hooks & Services (Wajib)** | [`docs/FRONTEND_ARCHITECTURE_GUIDE.md`](file:///e:/Project/OWN%20PROJECT/BabyShalls/docs/FRONTEND_ARCHITECTURE_GUIDE.md) |
| **Spesifikasi Teknis, Dependensi & Redis Cache** | [`docs/TRD.md`](file:///e:/Project/OWN%20PROJECT/BabyShalls/docs/TRD.md) |
| **Aturan Rekayasa, Batasan & Anti-Bias (Wajib)** | [`docs/RULES.md`](file:///e:/Project/OWN%20PROJECT/BabyShalls/docs/RULES.md) |
| **Kontrak Payload REST API & Error Codes** | [`docs/API_SPECIFICATION.md`](file:///e:/Project/OWN%20PROJECT/BabyShalls/docs/API_SPECIFICATION.md) |
| **Skema Database PostgreSQL & Prisma Model** | [`docs/DATABASE_SCHEMA.md`](file:///e:/Project/OWN%20PROJECT/BabyShalls/docs/DATABASE_SCHEMA.md) |
| **Panduan Gaya Desain, Warna, & Tipografi** | [`docs/DESIGN.md`](file:///e:/Project/OWN%20PROJECT/BabyShalls/docs/DESIGN.md) |
| **Panduan Deployment & Environment Server** | [`docs/DEPLOYMENT_AND_ENV_GUIDE.md`](file:///e:/Project/OWN%20PROJECT/BabyShalls/docs/DEPLOYMENT_AND_ENV_GUIDE.md) |
| **Konteks Sprint & Alur Kerja Dev 1 (Arkan - Lokal)** | [`docs/DEV1_ARKAN_SPRINT_PLAYBOOK.md`](file:///e:/Project/OWN%20PROJECT/BabyShalls/docs/DEV1_ARKAN_SPRINT_PLAYBOOK.md) *(jika tersedia di workspace lokal)* |

> **Aturan Otomatis Dev 1 (Arkan — Laptop Lokal):** Jika file [`docs/DEV1_ARKAN_SPRINT_PLAYBOOK.md`](file:///e:/Project/OWN%20PROJECT/BabyShalls/docs/DEV1_ARKAN_SPRINT_PLAYBOOK.md) ada di workspace ini, AI Agent **WAJIB membacanya secara otomatis** sebelum memulai task sprint apa pun dan mengikuti alur **5-Step Gate**: (1) Sync konteks Notion & `docs/`, (2) Buat **Implementation Plan** dan tunggu **verifikasi Arkan** sebelum mengedit kode, (3) Update Notion ke `In Progress` & eksekusi, (4) Verifikasi `npm run build` (`0 error`) & siapkan poin review, (5) Update Notion ke `Review / Check` dengan ringkasan perubahan.

---

## 3. Aturan Ketat untuk AI Agent (*Strict Anti-Bias Guardrails*)

1. **NO MULTI-TENANCY**: Dilarang memasukkan konsep `Tenant`, `TenantStaff`, `Store`, atau multi-seller marketplace. BabyShalls adalah toko tunggal milik sendiri.
2. **NO HEAVY AI MICROSERVICE DI FASE 1**: Dilarang menambahkan FastAPI, LangChain, ChromaDB, Ollama, atau voice assistant. Layanan interaktif menggunakan WhatsApp direct CTA.
3. **LOGISTICS ORIGIN TERKUNCI DI KOTA MALANG**: Perhitungan ongkir KiriminAja harus selalu menggunakan titik asal Kota Malang (Jl. Cempaka No. 12, Malang).
4. **REDIS GRACEFUL FALLBACK**: Integrasi Redis di monolith API (`apps/server/lib/redis.ts`) wajib memiliki mode fallback jika Redis belum berjalan secara lokal.
5. **CLEAN MODULAR FEATURE ARCHITECTURE (`<= 250` Baris/File)**: Setiap halaman di `apps/app/` harus tipis dan mendelegasikan UI + logika ke `apps/src/features/<domain>/{components,hooks,utils}` (`<= 250` baris per file `.tsx`), memisahkan HTTP ke `apps/src/services/` dan state/caching ke TanStack Query v5 (`apps/src/lib/query-keys.ts`). Dilarang memanggil `apiClient` langsung di UI, menggunakan `: any`/`as any`, atau memicu warning ESLint (`0` errors & `0` warnings, patuh `react-hooks/set-state-in-effect` via `useSyncExternalStore` / derived state / `queueMicrotask`).
6. **FULL ENGLISH LOCALIZATION (MoU Requirement)**: Seluruh antarmuka publik, akun, dan admin (UI, navigasi, nama komponen/file seperti `BackButton` dan `HampersBanner`, form, toast `react-hot-toast`, modal, email, error responses) dan dokumentasi teknis terbaru wajib menggunakan Bahasa Inggris sesuai kesepakatan MoU klien.
7. **ARCHITECTURE & UI/UX ANTI-SLOP SKILLS (WAJIB)**: Setiap perubahan di `apps/app/` atau `apps/src/` **WAJIB** membaca dan mematuhi [`apps/.agents/skills/babyshalls-architecture-standards/SKILL.md`](file:///e:/Project/OWN%20PROJECT/BabyShalls/apps/.agents/skills/babyshalls-architecture-standards/SKILL.md) serta [`apps/.agents/skills/babyshalls-ui-guardrails/SKILL.md`](file:///e:/Project/OWN%20PROJECT/BabyShalls/apps/.agents/skills/babyshalls-ui-guardrails/SKILL.md), lalu lulus penuh `npm run check:ui`, `npm run typecheck`, `npm run lint`, dan `npm run build` dengan **0 error & 0 warning**.

---

## 4. Perintah Operasional Cepat (*CLI Commands*)

Arsitektur BabyShalls berjalan sebagai **Monolith** di `apps/` (Next.js 16 Storefront + Hono REST API `/api/*` + Prisma 7 PostgreSQL + Redis). Semua perintah dapat dijalankan langsung dari root direktori proyek:
```bash
# Menjalankan Monolith (Storefront & API di http://localhost:3000):
npm run dev
# Atau di Windows PowerShell / CMD:
.\dev.bat

# Build, Lint, UI Guardrails & Validasi TypeScript:
npm run build                        # Memverifikasi monolith dengan 0 error
npm run typecheck --prefix apps      # Verifikasi TypeScript (tsc --noEmit)
npm run lint --prefix apps           # Verifikasi ESLint (0 error & 0 warning)
npm run check:ui --prefix apps       # Verifikasi anti-slop UI palette & rules

# Unit Tests (dari root):
npm run test:idempotency --prefix apps
npm run test:checkout --prefix apps
npm run test:admin --prefix apps
npm run test:mailer --prefix apps
npm run test:shipping --prefix apps

# Database Prisma 7 (prisma.config.ts) & Sinkronisasi Lockfile:
npm run prisma:generate
npm run prisma:push
npm run prisma:seed
# Catatan: jika menambah/menghapus dependensi di apps/package.json, jalankan:
npm install --package-lock-only --prefix apps
```

