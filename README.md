# SIRAH — Sistem Ibadah Ramadhan dan Amaliyah Harian

> *"Mencatat Jejak Kebaikan, Membangun Kebiasaan Ramadhan."*

Aplikasi buku digital Ramadhan resmi untuk **SMA Negeri 1 Sumberasih** (`https://sirah.smansasihsmart.online`), dirancang berjalan mandiri sebagai **PWA layar penuh** sekaligus disematkan sebagai anak aplikasi (`<iframe>`) di portal utama **`https://smansasihsmart.online`**.

---

## Fitur Utama (3 Peran)

- **Admin (`/admin`)**:
  - Dashboard analitik sekolah (total siswa aktif, total kelas, total poin sekolah, partisipasi harian, grafik tren 7 hari & per angkatan, Top 10 Siswa Terbaik).
  - Kelola Kelas & Pemetaan Wali Kelas (`/admin/kelas`).
  - Kelola Siswa & Import Masal CSV/Excel (`/admin/siswa` melalui `/api/admin/import-siswa`).
  - Master Ibadah (`/admin/ibadah`) & Pengumuman Sekolah/Kelas (`/admin/pengumuman`).
  - Ranking Sekolah & Top Kelas (`/admin/ranking`).
  - Ekspor Rekap Excel Nilai PAI/Sikap & ZIP PDF (`/admin/laporan`).
  - Pengaturan Sistem (`/admin/pengaturan`: awal Ramadhan, kode kota sholat, poin kultum & tadarus).
- **Wali Kelas (`/walikelas`)**:
  - Dashboard kelas (jumlah siswa, poin kelas, status lapor hari ini, deteksi siswa 3 hari berturut-turut tidak melapor, Top 5 siswa).
  - Verifikasi Jurnal Kultum beserta preview foto bukti via Signed URL private bucket (`/walikelas/verifikasi`).
  - Pengumuman Kelas (`/walikelas/pengumuman`), Ranking Kelas (`/walikelas/ranking`), dan Download Laporan PDF satuan & ZIP masal (`/walikelas/laporan`).
- **Siswa (`/siswa` — Mobile-First & PWA)**:
  - Jadwal Sholat Kab. Probolinggo + countdown real-time + fallback pemilihan kota manual.
  - Ibadah Streak, Koleksi Badge, Grafik keaktifan, dan Pengumuman.
  - Checklist Ibadah dengan validasi jam masuk sholat WIB & opsi Udzur Syar'i (`/siswa/checklist`).
  - Jurnal Kultum dengan kompresi foto client-side ke WebP `< 300 KB` (`/siswa/kultum`).
  - Tadarus Tracker menuju khatam 30 Juz (`/siswa/tadarus`), Kalender Ramadhan 30 Hari (`/siswa/riwayat`), Ranking Kelas (`/siswa/ranking`), serta Unduh Laporan & Sertifikat Ramadhan PDF (`/siswa/profil`).

---

## Setup Pengembangan Lokal

1. Salin template environment variables:
   ```bash
   cp .env.local.example .env.local
   ```
2. Isi variabel Supabase di `.env.local` (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`).
3. Jalankan SQL pada [`supabase/schema_sirah.sql`](supabase/schema_sirah.sql) di **Supabase SQL Editor**.
4. **Konvensi Login & Pembuatan Akun Admin Awal**:
   - **Admin**: Username `admin` (email internal `admin@smansasihsmart.online`), password `Adminsmansasih#`.
   - **Wali Kelas**: Username `NIP` (email internal `<NIP>@guru.smansasihsmart.online`), password default `smansasih`.
   - **Siswa**: Username `NIS` (email internal `<NIS>@siswa.smansasihsmart.online`), password default `smansasih`.
   - Buat akun Admin pertama di **Supabase Authentication → Users → Add User** dengan email `admin@smansasihsmart.online` dan password `Adminsmansasih#` (centang *Auto Confirm User*), lalu jalankan query berikut di **SQL Editor**:
     ```sql
     UPDATE auth.users
     SET raw_app_meta_data = COALESCE(raw_app_meta_data, '{}'::jsonb) || '{"role":"admin"}'::jsonb
     WHERE email = 'admin@smansasihsmart.online';

     INSERT INTO public.profiles (id, nis_nip, nama_lengkap, email, role, is_active)
     SELECT id, 'admin', 'Admin SIRAH', email, 'admin', true
     FROM auth.users
     WHERE email = 'admin@smansasihsmart.online'
     ON CONFLICT (id) DO UPDATE
     SET role = 'admin', nama_lengkap = 'Admin SIRAH', nis_nip = 'admin', is_active = true;
     ```
5. **Pengaturan Site URL Sebelum & Sesudah Domain Siap**:
   - Saat masih menunggu repository GitHub / deploy Vercel, set **Supabase → Authentication → URL Configuration → Site URL** sementara ke `http://localhost:3000` (atau URL `https://<proyek>.vercel.app` setelah deploy pertama).
   - Setelah custom domain **`https://sirah.smansasihsmart.online`** terpasang di Vercel, perbarui **Site URL** menjadi `https://sirah.smansasihsmart.online` dan tambahkan `https://sirah.smansasihsmart.online/**` ke **Redirect URLs**.
6. Jalankan server pengembangan:
   ```bash
   npm install
   npm run dev
   ```

---

## Integrasi Iframe di `https://smansasihsmart.online`

SIRAH mengizinkan embedding lintas subdomain melalui header `Content-Security-Policy: frame-ancestors` tanpa `X-Frame-Options: DENY/SAMEORIGIN`. Gunakan snippet berikut pada aplikasi rumah utama:

```html
<iframe
  src="https://sirah.smansasihsmart.online/?embed=1"
  title="SIRAH - Buku Digital Ramadhan SMA Negeri 1 Sumberasih"
  allow="geolocation; camera"
  loading="lazy"
  referrerpolicy="strict-origin-when-cross-origin"
  class="h-dvh w-full border-0"
  style="height: 100dvh; width: 100%; border: 0;"
></iframe>
```

Jika aplikasi rumah utama menggunakan Tailwind CSS, pastikan pembungkus container tidak memicu *double scrollbar* (`overflow-hidden h-dvh`). Saat pengguna menekan tombol **"Buka Layar Penuh"**, aplikasi akan membuka `https://sirah.smansasihsmart.online` di tab penuh agar dapat dipasang sebagai PWA standalone.

---

## Perintah Verifikasi Wajib

```bash
npx tsc --noEmit
npm run lint
npm run build
```
