import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';

export async function createClient() {
  const cookieStore = await cookies();
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error('Konfigurasi Supabase server belum lengkap.');
  }

  const isProd = process.env.NODE_ENV === 'production';

  return createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => {
            // Host-only cookie (tanpa domain) agar aman di iframe same-site & tidak bentrok
            const { domain: _omitDomain, ...restOptions } = options ?? {};
            void _omitDomain;
            cookieStore.set(name, value, {
              ...restOptions,
              path: '/',
              sameSite: 'lax',
              secure: isProd ? true : restOptions.secure,
            });
          });
        } catch {
          // Di Server Component read-only, setAll dapat diabaikan karena proxy melakukan refresh sesi
        }
      },
    },
  });
}
