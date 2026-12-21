# Keuangan — Catatan Uang Masuk & Keluar

Aplikasi sederhana untuk mencatat uang masuk dan keluar, seperti tabel Excel (bukan akuntansi).
Dibuat dengan Next.js dan PostgreSQL, siap deploy ke Vercel, dan bisa dibuka di HP.

## Fitur

- Tabel catatan per bulan: No, Tanggal, Keterangan, Kategori, Masuk, Keluar, dan Saldo berjalan
- Ringkasan: saldo awal, total masuk, total keluar, saldo akhir
- Filter per bulan (atau semua), pencarian, dan filter jenis
- Tambah, ubah, dan hapus catatan. "Simpan & Tambah Lagi" untuk input cepat
- Halaman **Ringkasan**: rekap per bulan dalam setahun dan total per kategori
- Export ke CSV (bisa langsung dibuka di Excel)
- Tampilan HP: daftar kartu per tanggal, tombol **+ Tambah** melayang, form muncul dari bawah layar
- Password opsional (`APP_PASSWORD`) supaya data tidak bisa dibuka orang lain

## Menjalankan di lokal (Laragon)

1. Buat database di PostgreSQL Laragon, misalnya bernama `keuangan`.
2. Isi file `.env.local`:
   ```
   DATABASE_URL=postgres://postgres:PASSWORD_KAMU@127.0.0.1:5432/keuangan
   APP_PASSWORD=
   ```
3. Jalankan:
   ```
   npm install
   npm run db:init     # membuat tabel (tabel juga dibuat otomatis saat app pertama kali dibuka)
   npm run dev
   ```
4. Buka http://localhost:3000

## Deploy ke Vercel

1. Push folder ini ke GitHub.
2. Di Vercel: **Add New → Project**, lalu pilih repo ini.
3. Buat database PostgreSQL: di Vercel buka **Storage → Create → Neon (Postgres)**, atau pakai Supabase/Neon langsung.
   Salin connection string-nya.
4. Di **Settings → Environment Variables**, isi:
   - `DATABASE_URL` = connection string Postgres (biasanya diakhiri `?sslmode=require`)
   - `APP_PASSWORD` = password untuk membuka aplikasi (**wajib** diisi supaya data aman)
5. Deploy. Tabel `transaksi` dibuat otomatis saat halaman pertama kali dibuka.

## Struktur

```
app/(app)/page.tsx            Halaman Catatan (tabel utama)
app/(app)/ringkasan/page.tsx  Halaman Ringkasan
app/api/export/route.ts       Export CSV
app/actions.ts                Simpan / hapus / login (server actions)
app/globals.css               Tema (sama dengan aplikasi Accounting)
components/                   Sidebar, Toolbar, tabel & form
lib/db.ts                     Koneksi PostgreSQL + pembuatan tabel otomatis
db/schema.sql                 Skema tabel
proxy.ts                      Proteksi password
```
