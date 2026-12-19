import 'server-only';
import { createClient as createSupabaseClient } from '@supabase/supabase-js';
import { createClient as createServerSupabaseClient } from './server';

/**
 * Service Role client — KHUSUS untuk Route Handler server-only /api/admin/*.
 * WAJIB memanggil requireAdminAccess() sebelum operasi admin apa pun.
 */
export function createAdminClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceRoleKey) {
    throw new Error('SUPABASE_SERVICE_ROLE_KEY atau NEXT_PUBLIC_SUPABASE_URL belum dikonfigurasi.');
  }

  return createSupabaseClient(supabaseUrl, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}

export async function requireAdminAccess() {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { ok: false as const, status: 401, error: 'Sesi tidak valid. Silakan masuk kembali.' };
  }

  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('id, role, is_active, nama_lengkap')
    .eq('id', user.id)
    .maybeSingle();

  if (profileError || !profile || profile.is_active === false) {
    return { ok: false as const, status: 403, error: 'Akun tidak aktif atau tidak ditemukan.' };
  }

  if (profile.role !== 'admin') {
    return { ok: false as const, status: 403, error: 'Akses ditolak. Khusus administrator.' };
  }

  return { ok: true as const, user, profile };
}
