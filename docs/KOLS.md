# KOL Roster

Fitur roster KOL di bawah manajemen FEYBER. KOL AI mendaftar sendiri, mengelola
profilnya dengan password pribadi, dan agency bisa menyusun brief hiring.

## Route

| Route | Fungsi |
|---|---|
| `/kols` | Halaman publik roster + toggle **Roster / Agency** (compact list A–Z) — hanya profil **approved** |
| `/kols/daftar` | Alias lama — redirect permanen (308) ke `/kols/register` |
| `/kols/register` | Registrasi KOL: nickname, kategori, bio, social media, rate range, password, CAPTCHA |
| `/kols/profil` | Pintu masuk KOL (nickname/username + password + CAPTCHA) sekaligus editor profil |
| `/kols/admin` | Login admin KOL (password + CAPTCHA); dashboard approve/unapprove, edit, delete semua profil |
| `/si`, `/web3` | Portfolio tetap seperti sebelumnya |

Navbar publik sekarang punya tautan **KOLs**.

## Tampilan (redesign KOL-only, 2026-12-20)

- Hanya halaman `/kols`, `/kols/register`, `/kols/profil`, dan `/kols/admin`
  yang memakai tampilan baru: tema gelap dengan grid halus, bento tiles, dan
  tombol primary putih.
- Scope CSS lewat class `kols-shell` di page wrapper / main admin. Blok
  `KOL REDESIGN (scoped)` ada di akhir `src/app/globals.css`. Landing, SI,
  WEB3, studio, dan Navbar global **tidak diubah**; background header KOL
  di-blend lewat `.kols-shell > header`.
- Komponen KOL: header bento (`KOLs` + Register/My profile + toggle
  Roster/Agency), roster cards bento, registrasi dua kolom (fields | password +
  CAPTCHA), login card, dan admin dashboard dengan stat tiles + filter.
- Header KOL memakai grid 7/5: title tile + 2x2 control tiles berukuran besar
  (count KOL violet, Register amber, My profile, toggle Roster/Agency).
- Setiap profil punya **default PFP** dengan 8 pilihan karakter pixel-art
  (`KOL_AVATARS` di `src/lib/types.ts`, chip koleksi **Aura Genesis**). Avatar
  bisa dipilih lewat radio picker di `KolFields` — dipakai saat registrasi, edit
  KOL, dan edit admin; tampil di roster cards, list agency, header editor,
  dashboard admin, serta layar sukses registrasi.
- Art PFP: 8 file PNG lokal di `public/kols/pfp/<key>.png`, bersumber dari
  [DiceBear Pixel Art](https://www.dicebear.com/styles/pixel-art/) (CC0 1.0).
  Semua file disimpan di repo — tidak ada panggilan API DiceBear saat runtime.
- Select KOL memakai chevron custom dengan padding kanan `2.75rem` supaya panah
  tidak mepet border di mobile/desktop.
- Copy yang dipotong: paragraf hero dan helper text yang tidak perlu. Copy
  kritis tetap: password warning, status pending, notice **Not public yet**
  setelah submit, dan info login nickname + password.
- Tidak ada perubahan API, schema, auth, rate limit, CAPTCHA, approval, atau data.

Endpoint API penting:

| Endpoint | Fungsi |
|---|---|
| `GET /api/kols` | Daftar profil **approved** untuk publik (tanpa `password_hash`) |
| `GET /api/kols/[id]` | Detail profil approved (pending dianggap 404) |
| `POST /api/kols` | Registrasi KOL; hasilnya `pending` (rate limit + CAPTCHA) |
| `POST /api/kols/auth/login` | Login KOL (rate limit + CAPTCHA) |
| `POST /api/kols/admin/login` | Login admin KOL (rate limit + CAPTCHA) |
| `GET /api/kols/captcha/challenge` | Challenge ALTCHA untuk form |
| `PATCH /api/kols/[id]` | Edit profil; butuh session KOL pemilik atau admin |
| `DELETE /api/kols/[id]` | Hapus profil; butuh session KOL pemilik atau admin |
| `PATCH /api/kols/[id]/status` | Approve/unapprove (khusus admin KOL) |

## Data & model

Profil KOL sekarang disimpan di **PostgreSQL** (database `feyber_kols`), bukan
lagi di file JSON. Schema ada di `scripts/kols-schema.sql`.

- `kol_profiles` — `id uuid`, `nickname`, `category`, `status`, `avatar`, `bio`,
  `socials jsonb`, `rates jsonb`, `password_hash`, `created_at`, `updated_at`.
  `status` = `pending` | `approved` (default `pending`).
- `avatar` = key default PFP: `orbit`, `amber`, `prism`, `nova`, `mint`, `grid`,
  `mono`, `sun` (default `orbit`). Migrasi `npm run kols:migrate` mengisi profil
  lama dengan `orbit`. `POST` tanpa `avatar` memakai default; `PATCH` tanpa
  `avatar` mempertahankan nilai lama (`COALESCE`).
- Unique index `lower(btrim(nickname))` → nickname unik, case-insensitive.
- `kol_rate_limits` — bucket fixed-window rate limit (Key di-hash SHA-256).
- `kol_altcha_used` — nonce ALTCHA yang sudah dipakai (pencegahan replay).

Detail model:

- Format rate: `post`, `quote`, `threads`, `pinned3d` (pinned post 3 hari).
  Minimal satu format wajib diisi; min/max harus bilangan bulat USD dengan
  `max >= min`. Tampilan publik: `$50-$100` (atau `$50` jika sama).
- Kategori saat ini hanya `AI` (`KOL_CATEGORIES` di `src/lib/types.ts`).
  Tambah kategori baru cukup dari konstanta itu.
- Field `nickname` berfungsi sebagai **username** untuk login; UI menampilkannya
  sebagai `Nickname / username`.
- Password disimpan sebagai hash bcrypt cost 12. `password_hash` tidak pernah
  dikirim ke klien (semua respons memakai `PublicKol`).
- Import dari `data/kols.json` lama masuk sebagai `pending` (default kolom).

File lama `data/kols.json` sudah tidak dibaca/ditulis aplikasi. File itu hanya
sumber migrasi; import dengan:

```bash
npm run kols:migrate   # buat/ubah schema
npm run kols:import    # import data/kols.json ke Postgres (idempotent per id)
```

`data/kols.json` tetap di-ignore Git (berisi password hash lama).

## Approval workflow

- Setiap profil baru masuk dengan **`status = pending`** dan **belum tampil** di
  `/kols` (roster maupun agency) serta `GET /api/kols`; endpoint detail publik
  mengembalikan 404.
- Setelah submit, layar sukses menampilkan status `Pending admin approval` dan
  notice **Not public yet**: profil belum tampil di roster/agency sampai di-approve.
- Admin membuka `/kols/admin`, filter **Pending**, lalu klik **Approve**. Status
  berubah menjadi `approved` dan profil langsung tampil di publik.
- Admin bisa klik **Unapprove** kapan saja: status kembali `pending` dan profil
  hilang dari roster/agency.
- KOL tetap bisa login, edit, dan hapus profil saat pending. Halaman profil
  menampilkan status (`Pending approval` / `Approved`).
- Edit profil oleh KOL setelah approved **tidak** otomatis membatalkan approval;
  admin bisa unapprove manual bila perlu review ulang.
- Aksi approve/unapprove tercatat di `data/LOG.md` sebagai `kol_approve` /
  `kol_unapprove` dengan actor `kols-admin`.

## Auth

- **KOL**: memilih password sendiri saat registrasi. Setelah registrasi, cookie
  session (`feyber_kol_session`, JWT, 30 hari) langsung aktif sehingga save/edit/
  delete bisa dilakukan tanpa login ulang. Setelah itu, `/kols/profil` dibuka
  dengan **nickname (username) + password + CAPTCHA**. Tidak ada reset password:
  password adalah satu-satunya kunci.
- **Admin KOL**: password hanya dari env `KOLS_ADMIN_HASH` (bcrypt), plus CAPTCHA.
  Cookie terpisah (`feyber_kols_admin`, 7 hari), tidak memberi akses ke `/adminku`.
- **Admin studio**: tetap memakai `AUTH_ADMIN_HASH` + cookie `flexing_session`.
- Cookie memakai `httpOnly`, `sameSite=lax`, dan `secure` di production.
- Verifikasi JWT dibatasi ke algoritma `HS256`.

## Rate limit & CAPTCHA

Semua endpoint sensitif KOL dilindungi berlapis:

| Aksi | Rate limit (per IP) | CAPTCHA |
|---|---|---|
| Registrasi KOL | 10 / jam | ALTCHA |
| Login KOL | 30 / 10 menit | ALTCHA |
| Login admin KOL | 10 / 15 menit | ALTCHA |

- Rate limit disimpan di Postgres (`kol_rate_limits`) dan mengembalikan HTTP
  `429` + header `Retry-After`. IP diambil dari `cf-connecting-ip`/`x-forwarded-for`
  lalu di-hash sebelum disimpan.
- CAPTCHA memakai **ALTCHA v3 self-hosted** (proof-of-work Argon2/Scrypt/PBKDF2,
  tanpa tracking dan tanpa akun pihak ketiga). Widget di-load dinamis di client;
  payload disimpan di hidden field `altcha` dan diverifikasi di server.
- Payload ALTCHA ditandatangani HMAC (`ALTCHA_HMAC_SECRET`) dan nonce-nya dicatat
  di `kol_altcha_used`, jadi payload yang sama tidak bisa dipakai dua kali.
- Jika `ALTCHA_HMAC_SECRET` belum di-set, endpoint CAPTCHA mengembalikan `503`
  dan form login/registrasi tidak bisa submit.
- Header keamanan global ditambahkan lewat `next.config.ts` (`X-Frame-Options`,
  `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, HSTS) dan
  `x-powered-by` dimatikan.

## Alur Agency

Di `/kols`, tombol **Agency · hire** menampilkan daftar compact A–Z. Agency
memilih satu atau lebih KOL, lalu untuk tiap KOL memilih format posting dan
memasukkan harga penawaran. Tombol **Send via email** membuka aplikasi email
dengan brief yang sudah terisi ke `me@feyber.asia`; **Send via WhatsApp** membuka
chat `wa.me/6285128008805` dengan brief yang sama. Pengiriman akhir tetap
dilakukan dari aplikasi email/WhatsApp milik pengirim (tidak ada pengiriman
email server-side).

## Backup & operasional

- Backup harian database: `scripts/backup-kols-db.sh` (cron 02:30 waktu server,
  retensi 14 hari) ke `/root/backups/feyber-kols/`. Restore:
  ```bash
  sudo -u postgres pg_restore --clean --no-owner -d feyber_kols <file.dump>
  ```
- File audit aktivitas KOL masuk ke `data/LOG.md` (aksi `kol_*`), bukan ke
  database KOL.
- Tidak ada auto-commit GitHub untuk data KOL (sekarang di Postgres).
- Jika KOL lupa password: admin dapat menghapus profil lewat `/kols/admin`, lalu
  KOL mendaftar ulang. Belum ada fitur reset password.
- Env wajib: `DATABASE_URL`, `KOLS_ADMIN_HASH`, `ALTCHA_HMAC_SECRET`; cara
  generate ada di [SETUP.md](SETUP.md).
- Validasi dan normalisasi input ada di `src/lib/kols.ts`; helper form
  client-side ada di `src/lib/kol-form.ts`; integrasi CAPTCHA di
  `src/lib/altcha.ts` dan `src/components/kols/kol-captcha.tsx`.

## Keterbatasan saat ini

- Belum ada 2FA/verifikasi email/reset password.
- Login studio `/adminku` masih memakai password-only (di luar stack CAPTCHA KOL).
- CAPTCHA memakai ALTCHA self-hosted; Cloudflare Turnstile bisa ditambahkan
  sebagai provider lain bila akun Cloudflare mengizinkan.
