import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import type { UserRole } from '@/types/database';

function getDashboardHome(role: UserRole): string {
  switch (role) {
    case 'admin':
      return '/admin';
    case 'walikelas':
      return '/walikelas';
    default:
      return '/siswa';
  }
}

function buildRedirectUrl(request: NextRequest, pathname: string): URL {
  const url = request.nextUrl.clone();
  url.pathname = pathname;
  // Pertahankan ?embed=1 agar mode iframe tetap konsisten saat redirect
  const embedParam = request.nextUrl.searchParams.get('embed');
  url.search = embedParam === '1' ? '?embed=1' : '';
  return url;
}

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    return supabaseResponse;
  }

  const isProd = process.env.NODE_ENV === 'production';

  const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => {
          request.cookies.set(name, value);
        });
        supabaseResponse = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => {
          const { domain: _omitDomain, ...restOptions } = options ?? {};
          void _omitDomain;
          supabaseResponse.cookies.set(name, value, {
            ...restOptions,
            path: '/',
            sameSite: 'lax',
            secure: isProd ? true : restOptions.secure,
          });
        });
      },
    },
  });

  // WAJIB menggunakan getUser() di server — jangan getSession()
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { pathname } = request.nextUrl;
  const isProtectedPath =
    pathname.startsWith('/admin') ||
    pathname.startsWith('/walikelas') ||
    pathname.startsWith('/siswa');

  if (!user) {
    if (isProtectedPath) {
      return NextResponse.redirect(buildRedirectUrl(request, '/login'));
    }
    return supabaseResponse;
  }

  if (isProtectedPath || pathname === '/' || pathname === '/login') {
    const { data: profile } = await supabase
      .from('profiles')
      .select('role, is_active')
      .eq('id', user.id)
      .maybeSingle();

    if (profile && profile.is_active === false) {
      await supabase.auth.signOut();
      return NextResponse.redirect(buildRedirectUrl(request, '/login'));
    }

    const rawRole =
      profile?.role ??
      (user.app_metadata?.role as string | undefined) ??
      'siswa';
    const role: UserRole =
      rawRole === 'admin' || rawRole === 'walikelas' ? rawRole : 'siswa';
    const homePath = getDashboardHome(role);

    if (pathname === '/' || pathname === '/login') {
      return NextResponse.redirect(buildRedirectUrl(request, homePath));
    }

    if (
      (pathname.startsWith('/admin') && role !== 'admin') ||
      (pathname.startsWith('/walikelas') && role !== 'walikelas') ||
      (pathname.startsWith('/siswa') && role !== 'siswa')
    ) {
      return NextResponse.redirect(buildRedirectUrl(request, homePath));
    }
  }

  return supabaseResponse;
}
