# Catatan Perubahan:Catatan Perubahan: Dicoba tes dulu - pake claude soalnya aku

Dokumen ini mencatat perubahan kode yang dibuat berdasarkan *Laporan Gabungan Sistem Reservasi Klinik (TSR-RK-01)*, commit acuan `9816fbd`. ID bug (BUG-01 sampai BUG-14) mengikuti Lampiran C laporan tersebut.

Hasil `npm test`: **95 test lulus** (sebelumnya 91, ditambah 4 test baru di `test/patches.test.js`).

---

## 1. Perbaikan bug

| Bug | File yang diubah | Perubahan |
|---|---|---|
| BUG-05 | `shared/postgres-store.js`, fungsi `persist()` (sekitar baris 44) | Query `INSERT` sebelumnya selalu memakai `ON CONFLICT (...) DO UPDATE SET ${updates}`. Tabel `processed_events` hanya punya kolom `event_key`, sehingga `updates` kosong dan SQL error (SQLSTATE 42601). Sekarang: `const onConflict = updates ? \`DO UPDATE SET ${updates}\` : 'DO NOTHING'`, lalu `onConflict` dipakai di query. |
| BUG-01 | `shared/config.js`, objek `config` | `trustProxy: Number(process.env.TRUST_PROXY \|\| 0)` diganti `Number(process.env.TRUST_PROXY ?? (prod ? 1 : 0))`. Di production, gateway membaca IP klien asli dari proxy Render/Vercel, sehingga semua pengguna tidak lagi berbagi satu penghitung rate limit. |
| BUG-01 | `.env.example` | `TRUST_PROXY=0` diubah menjadi `TRUST_PROXY=1`. |
| BUG-04 | `services/auth/app.js`, validasi registrasi (sekitar baris 173) | Satu kondisi `if` dipecah dua. Nama kurang dari 3 karakter: "Nama minimal 3 karakter". Nama lebih dari 80 karakter: "Nama maksimal 80 karakter". |
| BUG-07 | `services/auth/app.js`, endpoint `/oauth/token`, pengecekan `lockedUntil` | Respons akun terkunci diubah dari `429 account_locked` menjadi `400 invalid_grant` dengan pesan "Email atau kata sandi salah", sama seperti email yang tidak terdaftar. |
| BUG-07 | `test/auth.test.js`, test "akun terkunci setelah 5 kali gagal" | Ekspektasi disesuaikan: status 400 dan error `invalid_grant`. |
| BUG-09 | `services/clinic/app.js`, handler `POST /api/appointments` | Dua pengecekan ditambah di awal handler: Content-Type bukan `application/json` melempar `HttpError(415, ...)`, dan body kosong atau bukan objek melempar `HttpError(400, ...)`. |
| BUG-09 | `services/clinic/index.js`, setelah `app.listen(...)` | Ditambah `server.requestTimeout = 15_000` dan `server.headersTimeout = 10_000` agar koneksi dengan `Content-Length` berlebih tidak menggantung. |
| BUG-10 | `shared/http.js`, fungsi `baseApp`, sebelum route `/health` | Ditambah middleware yang memasang header `Cache-Control: no-store` pada semua respons kecuali `/health`. |
| BUG-11 | `shared/http.js`, opsi `cors` | Fallback `origin: ... : true` diubah menjadi `origin: ... : !config.prod`. Di production, origin asing tidak lagi dipantulkan bila `CORS_ORIGINS` kosong. |
| BUG-12 | `gateway/app.js`, baris `app.get('*', ...)` di bagian bawah | Fallback `index.html` hanya berlaku untuk path di luar `/api`, `/auth`, `/graphql`, dan `/notifications`. Path-path itu dijawab `404` JSON. |
| BUG-13 | `shared/http.js`, tanda tangan `baseApp` | Batas bawaan `limit = 300` diganti `limit = Number(process.env.SERVICE_RATE_LIMIT \|\| 1200)`, supaya batas service tidak tercapai lebih dulu daripada batas gateway (600). |
| BUG-14 | `services/auth/app.js`, fungsi `seedUsers` | Pemanggilan `store.atomic(...)` dibungkus `try/catch` yang mengabaikan error kode `23505` (unique violation). |
| BUG-08 (mitigasi) | `scripts/dev.js`, objek `replicas` | Jumlah replika default menjadi `process.env.DATABASE_URL ? 1 : 2`. Dengan database bersama, hanya 1 replika yang dijalankan. |

## 2. Perbaikan temuan frontend

| Temuan | File yang diubah | Perubahan |
|---|---|---|
| EC-UI-03 (logout lintas tab) | `frontend/app.js` | Ditambah `BroadcastChannel('klinik-auth')` di atas `clearSession()`. Handler tombol `#logout` mengirim `{type: 'logout', userId}`. Tab lain dengan pengguna yang sama menjalankan `clearSession()` dan `render()`. Tab milik pengguna lain tidak terpengaruh. |
| EC-UI-06 ("Failed to fetch") | `frontend/app.js`, fungsi `toast` | Ditambah fungsi `friendly()` yang mengganti pesan "failed to fetch", "networkerror", atau "load failed" menjadi "Tidak dapat terhubung ke server. Periksa koneksi internet Anda lalu coba lagi." |
| EC-UI-05, EC-CL-09 (layar 320 px) | `frontend/style.css`, paling bawah | Ditambah `body, .card, li, td, p, h1, h2, h3 { overflow-wrap: anywhere; }` agar teks panjang tidak melebarkan halaman. |

## 3. Perubahan lain (bukan bug dari laporan)

| Perubahan | File | Detail |
|---|---|---|
| Merge conflict diselesaikan | `gateway/app.js`, `package.json`, `package-lock.json`, `.env.example`, `swagger.yaml`, `README.md`, `CHANGELOG.md`, `migrations/002_seed_data.sql` | Penanda `<<<<<<<`, `=======`, `>>>>>>>` dihapus dengan mengambil sisi `HEAD`. Sebelumnya `gateway/app.js` mengandung syntax error sehingga gateway tidak bisa start. |
| Test baru | `test/patches.test.js` (file baru) | 4 test: body kosong 400, `text/plain` 415 (BUG-09), `Cache-Control: no-store` (BUG-10), dan CORS (BUG-11). |
| Catatan perubahan | `CHANGELOG.md` | Bagian "Perbaikan setelah laporan pengujian Kelompok D" ditambahkan. |

---

## 4. Status verifikasi

**Sudah diuji langsung** (lokal, dengan PostgreSQL dan seluruh service berjalan):
- BUG-05: notifikasi tersimpan di tabel `notifications` dan `processed_events`, tanpa error SQLSTATE 42601 di log.
- BUG-09: body kosong dijawab 400, `text/plain` dijawab 415.
- BUG-10: header `Cache-Control: no-store` muncul.
- BUG-12: path SPA tetap 200, path API tak dikenal ditolak.
- `npm test`: 95 dari 95 lulus.

**Belum terbukti / perlu dicek:**
- BUG-14: di mode PostgreSQL penyimpanan memakai `save()` yang async dan hanya mencatat error ke log, sehingga error 23505 mungkin tidak sampai ke `try/catch`. Belum diuji dengan 2 replika Auth.
- BUG-01 dan BUG-13: penyebabnya masih dugaan dari laporan. Perlu dikonfirmasi di deployment.
- BUG-11 di deployment: perlu `CORS_ORIGINS` diisi.
- Perubahan frontend (logout lintas tab, pesan koneksi, CSS) belum dites di browser.
- BUG-07: pengguna yang terkunci tidak lagi melihat pesan "akun dikunci" (akun terbuka sendiri setelah 15 menit). Pertimbangkan teks bantuan di halaman login.

## 5. Belum dikerjakan

| Bug | Alasan |
|---|---|
| BUG-02, BUG-03 | Keputusan kontrak (409 vs 422, 400 vs 401). Menurut RFC 6749, 400 `invalid_grant` sudah sesuai, jadi mungkin matriks tes yang perlu disesuaikan. |
| BUG-06 | Notifikasi tidak tampil di deployment. Perlu cek `/status` dan log Render setelah deploy ulang. |
| BUG-08 (perbaikan penuh) | Store PostgreSQL memuat data sekali saat start. Perbaikan sebenarnya adalah membaca database di setiap request. |
| Pembersihan | Folder `data/` dan `README_OLD.md` masih ada, padahal `CHANGELOG.md` menyebut keduanya sudah dihapus. |

## 6. Langkah sebelum deploy ulang

1. Di Render, set `TRUST_PROXY=1` dan `CORS_ORIGINS` ke domain Vercel (misalnya `https://reservasiklinik.vercel.app`).
2. Pastikan `AUTH_URL`, `CLINIC_URL`, `NOTIFICATION_URL`, dan `DATABASE_URL` terisi.
3. Cek `GET /status`: tiga service (auth, clinic, notification) harus punya instance healthy.
4. Buat reservasi lalu restart Notification Service. Notifikasi harus tetap ada.
5. Jalankan ulang kasus yang terkait: UI-01, UI-03, NT-01 sampai NT-06, AU-03, EC-SC-01, EC-SC-05, EC-GW-01, EC-AU-06b.

## 7. Menjalankan secara lokal

Proyek ini tidak membaca file `.env` otomatis, jadi variabel harus di-set di terminal yang sama dengan `npm start`. Notification Service wajib memakai PostgreSQL.

```powershell
npm install
# siapkan PostgreSQL (Docker atau installer), lalu:
$env:DATABASE_URL="postgresql://postgres:PASSWORD@localhost:5432/klinik"
$env:PGSSLMODE="disable"
# buat tabel dan data awal: jalankan migrations/001_schema.sql lalu migrations/002_seed_data.sql
npm start        # buka http://localhost:8080
npm test         # tidak butuh database
```

Akun demo: `pasien@klinik.id` dengan password `Klinik#2026`.
