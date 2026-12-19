-- ============================================================================
-- SIRAH (Sistem Ibadah Ramadhan dan Amaliyah Harian)
-- SMA Negeri 1 Sumberasih
-- Skema Database, Trigger Kalkulasi Poin Server-Side, RLS, RPC & Storage
-- ============================================================================

-- Ekstensi yang diperlukan
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Schema private (tidak diekspos ke PostgREST Data API)
CREATE SCHEMA IF NOT EXISTS private;

-- ============================================================================
-- 1. TABEL UTAMA
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.kelas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nama_kelas text NOT NULL UNIQUE,
  tingkat text NOT NULL CHECK (tingkat IN ('X', 'XI', 'XII')),
  wali_kelas_id uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  nis_nip text UNIQUE,
  nama_lengkap text NOT NULL,
  email text,
  role text NOT NULL DEFAULT 'siswa' CHECK (role IN ('admin', 'walikelas', 'siswa')),
  kelas_id uuid REFERENCES public.kelas(id) ON DELETE SET NULL,
  is_active boolean NOT NULL DEFAULT true,
  total_poin integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Foreign key wali_kelas_id setelah public.profiles terbentuk
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM information_schema.table_constraints
    WHERE constraint_name = 'kelas_wali_kelas_id_fkey'
      AND table_name = 'kelas'
  ) THEN
    ALTER TABLE public.kelas
      ADD CONSTRAINT kelas_wali_kelas_id_fkey
      FOREIGN KEY (wali_kelas_id) REFERENCES public.profiles(id) ON DELETE SET NULL;
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS public.app_settings (
  id integer PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  nama_sekolah text NOT NULL DEFAULT 'SMA Negeri 1 Sumberasih',
  tahun_hijriah text NOT NULL DEFAULT '1448 H',
  tanggal_awal_ramadhan date NOT NULL DEFAULT '2027-02-08',
  kota_id text NOT NULL DEFAULT '1622',
  kota_nama text NOT NULL DEFAULT 'KAB. PROBOLINGGO',
  latitude double precision NOT NULL DEFAULT -7.7543,
  longitude double precision NOT NULL DEFAULT 113.2159,
  poin_kultum integer NOT NULL DEFAULT 10 CHECK (poin_kultum >= 0),
  poin_tadarus_per_halaman integer NOT NULL DEFAULT 2 CHECK (poin_tadarus_per_halaman >= 0),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.ibadah_master (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nama_ibadah text NOT NULL,
  kategori text NOT NULL DEFAULT 'wajib' CHECK (kategori IN ('wajib', 'sunnah')),
  poin integer NOT NULL DEFAULT 10 CHECK (poin >= 0),
  jam_mulai_field text CHECK (
    jam_mulai_field IS NULL
    OR jam_mulai_field IN ('imsak', 'subuh', 'dzuhur', 'ashar', 'maghrib', 'isya')
  ),
  bisa_udzur boolean NOT NULL DEFAULT false,
  urutan integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.ibadah_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  ibadah_id uuid NOT NULL REFERENCES public.ibadah_master(id) ON DELETE CASCADE,
  tanggal date NOT NULL,
  is_completed boolean NOT NULL DEFAULT true,
  is_udzur boolean NOT NULL DEFAULT false,
  catatan text,
  poin_earned integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, ibadah_id, tanggal)
);

CREATE TABLE IF NOT EXISTS public.kultum_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  tanggal date NOT NULL,
  penceramah text NOT NULL,
  judul text NOT NULL,
  lokasi text NOT NULL,
  ringkasan text NOT NULL,
  foto_path text,
  status text NOT NULL DEFAULT 'menunggu' CHECK (status IN ('menunggu', 'disetujui', 'revisi')),
  catatan_walikelas text,
  verified_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  verified_at timestamptz,
  poin_earned integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.tadarus_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  tanggal date NOT NULL,
  juz_mulai integer NOT NULL CHECK (juz_mulai BETWEEN 1 AND 30),
  juz_selesai integer NOT NULL CHECK (juz_selesai BETWEEN 1 AND 30),
  nama_surah text NOT NULL,
  ayat_mulai integer NOT NULL CHECK (ayat_mulai >= 1),
  ayat_selesai integer NOT NULL CHECK (ayat_selesai >= 1),
  jumlah_halaman integer NOT NULL CHECK (jumlah_halaman BETWEEN 1 AND 604),
  catatan text,
  poin_earned integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.pengumuman (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  judul text NOT NULL,
  isi text NOT NULL,
  target_role text NOT NULL DEFAULT 'semua' CHECK (target_role IN ('semua', 'siswa', 'walikelas', 'kelas')),
  kelas_id uuid REFERENCES public.kelas(id) ON DELETE CASCADE,
  tayang_mulai timestamptz NOT NULL DEFAULT now(),
  is_active boolean NOT NULL DEFAULT true,
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Indeks performa query harian & leaderboard
CREATE INDEX IF NOT EXISTS idx_profiles_role_kelas ON public.profiles(role, kelas_id) WHERE is_active = true;
CREATE INDEX IF NOT EXISTS idx_ibadah_logs_user_tanggal ON public.ibadah_logs(user_id, tanggal DESC);
CREATE INDEX IF NOT EXISTS idx_ibadah_logs_tanggal ON public.ibadah_logs(tanggal);
CREATE INDEX IF NOT EXISTS idx_kultum_logs_user_tanggal ON public.kultum_logs(user_id, tanggal DESC);
CREATE INDEX IF NOT EXISTS idx_kultum_logs_status ON public.kultum_logs(status);
CREATE INDEX IF NOT EXISTS idx_tadarus_logs_user_tanggal ON public.tadarus_logs(user_id, tanggal DESC);
CREATE INDEX IF NOT EXISTS idx_pengumuman_tayang ON public.pengumuman(is_active, tayang_mulai DESC);

-- ============================================================================
-- 2. FUNGSI HELPER PRIVATE (ANTI-REKURSIF RLS)
-- ============================================================================

CREATE OR REPLACE FUNCTION private.current_user_role()
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT COALESCE(
    (SELECT p.role FROM public.profiles p WHERE p.id = auth.uid()),
    auth.jwt() -> 'app_metadata' ->> 'role',
    'siswa'
  );
$$;

CREATE OR REPLACE FUNCTION private.current_user_kelas_id()
RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT p.kelas_id FROM public.profiles p WHERE p.id = auth.uid();
$$;

CREATE OR REPLACE FUNCTION private.is_walikelas_of_student(p_student_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles s
    LEFT JOIN public.kelas k ON k.id = s.kelas_id
    WHERE s.id = p_student_id
      AND (
        k.wali_kelas_id = auth.uid()
        OR s.kelas_id = (SELECT w.kelas_id FROM public.profiles w WHERE w.id = auth.uid() AND w.role = 'walikelas')
      )
  );
$$;

CREATE OR REPLACE FUNCTION private.recalculate_user_total_poin(p_user_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_ibadah integer := 0;
  v_kultum integer := 0;
  v_tadarus integer := 0;
BEGIN
  IF p_user_id IS NULL THEN
    RETURN;
  END IF;

  SELECT COALESCE(SUM(poin_earned), 0) INTO v_ibadah
  FROM public.ibadah_logs
  WHERE user_id = p_user_id;

  SELECT COALESCE(SUM(poin_earned), 0) INTO v_kultum
  FROM public.kultum_logs
  WHERE user_id = p_user_id;

  SELECT COALESCE(SUM(poin_earned), 0) INTO v_tadarus
  FROM public.tadarus_logs
  WHERE user_id = p_user_id;

  UPDATE public.profiles
  SET total_poin = v_ibadah + v_kultum + v_tadarus,
      updated_at = now()
  WHERE id = p_user_id;
END;
$$;

REVOKE ALL ON SCHEMA private FROM PUBLIC;
GRANT USAGE ON SCHEMA private TO authenticated;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA private FROM PUBLIC;
GRANT EXECUTE ON FUNCTION private.current_user_role() TO authenticated;
GRANT EXECUTE ON FUNCTION private.current_user_kelas_id() TO authenticated;
GRANT EXECUTE ON FUNCTION private.is_walikelas_of_student(uuid) TO authenticated;

-- ============================================================================
-- 3. TRIGGER SERVER-SIDE (POIN, INTEGRITAS PROFIL, SYNC AUTH)
-- ============================================================================

CREATE OR REPLACE FUNCTION public.handle_new_auth_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_role text;
  v_nama text;
  v_nis text;
BEGIN
  v_role := COALESCE(NEW.raw_app_meta_data ->> 'role', 'siswa');
  IF v_role NOT IN ('admin', 'walikelas', 'siswa') THEN
    v_role := 'siswa';
  END IF;

  v_nama := COALESCE(
    NULLIF(TRIM(NEW.raw_user_meta_data ->> 'nama_lengkap'), ''),
    split_part(COALESCE(NEW.email, 'Pengguna'), '@', 1)
  );
  v_nis := NULLIF(TRIM(NEW.raw_user_meta_data ->> 'nis_nip'), '');

  INSERT INTO public.profiles (id, nis_nip, nama_lengkap, email, role)
  VALUES (NEW.id, v_nis, v_nama, NEW.email, v_role)
  ON CONFLICT (id) DO UPDATE
  SET email = EXCLUDED.email;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_auth_user();

-- Proteksi kolom sensitif pada public.profiles (total_poin hanya diubah trigger/service_role)
CREATE OR REPLACE FUNCTION public.guard_profile_sensitive_columns()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  NEW.updated_at := now();

  IF auth.uid() IS NOT NULL AND private.current_user_role() <> 'admin' THEN
    NEW.role := OLD.role;
    NEW.total_poin := OLD.total_poin;
    NEW.nis_nip := OLD.nis_nip;
    NEW.kelas_id := OLD.kelas_id;
    NEW.is_active := OLD.is_active;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_profile_sensitive ON public.profiles;
CREATE TRIGGER trg_guard_profile_sensitive
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.guard_profile_sensitive_columns();

-- Trigger poin ibadah_logs
CREATE OR REPLACE FUNCTION public.compute_ibadah_log_poin()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_poin integer := 0;
  v_bisa_udzur boolean := false;
BEGIN
  SELECT poin, bisa_udzur INTO v_poin, v_bisa_udzur
  FROM public.ibadah_master
  WHERE id = NEW.ibadah_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Item ibadah tidak ditemukan';
  END IF;

  IF NOT v_bisa_udzur THEN
    NEW.is_udzur := false;
  END IF;

  IF NEW.is_udzur THEN
    NEW.is_completed := false;
    NEW.poin_earned := 0;
  ELSIF NEW.is_completed THEN
    NEW.poin_earned := COALESCE(v_poin, 0);
  ELSE
    NEW.poin_earned := 0;
  END IF;

  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_compute_ibadah_poin ON public.ibadah_logs;
CREATE TRIGGER trg_compute_ibadah_poin
  BEFORE INSERT OR UPDATE ON public.ibadah_logs
  FOR EACH ROW
  EXECUTE FUNCTION public.compute_ibadah_log_poin();

-- Trigger poin kultum_logs
CREATE OR REPLACE FUNCTION public.compute_kultum_log_poin()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_poin_kultum integer := 10;
  v_caller_role text;
BEGIN
  SELECT poin_kultum INTO v_poin_kultum
  FROM public.app_settings
  WHERE id = 1;

  v_caller_role := CASE WHEN auth.uid() IS NULL THEN 'admin' ELSE private.current_user_role() END;

  IF TG_OP = 'INSERT' THEN
    IF v_caller_role = 'siswa' THEN
      NEW.status := 'menunggu';
      NEW.catatan_walikelas := NULL;
      NEW.verified_by := NULL;
      NEW.verified_at := NULL;
    END IF;
  ELSIF TG_OP = 'UPDATE' THEN
    IF v_caller_role = 'siswa' THEN
      -- Siswa tidak bisa menyetujui jurnalnya sendiri
      NEW.catatan_walikelas := OLD.catatan_walikelas;
      NEW.verified_by := OLD.verified_by;
      NEW.verified_at := OLD.verified_at;
      IF OLD.status = 'revisi' THEN
        NEW.status := 'menunggu';
      ELSE
        NEW.status := OLD.status;
      END IF;
    END IF;
  END IF;

  IF NEW.status = 'revisi' THEN
    NEW.poin_earned := 0;
  ELSE
    NEW.poin_earned := COALESCE(v_poin_kultum, 10);
  END IF;

  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_compute_kultum_poin ON public.kultum_logs;
CREATE TRIGGER trg_compute_kultum_poin
  BEFORE INSERT OR UPDATE ON public.kultum_logs
  FOR EACH ROW
  EXECUTE FUNCTION public.compute_kultum_log_poin();

-- Trigger poin tadarus_logs
CREATE OR REPLACE FUNCTION public.compute_tadarus_log_poin()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_poin_per_hal integer := 2;
BEGIN
  SELECT poin_tadarus_per_halaman INTO v_poin_per_hal
  FROM public.app_settings
  WHERE id = 1;

  NEW.poin_earned := GREATEST(NEW.jumlah_halaman, 0) * COALESCE(v_poin_per_hal, 2);
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_compute_tadarus_poin ON public.tadarus_logs;
CREATE TRIGGER trg_compute_tadarus_poin
  BEFORE INSERT OR UPDATE ON public.tadarus_logs
  FOR EACH ROW
  EXECUTE FUNCTION public.compute_tadarus_log_poin();

-- Trigger sinkronisasi total_poin ke public.profiles
CREATE OR REPLACE FUNCTION public.sync_user_total_poin()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    PERFORM private.recalculate_user_total_poin(OLD.user_id);
    RETURN OLD;
  ELSE
    PERFORM private.recalculate_user_total_poin(NEW.user_id);
    IF TG_OP = 'UPDATE' AND OLD.user_id IS DISTINCT FROM NEW.user_id THEN
      PERFORM private.recalculate_user_total_poin(OLD.user_id);
    END IF;
    RETURN NEW;
  END IF;
END;
$$;

DROP TRIGGER IF EXISTS trg_sync_poin_ibadah ON public.ibadah_logs;
CREATE TRIGGER trg_sync_poin_ibadah
  AFTER INSERT OR UPDATE OR DELETE ON public.ibadah_logs
  FOR EACH ROW EXECUTE FUNCTION public.sync_user_total_poin();

DROP TRIGGER IF EXISTS trg_sync_poin_kultum ON public.kultum_logs;
CREATE TRIGGER trg_sync_poin_kultum
  AFTER INSERT OR UPDATE OR DELETE ON public.kultum_logs
  FOR EACH ROW EXECUTE FUNCTION public.sync_user_total_poin();

DROP TRIGGER IF EXISTS trg_sync_poin_tadarus ON public.tadarus_logs;
CREATE TRIGGER trg_sync_poin_tadarus
  AFTER INSERT OR UPDATE OR DELETE ON public.tadarus_logs
  FOR EACH ROW EXECUTE FUNCTION public.sync_user_total_poin();

-- ============================================================================
-- 4. ROW LEVEL SECURITY (RLS)
-- ============================================================================

ALTER TABLE public.kelas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.app_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ibadah_master ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ibadah_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kultum_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tadarus_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pengumuman ENABLE ROW LEVEL SECURITY;

-- Izin akses Data API untuk role authenticated (tetap dibatasi ketat oleh RLS di bawah)
GRANT USAGE ON SCHEMA public TO authenticated, service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE
  public.kelas,
  public.profiles,
  public.app_settings,
  public.ibadah_master,
  public.ibadah_logs,
  public.kultum_logs,
  public.tadarus_logs,
  public.pengumuman
TO authenticated;
GRANT ALL ON TABLE
  public.kelas,
  public.profiles,
  public.app_settings,
  public.ibadah_master,
  public.ibadah_logs,
  public.kultum_logs,
  public.tadarus_logs,
  public.pengumuman
TO service_role;

-- POLICIES: kelas
DROP POLICY IF EXISTS "kelas_select_authenticated" ON public.kelas;
CREATE POLICY "kelas_select_authenticated" ON public.kelas
  FOR SELECT TO authenticated
  USING (true);

DROP POLICY IF EXISTS "kelas_admin_all" ON public.kelas;
CREATE POLICY "kelas_admin_all" ON public.kelas
  FOR ALL TO authenticated
  USING (private.current_user_role() = 'admin')
  WITH CHECK (private.current_user_role() = 'admin');

-- POLICIES: app_settings
DROP POLICY IF EXISTS "settings_select_authenticated" ON public.app_settings;
CREATE POLICY "settings_select_authenticated" ON public.app_settings
  FOR SELECT TO authenticated
  USING (true);

DROP POLICY IF EXISTS "settings_admin_all" ON public.app_settings;
CREATE POLICY "settings_admin_all" ON public.app_settings
  FOR ALL TO authenticated
  USING (private.current_user_role() = 'admin')
  WITH CHECK (private.current_user_role() = 'admin');

-- POLICIES: ibadah_master
DROP POLICY IF EXISTS "ibadah_master_select_authenticated" ON public.ibadah_master;
CREATE POLICY "ibadah_master_select_authenticated" ON public.ibadah_master
  FOR SELECT TO authenticated
  USING (true);

DROP POLICY IF EXISTS "ibadah_master_admin_all" ON public.ibadah_master;
CREATE POLICY "ibadah_master_admin_all" ON public.ibadah_master
  FOR ALL TO authenticated
  USING (private.current_user_role() = 'admin')
  WITH CHECK (private.current_user_role() = 'admin');

-- POLICIES: profiles
DROP POLICY IF EXISTS "profiles_select_own_or_staff" ON public.profiles;
CREATE POLICY "profiles_select_own_or_staff" ON public.profiles
  FOR SELECT TO authenticated
  USING (
    (SELECT auth.uid()) = id
    OR private.current_user_role() = 'admin'
    OR (
      private.current_user_role() = 'walikelas'
      AND role = 'siswa'
      AND private.is_walikelas_of_student(id)
    )
  );

DROP POLICY IF EXISTS "profiles_update_own_or_admin" ON public.profiles;
CREATE POLICY "profiles_update_own_or_admin" ON public.profiles
  FOR UPDATE TO authenticated
  USING (
    (SELECT auth.uid()) = id
    OR private.current_user_role() = 'admin'
  )
  WITH CHECK (
    (SELECT auth.uid()) = id
    OR private.current_user_role() = 'admin'
  );

DROP POLICY IF EXISTS "profiles_admin_insert_delete" ON public.profiles;
CREATE POLICY "profiles_admin_insert_delete" ON public.profiles
  FOR ALL TO authenticated
  USING (private.current_user_role() = 'admin')
  WITH CHECK (private.current_user_role() = 'admin');

-- POLICIES: ibadah_logs
DROP POLICY IF EXISTS "ibadah_logs_select" ON public.ibadah_logs;
CREATE POLICY "ibadah_logs_select" ON public.ibadah_logs
  FOR SELECT TO authenticated
  USING (
    user_id = (SELECT auth.uid())
    OR private.current_user_role() = 'admin'
    OR (private.current_user_role() = 'walikelas' AND private.is_walikelas_of_student(user_id))
  );

DROP POLICY IF EXISTS "ibadah_logs_insert_own" ON public.ibadah_logs;
CREATE POLICY "ibadah_logs_insert_own" ON public.ibadah_logs
  FOR INSERT TO authenticated
  WITH CHECK (user_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS "ibadah_logs_update_own" ON public.ibadah_logs;
CREATE POLICY "ibadah_logs_update_own" ON public.ibadah_logs
  FOR UPDATE TO authenticated
  USING (user_id = (SELECT auth.uid()) OR private.current_user_role() = 'admin')
  WITH CHECK (user_id = (SELECT auth.uid()) OR private.current_user_role() = 'admin');

DROP POLICY IF EXISTS "ibadah_logs_delete_own" ON public.ibadah_logs;
CREATE POLICY "ibadah_logs_delete_own" ON public.ibadah_logs
  FOR DELETE TO authenticated
  USING (user_id = (SELECT auth.uid()) OR private.current_user_role() = 'admin');

-- POLICIES: kultum_logs
DROP POLICY IF EXISTS "kultum_logs_select" ON public.kultum_logs;
CREATE POLICY "kultum_logs_select" ON public.kultum_logs
  FOR SELECT TO authenticated
  USING (
    user_id = (SELECT auth.uid())
    OR private.current_user_role() = 'admin'
    OR (private.current_user_role() = 'walikelas' AND private.is_walikelas_of_student(user_id))
  );

DROP POLICY IF EXISTS "kultum_logs_insert_own" ON public.kultum_logs;
CREATE POLICY "kultum_logs_insert_own" ON public.kultum_logs
  FOR INSERT TO authenticated
  WITH CHECK (user_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS "kultum_logs_update_own_or_verifier" ON public.kultum_logs;
CREATE POLICY "kultum_logs_update_own_or_verifier" ON public.kultum_logs
  FOR UPDATE TO authenticated
  USING (
    user_id = (SELECT auth.uid())
    OR private.current_user_role() = 'admin'
    OR (private.current_user_role() = 'walikelas' AND private.is_walikelas_of_student(user_id))
  )
  WITH CHECK (
    user_id = (SELECT auth.uid())
    OR private.current_user_role() = 'admin'
    OR (private.current_user_role() = 'walikelas' AND private.is_walikelas_of_student(user_id))
  );

DROP POLICY IF EXISTS "kultum_logs_delete_own" ON public.kultum_logs;
CREATE POLICY "kultum_logs_delete_own" ON public.kultum_logs
  FOR DELETE TO authenticated
  USING (user_id = (SELECT auth.uid()) OR private.current_user_role() = 'admin');

-- POLICIES: tadarus_logs
DROP POLICY IF EXISTS "tadarus_logs_select" ON public.tadarus_logs;
CREATE POLICY "tadarus_logs_select" ON public.tadarus_logs
  FOR SELECT TO authenticated
  USING (
    user_id = (SELECT auth.uid())
    OR private.current_user_role() = 'admin'
    OR (private.current_user_role() = 'walikelas' AND private.is_walikelas_of_student(user_id))
  );

DROP POLICY IF EXISTS "tadarus_logs_insert_own" ON public.tadarus_logs;
CREATE POLICY "tadarus_logs_insert_own" ON public.tadarus_logs
  FOR INSERT TO authenticated
  WITH CHECK (user_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS "tadarus_logs_update_own" ON public.tadarus_logs;
CREATE POLICY "tadarus_logs_update_own" ON public.tadarus_logs
  FOR UPDATE TO authenticated
  USING (user_id = (SELECT auth.uid()) OR private.current_user_role() = 'admin')
  WITH CHECK (user_id = (SELECT auth.uid()) OR private.current_user_role() = 'admin');

DROP POLICY IF EXISTS "tadarus_logs_delete_own" ON public.tadarus_logs;
CREATE POLICY "tadarus_logs_delete_own" ON public.tadarus_logs
  FOR DELETE TO authenticated
  USING (user_id = (SELECT auth.uid()) OR private.current_user_role() = 'admin');

-- POLICIES: pengumuman
DROP POLICY IF EXISTS "pengumuman_select" ON public.pengumuman;
CREATE POLICY "pengumuman_select" ON public.pengumuman
  FOR SELECT TO authenticated
  USING (
    private.current_user_role() = 'admin'
    OR created_by = (SELECT auth.uid())
    OR (
      is_active = true
      AND tayang_mulai <= now()
      AND (
        target_role = 'semua'
        OR target_role = private.current_user_role()
        OR (target_role = 'kelas' AND kelas_id = private.current_user_kelas_id())
      )
    )
  );

DROP POLICY IF EXISTS "pengumuman_admin_or_walikelas_insert" ON public.pengumuman;
CREATE POLICY "pengumuman_admin_or_walikelas_insert" ON public.pengumuman
  FOR INSERT TO authenticated
  WITH CHECK (
    private.current_user_role() = 'admin'
    OR (
      private.current_user_role() = 'walikelas'
      AND target_role = 'kelas'
      AND EXISTS (
        SELECT 1 FROM public.kelas k
        WHERE k.id = kelas_id
          AND (k.wali_kelas_id = (SELECT auth.uid()) OR k.id = private.current_user_kelas_id())
      )
    )
  );

DROP POLICY IF EXISTS "pengumuman_admin_or_creator_update" ON public.pengumuman;
CREATE POLICY "pengumuman_admin_or_creator_update" ON public.pengumuman
  FOR UPDATE TO authenticated
  USING (private.current_user_role() = 'admin' OR created_by = (SELECT auth.uid()))
  WITH CHECK (private.current_user_role() = 'admin' OR created_by = (SELECT auth.uid()));

DROP POLICY IF EXISTS "pengumuman_admin_or_creator_delete" ON public.pengumuman;
CREATE POLICY "pengumuman_admin_or_creator_delete" ON public.pengumuman
  FOR DELETE TO authenticated
  USING (private.current_user_role() = 'admin' OR created_by = (SELECT auth.uid()));

-- ============================================================================
-- 5. FUNGSI RPC LEADERBOARD
-- ============================================================================

CREATE OR REPLACE FUNCTION public.get_school_leaderboard(p_limit integer DEFAULT 10)
RETURNS TABLE (
  rank bigint,
  user_id uuid,
  nama_lengkap text,
  nis_nip text,
  kelas_id uuid,
  nama_kelas text,
  total_poin integer
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;

  RETURN QUERY
  SELECT
    DENSE_RANK() OVER (ORDER BY p.total_poin DESC, p.nama_lengkap ASC) AS rank,
    p.id AS user_id,
    p.nama_lengkap,
    p.nis_nip,
    p.kelas_id,
    COALESCE(k.nama_kelas, '-') AS nama_kelas,
    p.total_poin
  FROM public.profiles p
  LEFT JOIN public.kelas k ON k.id = p.kelas_id
  WHERE p.role = 'siswa'
    AND p.is_active = true
  ORDER BY p.total_poin DESC, p.nama_lengkap ASC
  LIMIT GREATEST(1, LEAST(COALESCE(p_limit, 10), 200));
END;
$$;

CREATE OR REPLACE FUNCTION public.get_class_leaderboard(
  p_kelas_id uuid DEFAULT NULL,
  p_limit integer DEFAULT 50
)
RETURNS TABLE (
  rank bigint,
  user_id uuid,
  nama_lengkap text,
  nis_nip text,
  kelas_id uuid,
  nama_kelas text,
  total_poin integer
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_role text;
  v_target_kelas uuid;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;

  v_role := private.current_user_role();
  v_target_kelas := COALESCE(p_kelas_id, private.current_user_kelas_id());

  IF v_role = 'walikelas' AND v_target_kelas IS NULL THEN
    SELECT k.id INTO v_target_kelas
    FROM public.kelas k
    WHERE k.wali_kelas_id = auth.uid()
    ORDER BY k.nama_kelas ASC
    LIMIT 1;
  END IF;

  IF v_target_kelas IS NULL THEN
    RETURN;
  END IF;

  IF v_role = 'siswa' AND v_target_kelas IS DISTINCT FROM private.current_user_kelas_id() THEN
    RAISE EXCEPTION 'Forbidden: hanya dapat melihat peringkat kelas sendiri';
  END IF;

  IF v_role = 'walikelas' AND NOT EXISTS (
    SELECT 1 FROM public.kelas k
    WHERE k.id = v_target_kelas
      AND (k.wali_kelas_id = auth.uid() OR k.id = private.current_user_kelas_id())
  ) THEN
    RAISE EXCEPTION 'Forbidden: bukan kelas binaan Anda';
  END IF;

  RETURN QUERY
  SELECT
    DENSE_RANK() OVER (ORDER BY p.total_poin DESC, p.nama_lengkap ASC) AS rank,
    p.id AS user_id,
    p.nama_lengkap,
    p.nis_nip,
    p.kelas_id,
    COALESCE(k.nama_kelas, '-') AS nama_kelas,
    p.total_poin
  FROM public.profiles p
  LEFT JOIN public.kelas k ON k.id = p.kelas_id
  WHERE p.role = 'siswa'
    AND p.is_active = true
    AND p.kelas_id = v_target_kelas
  ORDER BY p.total_poin DESC, p.nama_lengkap ASC
  LIMIT GREATEST(1, LEAST(COALESCE(p_limit, 50), 200));
END;
$$;

CREATE OR REPLACE FUNCTION public.get_top_classes_leaderboard(p_limit integer DEFAULT 10)
RETURNS TABLE (
  rank bigint,
  kelas_id uuid,
  nama_kelas text,
  tingkat text,
  jumlah_siswa bigint,
  total_poin bigint,
  rata_rata_poin numeric
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;

  RETURN QUERY
  SELECT
    DENSE_RANK() OVER (ORDER BY COALESCE(SUM(p.total_poin), 0) DESC, k.nama_kelas ASC) AS rank,
    k.id AS kelas_id,
    k.nama_kelas,
    k.tingkat,
    COUNT(p.id) AS jumlah_siswa,
    COALESCE(SUM(p.total_poin), 0)::bigint AS total_poin,
    ROUND(COALESCE(AVG(p.total_poin), 0), 1) AS rata_rata_poin
  FROM public.kelas k
  LEFT JOIN public.profiles p ON p.kelas_id = k.id AND p.role = 'siswa' AND p.is_active = true
  GROUP BY k.id, k.nama_kelas, k.tingkat
  ORDER BY total_poin DESC, k.nama_kelas ASC
  LIMIT GREATEST(1, LEAST(COALESCE(p_limit, 10), 100));
END;
$$;

REVOKE ALL ON FUNCTION public.get_school_leaderboard(integer) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.get_class_leaderboard(uuid, integer) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.get_top_classes_leaderboard(integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_school_leaderboard(integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_class_leaderboard(uuid, integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_top_classes_leaderboard(integer) TO authenticated;

-- ============================================================================
-- 6. STORAGE BUCKET PRIVATE: kultum-bukti
-- ============================================================================

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'kultum-bukti',
  'kultum-bukti',
  false,
  524288,
  ARRAY['image/webp', 'image/jpeg', 'image/png']
)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "kultum_bukti_select" ON storage.objects;
CREATE POLICY "kultum_bukti_select" ON storage.objects
  FOR SELECT TO authenticated
  USING (
    bucket_id = 'kultum-bukti'
    AND (
      (storage.foldername(name))[1] = (SELECT auth.uid())::text
      OR private.current_user_role() = 'admin'
      OR (
        private.current_user_role() = 'walikelas'
        AND private.is_walikelas_of_student(((storage.foldername(name))[1])::uuid)
      )
    )
  );

DROP POLICY IF EXISTS "kultum_bukti_insert_own" ON storage.objects;
CREATE POLICY "kultum_bukti_insert_own" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'kultum-bukti'
    AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
  );

DROP POLICY IF EXISTS "kultum_bukti_update_own" ON storage.objects;
CREATE POLICY "kultum_bukti_update_own" ON storage.objects
  FOR UPDATE TO authenticated
  USING (
    bucket_id = 'kultum-bukti'
    AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
  )
  WITH CHECK (
    bucket_id = 'kultum-bukti'
    AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
  );

DROP POLICY IF EXISTS "kultum_bukti_delete_own" ON storage.objects;
CREATE POLICY "kultum_bukti_delete_own" ON storage.objects
  FOR DELETE TO authenticated
  USING (
    bucket_id = 'kultum-bukti'
    AND (
      (storage.foldername(name))[1] = (SELECT auth.uid())::text
      OR private.current_user_role() = 'admin'
    )
  );

-- ============================================================================
-- 7. DATA AWAL (SEED)
-- ============================================================================

INSERT INTO public.app_settings (
  id,
  nama_sekolah,
  tahun_hijriah,
  tanggal_awal_ramadhan,
  kota_id,
  kota_nama,
  latitude,
  longitude,
  poin_kultum,
  poin_tadarus_per_halaman
)
VALUES (
  1,
  'SMA Negeri 1 Sumberasih',
  '1448 H',
  '2027-02-08',
  '1622',
  'KAB. PROBOLINGGO',
  -7.7543,
  113.2159,
  10,
  2
)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.ibadah_master (nama_ibadah, kategori, poin, jam_mulai_field, bisa_udzur, urutan, is_active)
SELECT * FROM (
  VALUES
    ('Puasa Ramadhan', 'wajib', 20, NULL, true, 1, true),
    ('Sholat Subuh', 'wajib', 10, 'subuh', true, 2, true),
    ('Sholat Dzuhur', 'wajib', 10, 'dzuhur', true, 3, true),
    ('Sholat Ashar', 'wajib', 10, 'ashar', true, 4, true),
    ('Sholat Maghrib', 'wajib', 10, 'maghrib', true, 5, true),
    ('Sholat Isya', 'wajib', 10, 'isya', true, 6, true),
    ('Sholat Tarawih', 'sunnah', 10, 'isya', true, 7, true),
    ('Sholat Dhuha', 'sunnah', 5, 'subuh', true, 8, true),
    ('Tadarus Al-Quran', 'sunnah', 5, NULL, true, 9, true),
    ('Infaq / Sedekah Harian', 'sunnah', 5, NULL, false, 10, true)
) AS seed(nama_ibadah, kategori, poin, jam_mulai_field, bisa_udzur, urutan, is_active)
WHERE NOT EXISTS (SELECT 1 FROM public.ibadah_master);
