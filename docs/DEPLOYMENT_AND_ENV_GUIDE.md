# Panduan CI/CD GitHub Actions, Setup VPS & Production Environment Variables
# BabyShalls E-Commerce Monolith

Dokumen ini menjadi panduan resmi untuk mengotomasi *build*, pengujian, sinkronisasi *environment variables*, dan deployment aplikasi **BabyShalls** (Next.js 16 + Hono API `/api/*` + Prisma 7 PostgreSQL + Redis) ke server VPS melalui **GitHub Actions**.

---

## 1. Arsitektur CI/CD & Server

1. **Continuous Integration ([`.github/workflows/ci.yml`](file:///e:/Project/OWN%20PROJECT/BabyShalls/.github/workflows/ci.yml))**
   - Berjalan otomatis pada setiap `push` ke `main` / `backup/**` dan `pull_request` ke `main`.
   - Menjalankan `npm ci --prefix apps`, `npm run prisma:generate`, `npm run typecheck --prefix apps`, `npm run lint --prefix apps`, `npm run check:ui --prefix apps`, 7 suite unit test (`test:idempotency`, `test:checkout`, `test:admin`, `test:mailer`, `test:notifications`, `test:resolution`, `test:shipping`), dan `npm run build`.
2. **Continuous Deployment ([`.github/workflows/deploy.yml`](file:///e:/Project/OWN%20PROJECT/BabyShalls/.github/workflows/deploy.yml))**
   - Berjalan otomatis saat `push` ke branch `main` (mengabaikan perubahan hanya di `docs/**` atau `*.md`) atau secara manual melalui tab **Actions → Run workflow** (`workflow_dispatch`).
   - Menyediakan 3 input manual pada `workflow_dispatch`:
     - `sync_env_from_github` *(default `true`)*: menyusun `apps/.env` dari GitHub Environment `production` lalu mengunggahnya ke VPS via `scp`.
     - `run_db_push` *(default `true`)*: menjalankan `npm run prisma:push` di VPS saat deploy (otomatis aktif saat push ke `main`).
     - `run_db_seed` *(default `true`)*: menjalankan `npm run prisma:seed` di VPS secara idempoten & aman di mode `NODE_ENV=production` (tidak menimpa stok/harga/CMS live, sambil mengisi record baru & 9.016+ wilayah pengiriman).
   - Di VPS, proses deploy menggunakan `git fetch origin main && git reset --hard origin/main` agar file runtime lokal (`apps/.env` dan media upload di `apps/public/uploads/`) **tidak terhapus**, kemudian me-reload PM2 ([`ecosystem.config.cjs`](file:///e:/Project/OWN%20PROJECT/BabyShalls/ecosystem.config.cjs)) dan memverifikasi endpoint `/api/health` serta `/robots.txt`.

---

## 2. Daftar Lengkap Production Environment Variables

Gunakan template [`.env.production.example`](file:///e:/Project/OWN%20PROJECT/BabyShalls/.env.production.example) sebagai acuan saat menyiapkan file `apps/.env.production` lokal sebelum di-import ke GitHub.

### A. Core App, Domain & SEO *(GitHub Variables)*
| Key | Wajib | Contoh Nilai Production | Keterangan |
| :--- | :---: | :--- | :--- |
| `NODE_ENV` | Ya | `production` | Mode runtime Next.js & Hono |
| `NEXT_PUBLIC_SITE_URL` | Ya | `https://babyshalls.com` | Domain canonical untuk SEO (`robots.txt`, `sitemap.xml`, OG, JSON-LD) |
| `NEXT_PUBLIC_API_URL` | Ya | `https://babyshalls.com/api` | Base URL API monolith (tanpa trailing slash) |
| `FRONTEND_URL` | Ya | `https://babyshalls.com` | URL redirect/link email transaksi |
| `NEXT_PUBLIC_WA_NUMBER` | Ya | `6281234567890` | Nomor WhatsApp CS format internasional tanpa `+` |
| `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION` | Opsional | `token-gsc-anda` | Meta verification Google Search Console |

### B. Database & Redis *(GitHub Secrets)*
| Key | Wajib | Contoh Nilai Production | Keterangan |
| :--- | :---: | :--- | :--- |
| `DATABASE_URL` | Ya | `postgresql://user:pass@host:5432/babyshalls_db?schema=public` | Connection string PostgreSQL produksi (VPS atau Managed Postgres) |
| `REDIS_URL` | Opsional | `redis://127.0.0.1:6379` | URL Redis lokal VPS atau Upstash (`rediss://...`). Sistem tetap jalan (*graceful fallback*) bila kosong |

### C. Auth, JWT, Google OAuth & Turnstile
| Key | Tipe GitHub | Wajib | Keterangan |
| :--- | :--- | :---: | :--- |
| `JWT_SECRET` | **Secret** | Ya | Minimal 64 karakter hex acak (`openssl rand -hex 32`). **Wajib beda dari dev!** |
| `CRON_SECRET` | **Secret** | Opsional | Secret token untuk endpoint terjadwal (`openssl rand -hex 24`) |
| `GOOGLE_CLIENT_ID` | **Variable** | Opsional | OAuth 2.0 Client ID dari Google Cloud Console |
| `NEXT_PUBLIC_GOOGLE_CLIENT_ID` | **Variable** | Opsional | Nilai sama dengan `GOOGLE_CLIENT_ID` untuk Google Sign-In di browser |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | **Variable** | Opsional | Site Key Cloudflare Turnstile (anti-spam form *Request a Book*) |
| `TURNSTILE_SECRET_KEY` | **Secret** | Opsional | Secret Key Cloudflare Turnstile |
| `SEED_ADMIN_EMAIL` | **Variable** | Opsional | Email akun admin awal saat seeding DB |
| `SEED_ADMIN_PASSWORD` | **Secret** | Opsional | Password akun admin awal saat seeding DB |
| `REFUND_WINDOW_DAYS` | **Variable** | Opsional | Batas hari garansi pengembalian barang setelah pesanan diterima (default: `3`) |

### D. Payment Gateway Midtrans *(Mode Production)*
| Key | Tipe GitHub | Wajib | Keterangan |
| :--- | :--- | :---: | :--- |
| `MIDTRANS_IS_PRODUCTION` | **Variable** | Ya | Set `true` untuk transaksi riil |
| `NEXT_PUBLIC_MIDTRANS_IS_PRODUCTION` | **Variable** | Ya | Set `true` agar Snap.js memuat `app.midtrans.com/snap/snap.js` |
| `MIDTRANS_SERVER_KEY` | **Secret** | Ya | Server Key Production dari Midtrans Dashboard (`Mid-server-...`) |
| `MIDTRANS_CLIENT_KEY` | **Secret** | Ya | Client Key Production (`Mid-client-...`) |
| `NEXT_PUBLIC_MIDTRANS_CLIENT_KEY` | **Variable** | Ya | Client Key Production untuk atribut `data-client-key` Snap.js |

### E. Logistik Pengiriman — Terkunci di Kota Malang (`RULE 03`)
| Key | Tipe GitHub | Wajib | Keterangan |
| :--- | :--- | :---: | :--- |
| `MALANG_ORIGIN_RAJAONGKIR_ID` | **Variable** | Ya | ID Kecamatan origin Kota Malang (default: `46757`, Sukun/Malang) |
| `ORIGIN_SUBDISTRICT_ID` | **Variable** | Ya | ID Kecamatan origin KiriminAja/RajaOngkir Kota Malang (default: `46757`) |
| `RAJAONGKIR_V2_BASE_URL` | **Variable** | Opsional | Default `https://rajaongkir.komerce.id/api/v1` |
| `BINDERBYTE_BASE_URL` | **Variable** | Opsional | Default `https://api.binderbyte.com` |
| `RAJAONGKIR_V2_API_KEYS` | **Secret** | Ya* | API Key RajaOngkir v2/Komerce (bisa dipisah koma jika multi-key) |
| `RAJAONGKIR_API_KEY` | **Secret** | Opsional | Fallback API key RajaOngkir |
| `BINDERBYTE_API_KEY` | **Secret** | Opsional | API key tracking resi BinderByte |
| `KIRIMINAJA_API_KEY` | **Secret** | Opsional | API key KiriminAja bila digunakan |

### F. Email Transaksional (SMTP) & Google Maps Reviews
| Key | Tipe GitHub | Wajib | Keterangan |
| :--- | :--- | :---: | :--- |
| `SMTP_HOST` | **Variable** | Ya* | Host SMTP (mis. `smtp.gmail.com` atau SMTP Brevo/Resend/Zoho) |
| `SMTP_PORT` | **Variable** | Ya* | `465` (SSL) atau `587` (TLS) |
| `SMTP_SECURE` | **Variable** | Ya* | `true` untuk port `465`, `false` untuk `587` |
| `SMTP_FROM_NAME` | **Variable** | Ya* | `BabyShalls Malang` |
| `SMTP_FROM_EMAIL` | **Variable** | Ya* | `halo@babyshalls.com` |
| `SMTP_USER` | **Secret** | Ya* | Username / email autentikasi SMTP |
| `SMTP_PASS` | **Secret** | Ya* | App Password / SMTP API key |
| `GOOGLE_PLACES_API_KEY` | **Secret** | Opsional | Mengaktifkan review Google Maps live & `AggregateRating` JSON-LD |
| `GOOGLE_PLACE_ID` | **Variable** | Opsional | Place ID Google Maps toko BabyShalls Malang |
| `NEXT_PUBLIC_GOOGLE_API_KEY` | **Variable** | Opsional | Google API Key frontend (jika dipakai) |
| `NEXT_PUBLIC_DROPBOX_APP_KEY` | **Variable** | Opsional | Dropbox Chooser key (jika dipakai) |

### G. Akses SSH Deployment *(GitHub Environment `production`)*
| Key | Tipe GitHub | Wajib | Keterangan |
| :--- | :--- | :---: | :--- |
| `SSH_HOST` | **Variable** | Ya | IP publik atau hostname VPS |
| `SSH_PORT` | **Variable** | Ya | Port SSH (default `22`) |
| `SSH_USER` | **Variable** | Ya | Username SSH di VPS (mis. `ubuntu` atau `deploy`) |
| `DEPLOY_PATH` | **Variable** | Ya | Direktori repo di VPS, misalnya `/var/www/babyshalls` |
| `SSH_PRIVATE_KEY` | **Secret** | Ya | Private key OpenSSH untuk login GitHub Actions ke VPS |

---

## 3. Checklist Transisi Sandbox → Production

Sebelum mengarahkan domain produksi ke VPS, pastikan hal berikut sudah diperbarui di dashboard pihak ketiga:
1. **Midtrans Dashboard (Production)**:
   - Set *Payment Notification URL* ke: `https://<DOMAIN_ANDA>/api/orders/midtrans-webhook`
   - Set *Finish / Unfinish / Error Redirect URL* ke `https://<DOMAIN_ANDA>/checkout`
2. **Google Cloud Console (OAuth 2.0)**:
   - Tambahkan `https://<DOMAIN_ANDA>` ke **Authorized JavaScript origins** dan **Authorized redirect URIs**.
3. **Cloudflare Turnstile** *(jika diaktifkan)*:
   - Tambahkan domain produksi ke daftar allowed hostnames widget Turnstile.
4. **Database Schema & Seed Otomatis**:
   - Pada setiap `push` ke `main` (dan default `workflow_dispatch`), workflow deploy otomatis menjalankan `npm run prisma:push` diikuti `npm run prisma:seed` yang berjalan dalam mode *production safe-upsert* (menambah data awal/wilayah pengiriman baru tanpa menimpa stok, harga, kupon, atau konten CMS produksi yang sudah diubah).

---

## 4. Cara Auto-Import Variables ke GitHub

Repositori sudah menyediakan [`scripts/import-github-env.ps1`](file:///e:/Project/OWN%20PROJECT/BabyShalls/scripts/import-github-env.ps1) (Windows PowerShell) dan [`scripts/import-github-env.sh`](file:///e:/Project/OWN%20PROJECT/BabyShalls/scripts/import-github-env.sh) (Linux/macOS/Git Bash) yang otomatis memisahkan `[SECRET]` dan `[VAR]` tanpa pernah mencetak nilai rahasia ke terminal.

### Langkah 1 — Login GitHub CLI
```powershell
gh auth login
```

### Langkah 2 — Siapkan File Production Lokal
Salin [`.env.production.example`](file:///e:/Project/OWN%20PROJECT/BabyShalls/.env.production.example) menjadi `apps\.env.production` (sudah masuk `.gitignore`) lalu isi nilainya.

### Langkah 3 — Preview (Dry Run)
```powershell
.\scripts\import-github-env.ps1 -EnvFile apps\.env.production -DryRun
```

### Langkah 4 — Import ke GitHub Environment `production`
```powershell
.\scripts\import-github-env.ps1 -EnvFile apps\.env.production -SshKeyFile "$HOME\.ssh\babyshalls_deploy"
```
> Jika ingin mengimport ke level Repository (bukan Environment `production`), tambahkan parameter `-Environment ""`.

---

## 5. Setup Server VPS (Ubuntu / Debian)

1. **Generate SSH Deploy Key** (di komputer lokal atau di VPS):
   ```bash
   ssh-keygen -t ed25519 -C "github-actions-babyshalls" -f ~/.ssh/babyshalls_deploy -N ""
   ```
   Tambahkan isi `babyshalls_deploy.pub` ke `~/.ssh/authorized_keys` milik user deploy di VPS.
2. **Jalankan Bootstrap Script di VPS**:
   Unggah atau jalankan [`scripts/setup-vps.sh`](file:///e:/Project/OWN%20PROJECT/BabyShalls/scripts/setup-vps.sh) sebagai root / `sudo`:
   ```bash
   sudo DOMAIN="babyshalls.com" ENABLE_SSL="true" CERTBOT_EMAIL="halo@babyshalls.com" \
     APP_USER="ubuntu" bash scripts/setup-vps.sh
   ```
3. **Verifikasi Setelah Deploy Pertama**:
   ```bash
   pm2 status
   curl -i http://127.0.0.1:3000/api/health
   curl -I https://babyshalls.com/robots.txt
   ```

