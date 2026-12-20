import { cache } from 'react';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { SUPABASE_COLUMNS } from '@/lib/supabase/columns';
import { getRoleHomePath } from '@/lib/auth/domain';
import type { ProfileWithKelas, UserRole } from '@/types/database';

export const getAuthenticatedProfile = cache(async (): Promise<{
  userId: string;
  profile: ProfileWithKelas;
} | null> => {
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return null;
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select(SUPABASE_COLUMNS.profileSession)
    .eq('id', user.id)
    .maybeSingle();

  if (!profile || profile.is_active === false) {
    return null;
  }

  return {
    userId: user.id,
    profile: profile as unknown as ProfileWithKelas,
  };
});

export async function requireRole(allowedRoles: UserRole[]) {
  const auth = await getAuthenticatedProfile();
  if (!auth) {
    redirect('/login');
  }

  if (!allowedRoles.includes(auth.profile.role)) {
    redirect(getRoleHomePath(auth.profile.role));
  }

  return auth;
}
