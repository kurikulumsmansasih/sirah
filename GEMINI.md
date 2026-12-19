# GEMINI.md — SIRAH (Sistem Ibadah Ramadhan dan Amaliyah Harian)

Panduan arsitektur, keamanan, dan standar pengembangan proyek **SIRAH** untuk **SMA Negeri 1 Sumberasih** (`https://sirah.smansasihsmart.online`), disematkan sebagai anak aplikasi (iframe) di `https://smansasihsmart.online` sekaligus berjalan mandiri sebagai PWA layar penuh.

---

## 1. Identitas Aplikasi & Desain
- **Nama Aplikasi:** SIRAH — *Sistem Ibadah Ramadhan dan Amaliyah Harian*
- **Instansi:** SMA Negeri 1 Sumberasih
- **Tagline:** *"Mencatat Jejak Kebaikan, Membangun Kebiasaan Ramadhan."*
- **Bahasa Antarmuka:** Bahasa Indonesia (ramah siswa di panel Siswa, formal untuk laporan sekolah & panel Admin/Wali Kelas).
- **Palet Warna Utama:**
  - Deep Emerald: `#065F46`
  - Vibrant Mint: `#10B981`
  - Warm Gold: `#D97706`
  - Aksen Oranye Hangat: untuk highlight waktu sholat aktif / countdown & Ibadah Streak
  - Sidebar Gelap: Slate/Navy (`#0F172A` / `#1E293B`) dengan area konten terang yang bersih (`#F8FAFC` / `#FFFFFF`)
- **Logo:** `public/logo-sirah.png` (digunakan pada halaman login, sidebar, dan header laporan PDF).

---

## 2. Tech Stack & Konvensi Next.js 16
- **Framework:** Next.js 16 (App Router), TypeScript (`strict: true`), Tailwind CSS.
- **Konvensi Proxy (`src/proxy.ts`):**
  - WAJIB menggunakan `src/proxy.ts` yang mengekspor fungsi `proxy(request: NextRequest)`.
  - DILARANG menggunakan `middleware.ts` (sudah deprecated di Next.js 16).
  - DILARANG mengekspor `runtime = 'edge'` di `src/proxy.ts` karena Proxy Next.js 16 berjalan di Node.js runtime.
- **Library Inti:**
  - `@supabase/supabase-js` & `@supabase/ssr`
  - `zod` (validasi form dan request API)
  - `lucide-react` (ikon UI)
  - `recharts` (grafik analitik admin & siswa)
  - `xlsx` (ekspor & impor Excel/CSV)
  - `jspdf`, `jspdf-autotable`, `jszip` (ekspor PDF satuan & unduh masal ZIP kompatibel serverless Vercel)

---

## 3. Arsitektur Keamanan, Autentikasi & RLS Supabase
### 3.1 Helper Supabase (`src/lib/supabase/`)
1. `client.ts`: Browser client (`createBrowserClient`).
2. `server.ts`: Server Component / Server Action / Route Handler (`createServerClient` dengan `await cookies()`, `getAll`/`setAll`).
3. `proxy.ts`: Helper `updateSession` yang dipanggil oleh `src/proxy.ts` untuk refresh token sesi dan proteksi route.
4. `admin.ts`: Service role client (`SUPABASE_SERVICE_ROLE_KEY`), **KHUSUS** untuk Route Handler server-only `/api/admin/*`. WAJIB memverifikasi `supabase.auth.getUser()` + `profiles.role === 'admin'` sebelum eksekusi operasi admin apa pun.

### 3.2 Aturan Autentikasi & Sesi
- Selalu validasi sesi di server menggunakan `await supabase.auth.getUser()` — **JANGAN** menggunakan `getSession()` di server untuk keputusan otorisasi.
- Setiap Server Action dan Route Handler wajib mengecek sesi dan `role` user secara eksplisit.
- `SUPABASE_SERVICE_ROLE_KEY` tidak boleh pernah diekspos ke client atau memakai prefix `NEXT_PUBLIC_`.
- Cookie sesi Supabase menggunakan `path: '/'`, `sameSite: 'lax'`, `secure: true` di produksi HTTPS, dan bersifat **host-only** (jangan set `domain: '.smansasihsmart.online'`) agar tidak bentrok dengan anak aplikasi lain di `smansasihsmart.online`.
- Login mendukung **NIS/NIP atau Email + Password**: input tanpa `@` dikonversi secara internal ke domain siswa (`<nis>@siswa.smansasihsmart.online` atau domain terkonfigurasi untuk staf/guru).

### 3.3 Integritas Skema Database & RLS (`supabase/schema_sirah.sql`)
- **DILARANG** mengubah kebijakan RLS (Row Level Security), trigger kalkulasi poin database, maupun fungsi RPC (`get_school_leaderboard`, `get_class_leaderboard`, dll.) yang sudah ditetapkan di `supabase/schema_sirah.sql`.
- **DILARANG** mengirim nilai poin dari client pada log ibadah/tadarus/kultum; poin dihitung oleh trigger database secara server-side.
- Bucket penyimpanan foto bukti kultum (`kultum-bukti`) bersifat **private** dengan path `<user_id>/<filename>`, diakses di sisi Wali Kelas/Siswa menggunakan **Signed URL** dari server.
- Unggahan foto bukti kultum harus dikompresi di client ke format WebP (`< 300 KB`) sebelum upload.

---

## 4. Kebijakan Header Iframe & Arsitektur Anak Aplikasi
SIRAH berjalan di `https://sirah.smansasihsmart.online` dan disematkan via `<iframe>` di `https://smansasihsmart.online`:
- **DILARANG** mengirim `X-Frame-Options: DENY` atau `X-Frame-Options: SAMEORIGIN` karena memblokir embedding lintas subdomain (`smansasihsmart.online` -> `sirah.smansasihsmart.online`).
- Atur header keamanan pada `next.config.ts` (dan/atau `src/proxy.ts`):
  - `Content-Security-Policy`: sertakan `frame-ancestors 'self' https://smansasihsmart.online https://www.smansasihsmart.online` ditambah origin dev dari env var `NEXT_PUBLIC_ALLOWED_FRAME_ANCESTORS` (misal `http://localhost:3000`).
  - `X-Content-Type-Options: nosniff`
  - `Referrer-Policy: strict-origin-when-cross-origin`

---

## 5. Perilaku Mode Embed (Iframe) & PWA Standalone
- **Deteksi Mode Embed (`useEmbedMode()`):**
  - Mendeteksi `window.self !== window.top` atau query parameter `?embed=1`.
- **Layout Full Viewport & Safe Area:**
  - Gunakan `min-h-dvh` / `h-dvh` (hindari `100vh` yang sering terpotong di browser mobile/PWA).
  - Konfigurasikan `viewportFit: 'cover'` pada metadata Next.js dan terapkan `env(safe-area-inset-top)` / `env(safe-area-inset-bottom)` pada header dan bottom navigation siswa.
  - Saat berada di mode embed maupun PWA standalone, hilangkan bingkai luar/padding berlebih/footer ganda agar menyatu (*edge-to-edge*) dan tidak memicu *double scrollbar*.
  - Sediakan integrasi `postMessage` opsional (sync judul, tinggi, atau event logout ke `NEXT_PUBLIC_PARENT_ORIGIN`) serta tombol opsional *"Buka Layar Penuh"* ke `https://sirah.smansasihsmart.online` saat berada di dalam iframe.
- **PWA Standalone (`public/manifest.json` + Service Worker):**
  - `"display": "standalone"`, `"display_override": ["standalone", "fullscreen", "minimal-ui"]`, `"start_url": "/"`, `"scope": "/"`, `"id": "/"`, `"theme_color": "#065F46"`, `"background_color": "#065F46"`, `"orientation": "portrait-primary"`.
  - Ikon `192x192` dan `512x512` (termasuk varian `maskable`).
  - Service worker (`public/sw.js`) hanya meng-cache aset statis (*app shell*); **DILARANG** meng-cache endpoint autentikasi (`/auth`, `/api/admin`, Supabase auth/rest) atau data sensitif pengguna.
- **Izin Browser di Iframe:**
  - Geolocation (update lokasi sholat) & kamera/file upload (foto bukti kultum) wajib memiliki *graceful fallback* (pemilihan kota manual & file picker galeri standar) bila diblokir oleh sandbox/permissions policy iframe.

---

## 6. Routing & Peran (3 Role)
Route group `(auth)` dan `(dashboard)` dengan redirect otomatis berdasarkan `profiles.role`:
- **`admin` (`/admin/*`):** Dashboard analitik sekolah, Kelola Kelas (`/admin/kelas`), Kelola Siswa & Import CSV/Excel (`/admin/siswa`), Master Ibadah (`/admin/ibadah`), Pengumuman (`/admin/pengumuman`), Ranking Sekolah (`/admin/ranking`), Download Laporan (`/admin/laporan`), Pengaturan Sistem (`/admin/pengaturan`).
- **`walikelas` (`/walikelas/*`):** Dashboard kelas, Daftar Siswa (`/walikelas/siswa`), Verifikasi Jurnal Kultum (`/walikelas/verifikasi`), Pengumuman Kelas (`/walikelas/pengumuman`), Ranking Kelas (`/walikelas/ranking`), Laporan Kelas & ZIP PDF (`/walikelas/laporan`).
- **`siswa` (`/siswa/*`, Mobile-First/PWA):** Dashboard siswa, Checklist Ibadah (`/siswa/checklist`), Jurnal Kultum (`/siswa/kultum`), Tadarus Tracker (`/siswa/tadarus`), Riwayat & Kalender Ramadhan (`/siswa/riwayat`), Ranking Kelas (`/siswa/ranking`), Profil & Sertifikat PDF (`/siswa/profil`).

---

## 7. Perintah Verifikasi Wajib
Setiap perubahan kode harus lolos seluruh perintah berikut sebelum dianggap selesai:
```bash
npx tsc --noEmit
npm run lint
npm run build
```
