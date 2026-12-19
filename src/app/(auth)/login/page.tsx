'use client';

import { useState, type FormEvent } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { User, Lock, Eye, EyeOff, ArrowRight } from 'lucide-react';
import { StatusModal } from '@/components/ui/Modal';
import { useEmbedMode } from '@/hooks/use-embed-mode';

export default function LoginPage() {
  const router = useRouter();
  const { isEmbedded } = useEmbedMode();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successRedirect, setSuccessRedirect] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier, password }),
      });

      const data = (await res.json()) as {
        ok?: boolean;
        redirectTo?: string;
        error?: string;
      };

      if (!res.ok || !data.ok || !data.redirectTo) {
        setErrorMsg(data.error ?? 'Gagal masuk. Periksa kembali akun Anda.');
        return;
      }

      setSuccessRedirect(isEmbedded ? `${data.redirectTo}?embed=1` : data.redirectTo);
    } catch {
      setErrorMsg('Koneksi bermasalah. Silakan coba lagi.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSuccessConfirm = () => {
    if (!successRedirect) return;
    router.replace(successRedirect);
    router.refresh();
  };

  return (
    <div className="relative flex min-h-dvh w-full flex-col items-center justify-center overflow-hidden bg-gradient-to-br from-[#022C22] via-[#064E3B] to-[#0F172A] px-4 py-8">
      {/* Background gambar terkompresi WebP */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <Image
          src="/bg-login.webp"
          alt=""
          fill
          priority
          sizes="100vw"
          className="object-cover object-center opacity-85"
        />
        <div className="absolute inset-0 bg-gradient-to-br from-[#022C22]/55 via-[#064E3B]/35 to-[#0F172A]/65" />
      </div>

      {/* Ornamen latar Ramadhan */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden opacity-20"
      >
        <div className="absolute -top-24 -left-24 h-80 w-80 rounded-full bg-[#10B981] blur-3xl" />
        <div className="absolute right-0 bottom-0 h-96 w-96 rounded-full bg-[#D97706] blur-3xl" />
      </div>

      <div className="relative z-10 w-full max-w-md rounded-3xl border border-emerald-400/20 bg-slate-900/75 p-6 shadow-2xl backdrop-blur-xl sm:p-8">
        {/* Logo & Identitas */}
        <div className="text-center">
          <div className="mx-auto mb-3 flex h-20 w-20 items-center justify-center overflow-hidden rounded-2xl bg-white p-2 shadow-lg ring-2 ring-emerald-400/30">
            <Image
              src="/logo-sirah.png"
              alt="Logo SIRAH SMA Negeri 1 Sumberasih"
              width={72}
              height={72}
              priority
              className="h-full w-full object-contain"
            />
          </div>
          <p className="mt-0.5 text-[11px] font-semibold tracking-wide text-emerald-300">
            Sistem Ibadah Ramadhan &amp; Amaliyah Harian
          </p>
          <p className="mt-1 text-sm font-bold tracking-wide text-white">
            SMA NEGERI 1 SUMBERASIH
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {/* Input Username */}
          <div>
            <label
              htmlFor="identifier"
              className="mb-1.5 block text-xs font-bold tracking-wide text-emerald-300"
            >
              Username
            </label>
            <div className="relative flex items-center">
              <User className="pointer-events-none absolute left-3.5 h-4 w-4 text-slate-400" />
              <input
                id="identifier"
                name="identifier"
                type="text"
                autoComplete="username"
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="Masukkan Username"
                className="w-full rounded-xl border border-slate-700 bg-slate-800/90 py-2.5 pr-3.5 pl-10 text-sm text-white placeholder-slate-400 transition focus:border-[#10B981] focus:ring-2 focus:ring-[#10B981]/30 focus:outline-none"
              />
            </div>
          </div>

          {/* Input Password */}
          <div>
            <label
              htmlFor="password"
              className="mb-1.5 block text-xs font-bold tracking-wide text-emerald-300"
            >
              Password
            </label>
            <div className="relative flex items-center">
              <Lock className="pointer-events-none absolute left-3.5 h-4 w-4 text-slate-400" />
              <input
                id="password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Masukkan Password"
                className="w-full rounded-xl border border-slate-700 bg-slate-800/90 py-2.5 pr-11 pl-10 text-sm text-white placeholder-slate-400 transition focus:border-[#10B981] focus:ring-2 focus:ring-[#10B981]/30 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Sembunyikan password' : 'Lihat password'}
                className="absolute right-3 rounded-md p-1 text-slate-400 hover:text-slate-200"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="rounded-xl border border-rose-500/40 bg-rose-500/15 px-3.5 py-2.5 text-xs font-medium text-rose-200"
            >
              {errorMsg}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#10B981] to-[#059669] px-5 py-3 text-sm font-bold text-white shadow-lg shadow-emerald-950/50 transition hover:brightness-110 disabled:opacity-60"
          >
            <span>{submitting ? 'Memeriksa Akun...' : 'Mulai Catat Ibadah'}</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>

        <p className="mt-6 text-center text-[11px] text-slate-400">
          &copy; {new Date().getFullYear()} Mufazpedia. Seluruh hak cipta dilindungi.
        </p>
      </div>

      <StatusModal
        open={Boolean(successRedirect)}
        variant="success"
        title="Alhamdulillah!"
        message="Semoga ibadahnya lancar."
        confirmLabel="Lanjutkan"
        onConfirm={handleSuccessConfirm}
      />
    </div>
  );
}
