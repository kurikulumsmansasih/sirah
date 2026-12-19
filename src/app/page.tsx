import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ArrowRight } from 'lucide-react';
import { getAuthenticatedProfile } from '@/lib/auth/session';
import { getRoleHomePath } from '@/lib/auth/domain';

interface HomePageProps {
  searchParams: Promise<{ embed?: string }>;
}

export default async function HomePage({ searchParams }: HomePageProps) {
  const params = await searchParams;
  const isEmbed = params.embed === '1';

  const auth = await getAuthenticatedProfile();
  if (auth) {
    const homePath = getRoleHomePath(auth.profile.role);
    redirect(isEmbed ? `${homePath}?embed=1` : homePath);
  }

  const loginHref = isEmbed ? '/login?embed=1' : '/login';

  return (
    <main className="relative flex min-h-dvh w-full flex-col items-center justify-end overflow-hidden bg-[#022C22]">
      {/* Gunakan <picture> agar browser hanya mengunduh gambar sesuai ukuran layar */}
      <picture className="pointer-events-none absolute inset-0 h-full w-full">
        <source media="(min-width: 768px)" srcSet="/bg-started-laptop.webp" />
        <img
          src="/bg-started-mobile.webp"
          alt="SIRAH Ramadhan Kareem — SMA Negeri 1 Sumberasih"
          fetchPriority="high"
          decoding="async"
          className="h-full w-full object-cover object-center"
        />
      </picture>

      {/* Gradasi halus di bagian bawah agar tombol tetap kontras */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-[#022C22]/85 via-[#022C22]/35 to-transparent"
      />

      {/* Tombol CTA tunggal */}
      <div className="relative z-10 flex w-full justify-center px-6 pb-[max(2rem,calc(env(safe-area-inset-bottom)+1.25rem))] sm:pb-10">
        <Link
          href={loginHref}
          className="inline-flex items-center justify-center gap-2.5 rounded-full border border-amber-300/70 bg-gradient-to-r from-[#065F46] via-[#047857] to-[#D97706] px-8 py-3.5 text-sm font-extrabold tracking-wide text-white shadow-2xl ring-2 ring-amber-400/25 transition hover:scale-[1.02] hover:brightness-110 active:scale-[0.98] sm:px-10 sm:py-4 sm:text-base"
        >
          <span>Bismillah, Mulai</span>
          <ArrowRight className="h-4 w-4 sm:h-5 sm:w-5" />
        </Link>
      </div>
    </main>
  );
}
