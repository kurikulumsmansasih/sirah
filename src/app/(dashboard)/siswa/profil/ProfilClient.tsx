'use client';

import { useState, type FormEvent } from 'react';
import { UserCircle, KeyRound, FileDown, Award } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import type { StudentReportPayload } from '@/lib/pdf/student-report';
import { StatusModal } from '@/components/ui/Modal';
import type { ProfileWithKelas } from '@/types/database';

interface ProfilClientProps {
  profile: ProfileWithKelas;
  reportPayload: Omit<StudentReportPayload, 'logoDataUrl'>;
}

export function ProfilClient({ profile, reportPayload }: ProfilClientProps) {
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [updatingPw, setUpdatingPw] = useState(false);
  const [generatingPdf, setGeneratingPdf] = useState(false);
  const [modalState, setModalState] = useState<{
    open: boolean;
    variant: 'success' | 'error';
    title: string;
    message: string;
  }>({ open: false, variant: 'success', title: '', message: '' });

  const handlePasswordChange = async (e: FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      setModalState({
        open: true,
        variant: 'error',
        title: 'Password Terlalu Pendek',
        message: 'Password baru minimal 6 karakter.',
      });
      return;
    }
    if (newPassword !== confirmPassword) {
      setModalState({
        open: true,
        variant: 'error',
        title: 'Konfirmasi Tidak Cocok',
        message: 'Konfirmasi password harus sama dengan password baru.',
      });
      return;
    }

    setUpdatingPw(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) throw error;

      setNewPassword('');
      setConfirmPassword('');
      setModalState({
        open: true,
        variant: 'success',
        title: 'Berhasil!',
        message: 'Password akun Anda telah diperbarui.',
      });
    } catch (err) {
      setModalState({
        open: true,
        variant: 'error',
        title: 'Gagal Mengubah Password',
        message:
          err instanceof Error ? err.message : 'Terjadi kesalahan saat mengubah password.',
      });
    } finally {
      setUpdatingPw(false);
    }
  };

  const handleDownloadPdf = async (type: 'activity' | 'certificate') => {
    setGeneratingPdf(true);
    try {
      const {
        buildStudentActivityPdf,
        buildStudentCertificatePdf,
        loadLogoAsDataUrl,
      } = await import('@/lib/pdf/student-report');
      const logoDataUrl = await loadLogoAsDataUrl();
      const fullPayload: StudentReportPayload = { ...reportPayload, logoDataUrl };
      const safeName = profile.nama_lengkap.replace(/[^a-zA-Z0-9_-]+/g, '_');

      if (type === 'activity') {
        const doc = buildStudentActivityPdf(fullPayload);
        doc.save(`Laporan_SIRAH_${safeName}.pdf`);
      } else {
        const doc = buildStudentCertificatePdf(fullPayload);
        doc.save(`Sertifikat_SIRAH_${safeName}.pdf`);
      }
    } finally {
      setGeneratingPdf(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      {/* Kartu Profil */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-100 text-[#065F46]">
            <UserCircle className="h-8 w-8" />
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="truncate text-lg font-extrabold text-slate-900">
              {profile.nama_lengkap}
            </h2>
            <p className="text-xs text-slate-600">
              NIS: <span className="font-semibold">{profile.nis_nip ?? '-'}</span> &bull;
              Kelas:{' '}
              <span className="font-semibold">
                {profile.kelas?.nama_kelas ?? '-'}
              </span>
            </p>
            <p className="mt-0.5 text-xs text-slate-400">{profile.email}</p>
          </div>
          <div className="rounded-xl bg-emerald-50 px-4 py-2 text-center">
            <p className="text-[11px] font-bold text-slate-500 uppercase">Total Poin</p>
            <p className="text-xl font-extrabold text-[#065F46]">{profile.total_poin}</p>
          </div>
        </div>
      </section>

      {/* Unduh Laporan & Sertifikat PDF */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <h3 className="text-base font-bold text-slate-900">
          Dokumen &amp; Sertifikat Ramadhan
        </h3>
        <p className="mt-1 text-xs text-slate-500">
          Unduh rekap catatan amaliyah atau piagam partisipasi Ramadhan resmi Anda
        </p>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <button
            type="button"
            disabled={generatingPdf}
            onClick={() => handleDownloadPdf('activity')}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#065F46] px-4 py-3 text-sm font-bold text-white transition hover:bg-emerald-800 disabled:opacity-60"
          >
            <FileDown className="h-4 w-4" />
            <span>Unduh Laporan Aktivitas (PDF)</span>
          </button>

          <button
            type="button"
            disabled={generatingPdf}
            onClick={() => handleDownloadPdf('certificate')}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#D97706] to-amber-500 px-4 py-3 text-sm font-bold text-white transition hover:brightness-105 disabled:opacity-60"
          >
            <Award className="h-4 w-4" />
            <span>Unduh Sertifikat Ramadhan (PDF)</span>
          </button>
        </div>
      </section>

      {/* Ganti Password */}
      <form
        onSubmit={handlePasswordChange}
        className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
      >
        <div className="mb-4 flex items-center gap-2">
          <KeyRound className="h-5 w-5 text-[#065F46]" />
          <h3 className="text-base font-bold text-slate-900">Ganti Password</h3>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label
              htmlFor="pw-new"
              className="mb-1.5 block text-[11px] font-bold tracking-wider text-slate-500 uppercase"
            >
              Password Baru
            </label>
            <input
              id="pw-new"
              type="password"
              required
              minLength={6}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Minimal 6 karakter"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-800 focus:border-[#10B981] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="pw-confirm"
              className="mb-1.5 block text-[11px] font-bold tracking-wider text-slate-500 uppercase"
            >
              Konfirmasi Password
            </label>
            <input
              id="pw-confirm"
              type="password"
              required
              minLength={6}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Ulangi password baru"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-800 focus:border-[#10B981] focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={updatingPw}
          className="mt-4 inline-flex items-center justify-center rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-slate-800 disabled:opacity-60"
        >
          {updatingPw ? 'Menyimpan...' : 'Perbarui Password'}
        </button>
      </form>

      <StatusModal
        open={modalState.open}
        variant={modalState.variant}
        title={modalState.title}
        message={modalState.message}
        onConfirm={() => setModalState((prev) => ({ ...prev, open: false }))}
      />
    </div>
  );
}
