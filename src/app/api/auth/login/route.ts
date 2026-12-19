import { NextResponse, type NextRequest } from 'next/server';
import { createClient as createSupabaseClient } from '@supabase/supabase-js';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { getRoleHomePath, resolveLoginEmailCandidates } from '@/lib/auth/domain';
import type { UserRole } from '@/types/database';

const loginSchema = z.object({
  identifier: z
    .string()
    .trim()
    .min(2, 'Masukkan NIS/NIP atau email yang valid.')
    .max(120, 'Input terlalu panjang.'),
  password: z
    .string()
    .min(4, 'Password minimal 4 karakter.')
    .max(128, 'Password terlalu panjang.'),
});

const RATE_LIMIT_WINDOW_MS = 60 * 1000;
const RATE_LIMIT_MAX_ATTEMPTS = 12;
const loginAttempts = new Map<string, { count: number; resetAt: number }>();

function checkLoginRateLimit(key: string): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  if (loginAttempts.size > 500) {
    for (const [k, v] of loginAttempts.entries()) {
      if (v.resetAt <= now) loginAttempts.delete(k);
    }
  }

  const entry = loginAttempts.get(key);
  if (!entry || entry.resetAt <= now) {
    loginAttempts.set(key, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return { allowed: true, retryAfterSec: 0 };
  }

  if (entry.count >= RATE_LIMIT_MAX_ATTEMPTS) {
    return {
      allowed: false,
      retryAfterSec: Math.max(1, Math.ceil((entry.resetAt - now) / 1000)),
    };
  }

  entry.count += 1;
  return { allowed: true, retryAfterSec: 0 };
}

export async function POST(request: NextRequest) {
  const forwardedFor = request.headers.get('x-forwarded-for');
  const clientIp =
    forwardedFor?.split(',')[0]?.trim() ||
    request.headers.get('x-real-ip') ||
    'unknown';
  const limit = checkLoginRateLimit(clientIp);
  if (!limit.allowed) {
    return NextResponse.json(
      {
        error: `Terlalu banyak percobaan masuk. Coba lagi dalam ${limit.retryAfterSec} detik.`,
      },
      {
        status: 429,
        headers: { 'Retry-After': String(limit.retryAfterSec) },
      }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Format data tidak valid.' }, { status: 400 });
  }

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Data login tidak valid.' },
      { status: 400 }
    );
  }

  const candidates = resolveLoginEmailCandidates(parsed.data.identifier);
  if (candidates.length === 0) {
    return NextResponse.json(
      { error: 'NIS/NIP atau email tidak dikenali.' },
      { status: 400 }
    );
  }

  const supabase = await createClient();
  let signedInUserId: string | null = null;
  let signedInAccessToken: string | null = null;
  let lastErrorMessage = 'NIS/NIP, email, atau password salah.';

  for (const email of candidates) {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password: parsed.data.password,
    });

    if (!error && data.user && data.session?.access_token) {
      signedInUserId = data.user.id;
      signedInAccessToken = data.session.access_token;
      break;
    }

    if (error?.message && !error.message.toLowerCase().includes('invalid login credentials')) {
      lastErrorMessage = error.message;
    }
  }

  if (!signedInUserId || !signedInAccessToken) {
    return NextResponse.json({ error: lastErrorMessage }, { status: 401 });
  }

  // Gunakan access_token baru secara eksplisit pada request yang sama karena
  // cookies() incoming request di Route Handler belum memuat cookie sesi baru.
  const authedClient = createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      global: {
        headers: {
          Authorization: `Bearer ${signedInAccessToken}`,
        },
      },
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    }
  );

  const { data: profile, error: profileError } = await authedClient
    .from('profiles')
    .select('id, nama_lengkap, role, is_active')
    .eq('id', signedInUserId)
    .maybeSingle();

  if (profileError) {
    await supabase.auth.signOut();
    return NextResponse.json(
      { error: `Gagal membaca profil pengguna: ${profileError.message}` },
      { status: 403 }
    );
  }

  if (!profile) {
    await supabase.auth.signOut();
    return NextResponse.json(
      { error: 'Profil pengguna belum tersedia di tabel profiles. Hubungi admin sekolah.' },
      { status: 403 }
    );
  }

  if (profile.is_active === false) {
    await supabase.auth.signOut();
    return NextResponse.json(
      { error: 'Akun Anda sedang dinonaktifkan oleh administrator.' },
      { status: 403 }
    );
  }

  const role: UserRole =
    profile.role === 'admin' || profile.role === 'walikelas' ? profile.role : 'siswa';

  return NextResponse.json({
    ok: true,
    namaLengkap: profile.nama_lengkap,
    role,
    redirectTo: getRoleHomePath(role),
  });
}
