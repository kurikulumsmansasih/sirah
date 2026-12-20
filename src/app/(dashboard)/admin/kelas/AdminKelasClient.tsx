'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { School, Plus, Trash2, UserPlus } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { SUPABASE_COLUMNS } from '@/lib/supabase/columns';
import {
  invalidateLocalMasterCache,
  MASTER_CACHE_KEYS,
  setLocalMasterCache,
} from '@/lib/cache/local-master-cache';
import { Modal, StatusModal } from '@/components/ui/Modal';
import type { KelasRow, ProfileRow } from '@/types/database';

interface AdminKelasClientProps {
  initialClasses: KelasRow[];
  initialWalikelas: ProfileRow[];
}

export function AdminKelasClient({
  initialClasses,
  initialWalikelas,
}: AdminKelasClientProps) {
  const [classes, setClasses] = useState<KelasRow[]>(initialClasses);

  useEffect(() => {
    setLocalMasterCache(MASTER_CACHE_KEYS.kelasList, classes);
  }, [classes]);
  const [walikelasList, setWalikelasList] = useState<ProfileRow[]>(initialWalikelas);

  const [namaKelas, setNamaKelas] = useState('');
  const [tingkat, setTingkat] = useState<'X' | 'XI' | 'XII'>('X');
  const [waliId, setWaliId] = useState('');
  const [savingKelas, setSavingKelas] = useState(false);

  const [waliModalOpen, setWaliModalOpen] = useState(false);
  const [waliNip, setWaliNip] = useState('');
  const [waliNama, setWaliNama] = useState('');
  const [waliEmail, setWaliEmail] = useState('');
  const [waliPassword, setWaliPassword] = useState('smansasih');
  const [savingWali, setSavingWali] = useState(false);

  const [modalState, setModalState] = useState<{
    open: boolean;
    variant: 'success' | 'error';
    title: string;
    message: string;
  }>({ open: false, variant: 'success', title: '', message: '' });

  const waliById = new Map(walikelasList.map((w) => [w.id, w]));

  const handleCreateKelas = async (e: FormEvent) => {
    e.preventDefault();
    setSavingKelas(true);
    try {
      const supabase = createClient();
      const { data, error } = await supabase
        .from('kelas')
        .insert({
          nama_kelas: namaKelas.trim(),
          tingkat,
          wali_kelas_id: waliId || null,
        })
        .select(SUPABASE_COLUMNS.kelas)
        .single();

      if (error) throw error;

      setClasses((prev) => [...prev, data as KelasRow]);
      invalidateLocalMasterCache(MASTER_CACHE_KEYS.kelasList);
      setNamaKelas('');
      setWaliId('');
      setModalState({
        open: true,
        variant: 'success',
        title: 'Kelas Ditambahkan',
        message: `Kelas ${(data as KelasRow).nama_kelas} berhasil dibuat.`,
      });
    } catch (err) {
      setModalState({
        open: true,
        variant: 'error',
        title: 'Gagal Menambah Kelas',
        message: err instanceof Error ? err.message : 'Gagal membuat kelas.',
      });
    } finally {
      setSavingKelas(false);
    }
  };

  const handleAssignWali = async (kelasId: string, newWaliId: string) => {
    const supabase = createClient();
    const { data, error } = await supabase
      .from('kelas')
      .update({ wali_kelas_id: newWaliId || null })
      .eq('id', kelasId)
      .select(SUPABASE_COLUMNS.kelas)
      .single();

    if (!error && data) {
      invalidateLocalMasterCache(MASTER_CACHE_KEYS.kelasList);
      setClasses((prev) =>
        prev.map((k) => (k.id === kelasId ? (data as KelasRow) : k))
      );
    }
  };

  const handleDeleteKelas = async (kelasId: string) => {
    const supabase = createClient();
    const { error } = await supabase.from('kelas').delete().eq('id', kelasId);
    if (!error) {
      setClasses((prev) => prev.filter((k) => k.id !== kelasId));
    }
  };

  const handleCreateWali = async (e: FormEvent) => {
    e.preventDefault();
    setSavingWali(true);
    try {
      const res = await fetch('/api/admin/siswa', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nis_nip: waliNip,
          nama_lengkap: waliNama,
          email: waliEmail,
          password: waliPassword,
          role: 'walikelas',
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        profile?: ProfileRow;
        error?: string;
      };
      if (!res.ok || !json.ok || !json.profile) {
        throw new Error(json.error ?? 'Gagal membuat akun wali kelas.');
      }

      setWalikelasList((prev) => [...prev, json.profile!]);
      setWaliNip('');
      setWaliNama('');
      setWaliEmail('');
      setWaliPassword('smansasih');
      setWaliModalOpen(false);
      setModalState({
        open: true,
        variant: 'success',
        title: 'Akun Wali Kelas Dibuat',
        message: `Wali kelas ${json.profile.nama_lengkap} siap dipetakan ke kelas.`,
      });
    } catch (err) {
      setModalState({
        open: true,
        variant: 'error',
        title: 'Gagal Membuat Akun',
        message: err instanceof Error ? err.message : 'Terjadi kesalahan.',
      });
    } finally {
      setSavingWali(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Form Tambah Kelas */}
        <form
          onSubmit={handleCreateKelas}
          className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-4"
        >
          <div className="mb-4 flex items-center gap-2">
            <School className="h-5 w-5 text-[#065F46]" />
            <h2 className="text-base font-extrabold text-slate-900">Tambah Kelas Baru</h2>
          </div>

          <div className="space-y-3.5">
            <div>
              <label
                htmlFor="kelas-nama"
                className="mb-1 block text-xs font-bold text-slate-600"
              >
                Nama Kelas
              </label>
              <input
                id="kelas-nama"
                type="text"
                required
                value={namaKelas}
                onChange={(e) => setNamaKelas(e.target.value)}
                placeholder="Contoh: X-A / XI-IPA-1"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm focus:border-[#10B981] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="kelas-tingkat"
                className="mb-1 block text-xs font-bold text-slate-600"
              >
                Tingkat
              </label>
              <select
                id="kelas-tingkat"
                value={tingkat}
                onChange={(e) => setTingkat(e.target.value as 'X' | 'XI' | 'XII')}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm focus:border-[#10B981] focus:bg-white focus:outline-none"
              >
                <option value="X">Kelas X</option>
                <option value="XI">Kelas XI</option>
                <option value="XII">Kelas XII</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="kelas-wali"
                className="mb-1 block text-xs font-bold text-slate-600"
              >
                Wali Kelas (Opsional)
              </label>
              <select
                id="kelas-wali"
                value={waliId}
                onChange={(e) => setWaliId(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm focus:border-[#10B981] focus:bg-white focus:outline-none"
              >
                <option value="">-- Belum Dipilih --</option>
                {walikelasList.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.nama_lengkap}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="submit"
              disabled={savingKelas}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#065F46] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-emerald-800 disabled:opacity-60"
            >
              <Plus className="h-4 w-4" />
              <span>{savingKelas ? 'Menyimpan...' : 'Tambah Kelas'}</span>
            </button>

            <button
              type="button"
              onClick={() => setWaliModalOpen(true)}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-bold text-[#065F46] transition hover:bg-emerald-100"
            >
              <UserPlus className="h-4 w-4" />
              <span>Buat Akun Wali Kelas Baru</span>
            </button>
          </div>
        </form>

        {/* Daftar Kelas */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-8">
          <h3 className="mb-4 text-base font-bold text-slate-900">
            Daftar Kelas &amp; Pemetaan Wali Kelas ({classes.length})
          </h3>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[500px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-bold tracking-wider text-slate-500 uppercase">
                  <th className="px-3 py-2.5">Kelas</th>
                  <th className="px-3 py-2.5">Tingkat</th>
                  <th className="px-3 py-2.5">Wali Kelas</th>
                  <th className="px-3 py-2.5 text-right">Hapus</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {classes.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-4 py-8 text-center text-xs text-slate-500">
                      Belum ada kelas terdaftar.
                    </td>
                  </tr>
                ) : (
                  classes.map((k) => {
                    const currentWali = k.wali_kelas_id
                      ? waliById.get(k.wali_kelas_id)
                      : null;
                    return (
                      <tr key={k.id} className="hover:bg-slate-50/70">
                        <td className="px-3 py-2.5 font-bold text-slate-900">
                          {k.nama_kelas}
                        </td>
                        <td className="px-3 py-2.5 text-xs font-semibold text-slate-600">
                          {k.tingkat}
                        </td>
                        <td className="px-3 py-2.5">
                          <select
                            aria-label={`Wali kelas ${k.nama_kelas}`}
                            value={k.wali_kelas_id ?? ''}
                            onChange={(e) => handleAssignWali(k.id, e.target.value)}
                            className="w-full max-w-xs rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800"
                          >
                            <option value="">-- Belum Dipetakan --</option>
                            {walikelasList.map((w) => (
                              <option key={w.id} value={w.id}>
                                {w.nama_lengkap}
                              </option>
                            ))}
                          </select>
                          {currentWali && (
                            <p className="mt-0.5 text-[11px] text-slate-400">
                              NIP: {currentWali.nis_nip ?? '-'}
                            </p>
                          )}
                        </td>
                        <td className="px-3 py-2.5 text-right">
                          <button
                            type="button"
                            onClick={() => handleDeleteKelas(k.id)}
                            aria-label={`Hapus kelas ${k.nama_kelas}`}
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {/* Modal Tambah Wali Kelas */}
      <Modal
        open={waliModalOpen}
        onClose={() => setWaliModalOpen(false)}
        title="Buat Akun Wali Kelas"
      >
        <form onSubmit={handleCreateWali} className="space-y-3">
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-600">NIP</label>
            <input
              type="text"
              required
              value={waliNip}
              onChange={(e) => setWaliNip(e.target.value)}
              placeholder="NIP / Kode Guru"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-600">
              Nama Lengkap
            </label>
            <input
              type="text"
              required
              value={waliNama}
              onChange={(e) => setWaliNama(e.target.value)}
              placeholder="Nama & gelar wali kelas"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-600">
              Email (Opsional)
            </label>
            <input
              type="email"
              value={waliEmail}
              onChange={(e) => setWaliEmail(e.target.value)}
              placeholder="Kosongkan untuk pakai <NIP>@guru.smansasihsmart.online"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-600">
              Password Awal
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={waliPassword}
              onChange={(e) => setWaliPassword(e.target.value)}
              placeholder="Minimal 6 karakter"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={savingWali}
            className="w-full rounded-xl bg-[#065F46] px-4 py-2.5 text-sm font-bold text-white hover:bg-emerald-800 disabled:opacity-60"
          >
            {savingWali ? 'Menyimpan...' : 'Simpan Akun Wali Kelas'}
          </button>
        </form>
      </Modal>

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
