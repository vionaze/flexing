# KOL Roster

Fitur roster KOL di bawah manajemen FEYBER. KOL AI mendaftar sendiri, mengelola
profilnya dengan password pribadi, dan agency bisa menyusun brief hiring.

## Route

| Route | Fungsi |
|---|---|
| `/kols` | Halaman publik roster + mode **Agency · hire** (compact list A–Z) |
| `/kols/daftar` | Registrasi KOL: nickname, kategori, bio, social media, rate range, password |
| `/kols/profil` | Pintu masuk KOL (nickname/username + password) sekaligus editor profil (save / edit / delete) |
| `/kols/admin` | Login & dashboard admin KOL (edit / delete semua profil) |
| `/si`, `/web3` | Portfolio tetap seperti sebelumnya |

Navbar publik sekarang punya tautan **KOLs**.

## Data & model

Disimpan di `data/kols.json`:

```json
{
  "items": [
    {
      "id": "uuid",
      "nickname": "feyber",
      "category": "AI",
      "bio": "…",
      "socials": [{ "platform": "X / Twitter", "url": "https://x.com/…" }],
      "rates": {
        "post": { "min": 50, "max": 100 },
        "pinned3d": { "min": 80, "max": 120 }
      },
      "passwordHash": "$2b$12$…",
      "createdAt": "…",
      "updatedAt": "…"
    }
  ]
}
```

- Format rate: `post`, `quote`, `threads`, `pinned3d` (pinned post 3 hari).
  Minimal satu format wajib diisi; min/max harus bilangan bulat USD dengan
  `max >= min`. Tampilan publik: `$50-$100` (atau `$50` jika sama).
- Kategori saat ini hanya `AI` (`KOL_CATEGORIES` di `src/lib/types.ts`).
  Tambah kategori baru cukup dari konstanta itu.
- KOL selalu memakai 1 profil per nickname (unik, case-insensitive). Field
  `nickname` berfungsi sebagai **username** untuk login; UI menampilkannya
  sebagai `Nickname / username`.
- Password disimpan sebagai hash bcrypt cost 12. `passwordHash` tidak pernah
  dikirim ke klien (API memakai `PublicKol`).
- `data/kols.json` **di-ignore Git** karena berisi password hash + data pribadi.
  Backup file ini terpisah dari repo.

## Auth

- **KOL**: memilih password sendiri saat registrasi. Setelah registrasi, cookie
  session (`feyber_kol_session`, JWT, 30 hari) langsung aktif sehingga save/edit/
  delete bisa dilakukan tanpa login ulang. Setelah itu, `/kols/profil` dibuka
  dengan **nickname (username) + password**. Tidak ada reset password: password
  adalah satu-satunya kunci. Peringatan untuk menyimpan nickname + password
  ditampilkan setelah registrasi (dengan checkbox konfirmasi), di form, dan di
  halaman edit profil.
- **Admin KOL**: password hanya dari env `KOLS_ADMIN_HASH` (bcrypt). Cookie
  terpisah (`feyber_kols_admin`, 7 hari), tidak memberi akses ke `/adminku`.
- **Admin studio**: tetap memakai `AUTH_ADMIN_HASH` + cookie `flexing_session`.
- Cookie memakai `httpOnly`, `sameSite=lax`, dan `secure` di production.

## Penyimpanan & keamanan

- Data KOL disimpan sebagai file JSON `data/kols.json` di server, **bukan
  database**. File ini berisi password hash + data pribadi, mode 600, di-ignore
  Git, dan backup-nya terpisah.
- Password hanya disimpan sebagai hash bcrypt; API tidak pernah mengembalikan
  `passwordHash`. Password admin KOL hanya disimpan sebagai hash di env
  `KOLS_ADMIN_HASH`.
- Session KOL dan admin memakai JWT `httpOnly`, `secure`, `sameSite=lax` dengan
  cookie berbeda. Otorisasi edit/delete dicek di server: KOL hanya profilnya
  sendiri, admin semua profil.
- Input divalidasi di server: kategori allowlist, URL social http/https, rate
  integer dengan `max >= min`, nickname unik case-insensitive, dan bio terbatas.
- Untuk keamanan produksi, disarankan memasang rate limit/WAF Cloudflare pada
  endpoint login + registrasi, backup berkala `data/kols.json`, dan ganti
  password admin secara berkala. Jika butuh multi-instance atau skala besar,
  pindahkan data ke database (Postgres).

## Alur Agency

Di `/kols`, tombol **Agency · hire** menampilkan daftar compact A–Z. Agency
memilih satu atau lebih KOL, lalu untuk tiap KOL memilih format posting dan
memasukkan harga penawaran. Tombol **Send via email** membuka aplikasi email
dengan brief yang sudah terisi ke `me@feyber.asia`; **Send via WhatsApp** membuka
chat `wa.me/6285128008805` dengan brief yang sama. Pengiriman akhir tetap
dilakukan dari aplikasi email/WhatsApp milik pengirim (tidak ada pengiriman
email server-side).

## Operational notes

- File audit aktivitas KOL masuk ke `data/LOG.md` (aksi `kol_*`), bukan ke
  `data/kols.json`.
- Tidak ada auto-commit GitHub untuk `data/kols.json` (menghindari hash password
  masuk repo publik).
- Jika KOL lupa password: admin dapat menghapus profil lewat `/kols/admin`, lalu
  KOL mendaftar ulang. Belum ada fitur reset password.
- Bekali `KOLS_ADMIN_HASH` di `.env.local` server; cara generate ada di
  [SETUP.md](SETUP.md).
- Validasi dan normalisasi input ada di `src/lib/kols.ts`; helper form
  client-side ada di `src/lib/kol-form.ts`.
