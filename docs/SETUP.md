# Setup Guide

Panduan konfigurasi Flexing Portfolio.

## 1. Salin environment file

```bash
cp .env.example .env.local
```

### Database PostgreSQL (data KOL)

Profil KOL disimpan di Postgres (bukan file JSON). Buat role + database khusus:

```bash
sudo -u postgres psql -c "CREATE ROLE feyber_kols LOGIN PASSWORD 'GANTI_PASSWORD_KUAT';"
sudo -u postgres createdb -O feyber_kols feyber_kols
```

Isi `DATABASE_URL` di `.env.local`:

```
DATABASE_URL=postgresql://feyber_kols:GANTI_PASSWORD_KUAT@127.0.0.1:5432/feyber_kols
```

Lalu terapkan schema (butuh Node yang mendukung `--env-file-if-exists`, mis. Node 20.6+):

```bash
npm run kols:migrate
```

Kalau ada data lama di `data/kols.json`, import dengan:

```bash
npm run kols:import
```

### CAPTCHA ALTCHA

Login/registrasi KOL memakai CAPTCHA proof-of-work ALTCHA self-hosted. Generate
secret lalu isi `ALTCHA_HMAC_SECRET`:

```bash
openssl rand -hex 32
```

Nilai secret harus sama di semua instance. Tanpa secret, endpoint CAPTCHA
mengembalikan `503` dan form KOL tidak bisa disubmit.

## 2. Generate password admin (bcrypt hash)

Password admin **tidak** ditulis plaintext. Generate hash-nya:

```bash
node -e "console.log(require('bcryptjs').hashSync('PASSWORD_KAMU', 12))"
```

Tempel hasilnya ke `AUTH_ADMIN_HASH` di `.env.local`.

### Admin KOL (`/kols/admin`)

Admin KOL memakai password terpisah. Generate hash-nya dengan cara yang sama,
lalu tempel ke `KOLS_ADMIN_HASH` di `.env.local`. Kalau `KOLS_ADMIN_HASH` kosong,
login admin KOL akan ditolak (fitur publik `/kols` tetap jalan).

```bash
node -e "console.log(require('bcryptjs').hashSync('PASSWORD_ADMIN_KOL', 12))"
```

### Escape karakter `$` (WAJIB)

`@next/env` melakukan variable expansion, sehingga hash bcrypt yang mengandung
`$2b$12$...` akan terpotong. Escape setiap `$` menjadi `\$`:

```
# Salah (hash akan rusak):
AUTH_ADMIN_HASH=$2b$12$UrmiMHt7...

# Benar:
AUTH_ADMIN_HASH=\$2b\$12\$UrmiMHt7...
```

## 3. Generate `AUTH_SECRET`

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

## 4. AI enrichment (opsional)

Tanpa API key, fitur AI tetap jalan memakai fallback metadata halaman
(`og:title`, `og:description`, dsb).

Untuk deskripsi yang digenerate AI, isi:

```
AI_API_KEY=sk-...
AI_BASE_URL=https://api.openai.com/v1
AI_MODEL=gpt-4o-mini
```

`AI_BASE_URL` bisa diganti ke endpoint OpenAI-compatible lain
(Anthropic proxy, OpenRouter, dsb.).

## 5. Auto-commit ke GitHub (opsional)

Supaya `data/portfolio.json` dan `data/LOG.md` otomatis ter-commit ke repo
GitHub setiap ada perubahan:

1. Buat Personal Access Token dengan scope `contents:write` pada repo target
   (fine-grained PAT disarankan).
2. Isi di `.env.local`:

```
GITHUB_TOKEN=ghp_xxx
GITHUB_OWNER=vionaze
GITHUB_REPO=flexing
```

Tanpa ketiga env ini, sync otomatis nonaktif — kamu tetap bisa commit manual:

```bash
git add data/portfolio.json data/LOG.md && git commit -m "update portfolio"
```

> Catatan: sync otomatis hanya mencakup `data/portfolio.json` dan `data/LOG.md`.
> Data KOL sekarang ada di PostgreSQL dan tidak ikut auto-commit GitHub. File
> lama `data/kols.json` di-ignore Git dan hanya menjadi sumber import.

## 6. Jalankan

```bash
npm run dev      # development
npm run build    # build produksi
npm run start    # jalankan build produksi
```

## Catatan deployment

Penyimpanan file (`data/`) bekerja optimal di environment yang filesystem-nya
persisten (VPS, server sendiri, `npm start` lokal). Di serverless (mis. Vercel)
penulisan file tidak persisten antar request — untuk itu aktifkan auto-commit
GitHub dan/atau pindah ke database di iterasi berikutnya.

Profil KOL disimpan di PostgreSQL; jalankan `npm run kols:migrate` setelah
deploy/pull. Backup harian bisa dipasang dengan `scripts/backup-kols-db.sh`
(cron 02:30, retensi 14 hari, output `/root/backups/feyber-kols/`). Detail
fitur KOL ada di [KOLS.md](KOLS.md).

## Default admin

Tidak ada password default. Generate hash sendiri dan isi `AUTH_ADMIN_HASH`
(studio) serta `KOLS_ADMIN_HASH` (admin KOL) di `.env.local` sebelum menjalankan
aplikasi.
