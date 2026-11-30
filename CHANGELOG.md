# Changelog

## Perbaikan setelah laporan pengujian Kelompok D
- BUG-05: penyimpanan `processed_events` memakai `DO NOTHING` bila tidak ada kolom yang diperbarui, sehingga notifikasi tersimpan setelah restart.
- BUG-01: `TRUST_PROXY` default 1 di production agar rate limit membedakan pengguna di belakang proxy.
- BUG-07: akun terkunci dijawab sama seperti email tidak terdaftar (400 `invalid_grant`).
- BUG-04, 09, 10, 11, 12, 13, 14: pesan validasi nama, validasi Content-Type dan body, `Cache-Control: no-store`, CORS tertutup di production, fallback index.html hanya untuk path non-API, batas rate limit service 1200, seeding idempoten.
- Frontend: logout berlaku lintas tab, pesan koneksi ramah, teks panjang tidak melebarkan layout.
- Dengan database bersama, `npm start` memakai 1 replika (BUG-08 belum diselesaikan di tingkat penyimpanan).

## 1.0.0 (code freeze)

### Ditambahkan
- Registry service discovery (registrasi, heartbeat, TTL), load balancing round-robin di gateway.
- Penyimpanan PostgreSQL ternormalisasi dengan migrasi `migrations/001_schema.sql` dan seed `002_seed_data.sql`.
- Validasi JWT di gateway untuk rute `/api`, `/graphql`, dan `/notifications`; rate limit, request id, log akses JSON, `/status`.
- Antrean pesan dengan dead letter queue, tanda tangan HMAC bertimestamp untuk event internal.
- Dokumentasi: README, `docs/API.md`, `docs/openapi.yaml` (juga di `/openapi.yaml` dan `/api-docs`), `docs/schema.graphql`, `docs/PANDUAN-PENGUJI.md`, `docs/DEPLOY.md`.
- Akun khusus penguji (`penguji@klinik.id`) dan perintah reset data `npm run db:reset`.
- Skrip smoke test `npm run smoke`.

### Diperbaiki
- Rate limit layanan kini membaca IP asli lewat `X-Forwarded-For`.
- Percobaan login gagal dan rotasi refresh token kini atomik.
- Port RabbitMQ management di Compose hanya dibuka ke localhost.
- `.env.example` tidak lagi memuat password bawaan; folder `data/` dan `README_OLD.md` dihapus.

### Dasar (sebelum code freeze)
- Autentikasi OAuth 2.0 dan JWT, kontrol akses berbasis scope dan peran.
- REST dan GraphQL untuk dokter, jadwal, dan reservasi.
- Enkripsi AES-256-GCM untuk keluhan dan catatan medis.
- Notifikasi konfirmasi, pengingat H-1, dan pembatalan.
