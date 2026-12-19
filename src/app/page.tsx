import { redirect } from 'next/navigation';
import { getAuthenticatedProfile } from '@/lib/auth/session';
import { getRoleHomePath } from '@/lib/auth/domain';

export default async function HomePage() {
  const auth = await getAuthenticatedProfile();
  if (!auth) {
    redirect('/login');
  }

  redirect(getRoleHomePath(auth.profile.role));
}
