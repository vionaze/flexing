# Flexing — Portfolio Website

Platform portfolio dual-track: **Super Intelligence (SI)** dan **WEB3/Crypto**.

## Fitur

- Landing page dengan pemilihan jalur SI / WEB3-Crypto
- Studio privat di `/adminku` (login + proteksi proxy) — tidak ditautkan dari halaman publik
- Tambah porto cukup dengan **paste URL** — AI otomatis menyiapkan judul, deskripsi, tag, dan thumbnail
- Halaman **KOL roster** di `/kols`: daftar KOL AI di bawah manajemen FEYBER
  - Registrasi mandiri di `/kols/register` — profil masuk sebagai **pending** sampai di-approve admin
  - KOL membuka/edit/hapus profilnya sendiri di `/kols/profil` memakai nickname + password pribadi
  - Tampilan **Agency** (daftar compact A–Z): pilih KOL, tipe posting, dan harga penawaran, lalu kirim brief via email atau WhatsApp
  - Admin KOL di `/kols/admin`: approve/unapprove, edit, dan hapus profil
  - Setiap profil bisa upload PFP sendiri saat registrasi/edit; kalau tidak ada pakai default silhouette
  - Roster tampil kompak 4 kolom; klik kartu untuk membuka detail bio penuh, sosial, dan semua rate
  - Profil KOL disimpan di **PostgreSQL**; login/registrasi dilindungi rate limit + CAPTCHA ALTCHA
- Data porto tersimpan sebagai `data/portfolio.json` (bisa di-commit ke Git)
- Semua aksi tercatat di `data/LOG.md` — audit trail bisa di-track lewat git history GitHub
- Opsional: auto-commit data + log ke GitHub setiap perubahan

## Stack

| Lapisan | Teknologi |
|---|---|
| Framework | Next.js 16 (App Router) + TypeScript |
| Styling | Tailwind CSS 4 |
| Auth | bcrypt + JWT session cookie (jose) + `proxy.ts` + CAPTCHA ALTCHA |
| Scraper | cheerio |
| AI | OpenAI-compatible chat completions (opsional) |
| Data | PostgreSQL (KOL) + file JSON/Markdown portfolio & log |

## Quick Start

```bash
npm install
cp .env.example .env.local
# isi .env.local sesuai docs/SETUP.md (DATABASE_URL, ALTCHA_HMAC_SECRET, auth hash)
npm run kols:migrate
npm run dev
```

Buka http://localhost:3000

## Struktur

```
src/
  app/
    page.tsx              # Landing (pilih SI / WEB3)
    si/page.tsx           # Portfolio SI
    web3/page.tsx         # Portfolio WEB3/Crypto
    adminku/              # Studio privat (login + kelola porto)
    kols/                 # Roster KOL publik, daftar, profil, admin
    api/                  # Route handlers
  components/
  lib/                    # auth, db, log, enrich, scrape, github, kols, pg, altcha
  proxy.ts                # Proteksi route /adminku (Next.js 16)
scripts/
  kols-schema.sql         # Schema PostgreSQL KOL + rate limit + ALTCHA
  migrate-kols.mjs        # Terapkan schema
  import-kols.mjs         # Import data/kols.json lama ke Postgres
  backup-kols-db.sh       # Backup pg_dump harian
data/
  portfolio.json          # Data porto
  kols.json               # (legacy) sumber import KOL, tidak dipakai runtime
  LOG.md                  # Audit trail aktivitas
```

## Dokumentasi

- [docs/SETUP.md](docs/SETUP.md) — konfigurasi env, generate password hash, AI key, auto-commit GitHub
- [docs/KOLS.md](docs/KOLS.md) — fitur KOL roster: route, data, auth, alur agency, dan catatan operasional

## Keamanan

- Password admin **tidak** disimpan di kode. Simpan bcrypt hash-nya di `.env.local`.
- `.env*` sudah masuk `.gitignore` — jangan di-commit.
- Session memakai cookie `httpOnly` + JWT yang di-sign dengan `AUTH_SECRET`
  (verifikasi dibatasi ke `HS256`).
- Login/registrasi KOL dilindungi rate limit Postgres + CAPTCHA ALTCHA (proof-of-work).
- Profil KOL ada di PostgreSQL; password KOL disimpan sebagai hash bcrypt dan
  tidak pernah dikembalikan API. Lebih lengkap di [docs/KOLS.md](docs/KOLS.md).
