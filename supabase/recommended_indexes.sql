-- Rekomendasi Index SQL Tambahan untuk SIRAH
-- Aman dijalankan secara manual di SQL Editor Supabase (menggunakan IF NOT EXISTS, tanpa menghapus data/index lama).
-- Disesuaikan dengan pola query .eq(), .in(), .gte(), dan .order() pada aplikasi.

-- 1. Optimasi daftar siswa per role & urutan nama (Admin Siswa, Admin Laporan, Wali Kelas)
CREATE INDEX IF NOT EXISTS idx_profiles_role_nama
  ON public.profiles(role, nama_lengkap);

-- 2. Optimasi pemetaan kelas berdasarkan wali kelas
CREATE INDEX IF NOT EXISTS idx_kelas_wali_kelas_id
  ON public.kelas(wali_kelas_id);

-- 3. Optimasi query ibadah_logs untuk periode laporan & dashboard harian
CREATE INDEX IF NOT EXISTS idx_ibadah_logs_tanggal_user
  ON public.ibadah_logs(tanggal DESC, user_id);

-- 4. Optimasi query kultum_logs untuk halaman verifikasi wali kelas (filter user_id + status + urut tanggal)
CREATE INDEX IF NOT EXISTS idx_kultum_logs_status_user_tanggal
  ON public.kultum_logs(status, user_id, tanggal DESC);

-- 5. Optimasi query kultum_logs untuk laporan periode sekolah
CREATE INDEX IF NOT EXISTS idx_kultum_logs_tanggal_user
  ON public.kultum_logs(tanggal DESC, user_id);

-- 6. Optimasi query tadarus_logs untuk laporan periode sekolah
CREATE INDEX IF NOT EXISTS idx_tadarus_logs_tanggal_user
  ON public.tadarus_logs(tanggal DESC, user_id);

-- 7. Optimasi query pengumuman per kelas & urutan created_at
CREATE INDEX IF NOT EXISTS idx_pengumuman_kelas_created
  ON public.pengumuman(kelas_id, created_at DESC);

-- 8. Optimasi query ibadah_master aktif berurutan
CREATE INDEX IF NOT EXISTS idx_ibadah_master_active_urutan
  ON public.ibadah_master(is_active, urutan);
