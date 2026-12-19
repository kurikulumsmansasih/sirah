export type UserRole = 'admin' | 'walikelas' | 'siswa';

export type JamMulaiField = 'imsak' | 'subuh' | 'dzuhur' | 'ashar' | 'maghrib' | 'isya';

export type IbadahKategori = 'wajib' | 'sunnah';

export type KultumStatus = 'menunggu' | 'disetujui' | 'revisi';

export type PengumumanTargetRole = 'semua' | 'siswa' | 'walikelas' | 'kelas';

export interface KelasRow {
  id: string;
  nama_kelas: string;
  tingkat: 'X' | 'XI' | 'XII';
  wali_kelas_id: string | null;
  created_at: string;
}

export interface ProfileRow {
  id: string;
  nis_nip: string | null;
  nama_lengkap: string;
  email: string | null;
  role: UserRole;
  kelas_id: string | null;
  is_active: boolean;
  total_poin: number;
  created_at: string;
  updated_at: string;
}

export interface ProfileWithKelas extends ProfileRow {
  kelas?: Pick<KelasRow, 'id' | 'nama_kelas' | 'tingkat'> | null;
}

export interface AppSettingsRow {
  id: number;
  nama_sekolah: string;
  tahun_hijriah: string;
  tanggal_awal_ramadhan: string;
  kota_id: string;
  kota_nama: string;
  latitude: number;
  longitude: number;
  poin_kultum: number;
  poin_tadarus_per_halaman: number;
  updated_at: string;
}

export interface IbadahMasterRow {
  id: string;
  nama_ibadah: string;
  kategori: IbadahKategori;
  poin: number;
  jam_mulai_field: JamMulaiField | null;
  bisa_udzur: boolean;
  urutan: number;
  is_active: boolean;
  created_at: string;
}

export interface IbadahLogRow {
  id: string;
  user_id: string;
  ibadah_id: string;
  tanggal: string;
  is_completed: boolean;
  is_udzur: boolean;
  catatan: string | null;
  poin_earned: number;
  created_at: string;
  updated_at: string;
}

export interface KultumLogRow {
  id: string;
  user_id: string;
  tanggal: string;
  penceramah: string;
  judul: string;
  lokasi: string;
  ringkasan: string;
  foto_path: string | null;
  status: KultumStatus;
  catatan_walikelas: string | null;
  verified_by: string | null;
  verified_at: string | null;
  poin_earned: number;
  created_at: string;
  updated_at: string;
}

export interface TadarusLogRow {
  id: string;
  user_id: string;
  tanggal: string;
  juz_mulai: number;
  juz_selesai: number;
  nama_surah: string;
  ayat_mulai: number;
  ayat_selesai: number;
  jumlah_halaman: number;
  catatan: string | null;
  poin_earned: number;
  created_at: string;
  updated_at: string;
}

export interface PengumumanRow {
  id: string;
  judul: string;
  isi: string;
  target_role: PengumumanTargetRole;
  kelas_id: string | null;
  tayang_mulai: string;
  is_active: boolean;
  created_by: string | null;
  created_at: string;
}

export interface LeaderboardEntry {
  rank: number;
  user_id: string;
  nama_lengkap: string;
  nis_nip: string | null;
  kelas_id: string | null;
  nama_kelas: string;
  total_poin: number;
}

export interface ClassLeaderboardEntry {
  rank: number;
  kelas_id: string;
  nama_kelas: string;
  tingkat: string;
  jumlah_siswa: number;
  total_poin: number;
  rata_rata_poin: number;
}

export interface PrayerSchedule {
  tanggal: string;
  tanggalHijriah: string;
  lokasi: string;
  kotaId: string;
  imsak: string;
  subuh: string;
  terbit: string;
  dhuha: string;
  dzuhur: string;
  ashar: string;
  maghrib: string;
  isya: string;
  sumber: 'myquran' | 'aladhan' | 'fallback';
}
