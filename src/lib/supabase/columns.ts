/**
 * Daftar kolom spesifik per tabel untuk menghindari `select('*')`
 * dan meminimalkan kuota egress Supabase.
 */
export const SUPABASE_COLUMNS = {
  appSettings:
    'id, nama_sekolah, tahun_hijriah, tanggal_awal_ramadhan, kota_id, kota_nama, latitude, longitude, poin_kultum, poin_tadarus_per_halaman, updated_at',
  kelas: 'id, nama_kelas, tingkat, wali_kelas_id, created_at',
  kelasBasic: 'id, nama_kelas, tingkat, wali_kelas_id',
  profileSession:
    'id, nis_nip, nama_lengkap, email, role, kelas_id, is_active, total_poin, created_at, updated_at, kelas:kelas_id(id, nama_kelas, tingkat)',
  profileAdminSiswa:
    'id, nis_nip, nama_lengkap, email, role, kelas_id, is_active, total_poin, kelas:kelas_id(id, nama_kelas, tingkat)',
  profileWalikelas: 'id, nis_nip, nama_lengkap, email, role, kelas_id, is_active',
  profileSiswaKelas: 'id, nis_nip, nama_lengkap, kelas_id, is_active, total_poin',
  ibadahMaster:
    'id, nama_ibadah, kategori, poin, jam_mulai_field, bisa_udzur, urutan, is_active, created_at',
  ibadahLog:
    'id, user_id, ibadah_id, tanggal, is_completed, is_udzur, catatan, poin_earned, created_at, updated_at',
  ibadahLogChecklist:
    'id, user_id, ibadah_id, tanggal, is_completed, is_udzur, catatan, poin_earned',
  ibadahLogReport: 'user_id, ibadah_id, tanggal, is_completed, is_udzur, poin_earned',
  kultumLog:
    'id, user_id, tanggal, penceramah, judul, lokasi, ringkasan, foto_path, status, catatan_walikelas, verified_by, verified_at, poin_earned, created_at, updated_at',
  kultumLogReport: 'user_id, tanggal, judul, penceramah, poin_earned',
  tadarusLog:
    'id, user_id, tanggal, juz_mulai, juz_selesai, nama_surah, ayat_mulai, ayat_selesai, jumlah_halaman, catatan, poin_earned, created_at, updated_at',
  tadarusLogReport: 'user_id, tanggal, nama_surah, jumlah_halaman, poin_earned',
  pengumuman:
    'id, judul, isi, target_role, kelas_id, tayang_mulai, is_active, created_by, created_at',
} as const;
