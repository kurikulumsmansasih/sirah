'use client';

import { useMemo, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  Users,
  UserPlus,
  Upload,
  Download,
  Search,
  KeyRound,
  Power,
  Trash2,
} from 'lucide-react';
import type { ParsedStudentImportRow } from '@/lib/excel/import-parser';
import { Modal, StatusModal } from '@/components/ui/Modal';
import { cn } from '@/lib/utils/cn';
import type { KelasRow, ProfileWithKelas } from '@/types/database';

interface AdminSiswaClientProps {
  initialStudents: ProfileWithKelas[];
  classes: KelasRow[];
}

export function AdminSiswaClient({
  initialStudents,
  classes,
}: AdminSiswaClientProps) {
  const [students, setStudents] = useState<ProfileWithKelas[]>(initialStudents);
  const [search, setSearch] = useState('');
  const [kelasFilter, setKelasFilter] = useState('all');

  // Modal Tambah Siswa Satuan
  const [addOpen, setAddOpen] = useState(false);
  const [nis, setNis] = useState('');
  const [nama, setNama] = useState('');
  const [kelasId, setKelasId] = useState('');
  const [password, setPassword] = useState('smansasih');
  const [submitting, setSubmitting] = useState(false);

  // Modal Import Excel/CSV
  const [importOpen, setImportOpen] = useState(false);
  const [parsedRows, setParsedRows] = useState<ParsedStudentImportRow[]>([]);
  const [importing, setImporting] = useState(false);

  // Modal Reset Password
  const [resetTarget, setResetTarget] = useState<ProfileWithKelas | null>(null);
  const [resetPw, setResetPw] = useState('');

  const [statusModal, setStatusModal] = useState<{
    open: boolean;
    variant: 'success' | 'error';
    title: string;
    message: string;
  }>({ open: false, variant: 'success', title: '', message: '' });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return students.filter((s) => {
      const matchKelas = kelasFilter === 'all' || s.kelas_id === kelasFilter;
      const matchQuery =
        !q ||
        s.nama_lengkap.toLowerCase().includes(q) ||
        (s.nis_nip ?? '').toLowerCase().includes(q);
      return matchKelas && matchQuery;
    });
  }, [students, search, kelasFilter]);

  const handleCreateStudent = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch('/api/admin/siswa', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nis_nip: nis,
          nama_lengkap: nama,
          kelas_id: kelasId || null,
          password,
          role: 'siswa',
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        profile?: ProfileWithKelas;
        error?: string;
      };
      if (!res.ok || !json.ok || !json.profile) {
        throw new Error(json.error ?? 'Gagal menambahkan siswa.');
      }

      setStudents((prev) => [...prev, json.profile!]);
      setNis('');
      setNama('');
      setKelasId('');
      setPassword('smansasih');
      setAddOpen(false);
      setStatusModal({
        open: true,
        variant: 'success',
        title: 'Siswa Ditambahkan',
        message: `Akun siswa ${json.profile.nama_lengkap} berhasil dibuat.`,
      });
    } catch (err) {
      setStatusModal({
        open: true,
        variant: 'error',
        title: 'Gagal Menambah Siswa',
        message: err instanceof Error ? err.message : 'Terjadi kesalahan.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleFileImportChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const { parseStudentSpreadsheet } = await import('@/lib/excel/import-parser');
      const rows = await parseStudentSpreadsheet(file);
      setParsedRows(rows);
    } catch {
      setStatusModal({
        open: true,
        variant: 'error',
        title: 'File Tidak Valid',
        message: 'Pastikan file berformat .xlsx, .xls, atau .csv yang valid.',
      });
    }
  };

  const handleRunImport = async () => {
    if (parsedRows.length === 0) return;
    setImporting(true);
    try {
      const res = await fetch('/api/admin/import-siswa', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rows: parsedRows }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        inserted?: number;
        skipped?: number;
        errors?: string[];
        error?: string;
      };
      if (!res.ok || !json.ok) {
        throw new Error(json.error ?? 'Import siswa gagal.');
      }

      setImportOpen(false);
      setParsedRows([]);
      setStatusModal({
        open: true,
        variant: 'success',
        title: 'Import Selesai!',
        message: `Berhasil menambahkan ${json.inserted ?? 0} siswa (${json.skipped ?? 0} dilewati). Muat ulang halaman untuk melihat daftar terbaru.`,
      });
      window.location.reload();
    } catch (err) {
      setStatusModal({
        open: true,
        variant: 'error',
        title: 'Gagal Import',
        message: err instanceof Error ? err.message : 'Terjadi kesalahan.',
      });
    } finally {
      setImporting(false);
    }
  };

  const handleToggleActive = async (student: ProfileWithKelas) => {
    const res = await fetch('/api/admin/siswa', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: student.id, is_active: !student.is_active }),
    });
    const json = (await res.json()) as { ok?: boolean; profile?: ProfileWithKelas };
    if (res.ok && json.profile) {
      setStudents((prev) =>
        prev.map((s) => (s.id === student.id ? json.profile! : s))
      );
    }
  };

  const handleResetPassword = async (e: FormEvent) => {
    e.preventDefault();
    if (!resetTarget) return;
    setSubmitting(true);
    try {
      const res = await fetch('/api/admin/siswa', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: resetTarget.id, new_password: resetPw }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !json.ok) {
        throw new Error(json.error ?? 'Gagal reset password.');
      }

      setResetTarget(null);
      setResetPw('');
      setStatusModal({
        open: true,
        variant: 'success',
        title: 'Password Diperbarui',
        message: `Password untuk ${resetTarget.nama_lengkap} berhasil direset.`,
      });
    } catch (err) {
      setStatusModal({
        open: true,
        variant: 'error',
        title: 'Gagal Reset',
        message: err instanceof Error ? err.message : 'Terjadi kesalahan.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (student: ProfileWithKelas) => {
    const res = await fetch('/api/admin/siswa', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: student.id }),
    });
    if (res.ok) {
      setStudents((prev) => prev.filter((s) => s.id !== student.id));
    }
  };

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-[#065F46]">
              <Users className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-extrabold text-slate-900">
                Kelola Siswa ({students.length})
              </h2>
              <p className="text-xs text-slate-500">
                Tambah akun, import masal Excel/CSV, reset password, &amp; status aktif
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setImportOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-bold text-[#065F46] hover:bg-emerald-100"
            >
              <Upload className="h-4 w-4" />
              <span>Import Excel/CSV</span>
            </button>

            <button
              type="button"
              onClick={() => setAddOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#065F46] px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-800"
            >
              <UserPlus className="h-4 w-4" />
              <span>Tambah Siswa</span>
            </button>
          </div>
        </div>

        {/* Filter */}
        <div className="mt-4 flex flex-wrap gap-3">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama atau NIS siswa..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pr-3.5 pl-10 text-sm focus:border-[#10B981] focus:bg-white focus:outline-none"
            />
          </div>

          <select
            aria-label="Filter kelas"
            value={kelasFilter}
            onChange={(e) => setKelasFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-700"
          >
            <option value="all">Semua Kelas</option>
            {classes.map((k) => (
              <option key={k.id} value={k.id}>
                {k.nama_kelas}
              </option>
            ))}
          </select>
        </div>

        {/* Tabel */}
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[680px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-bold tracking-wider text-slate-500 uppercase">
                <th className="px-3 py-2.5">NIS</th>
                <th className="px-3 py-2.5">Nama Lengkap</th>
                <th className="px-3 py-2.5">Kelas</th>
                <th className="px-3 py-2.5">Poin</th>
                <th className="px-3 py-2.5">Status</th>
                <th className="px-3 py-2.5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-xs text-slate-500">
                    Tidak ada siswa yang sesuai.
                  </td>
                </tr>
              ) : (
                filtered.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50/70">
                    <td className="px-3 py-2.5 font-mono text-xs text-slate-600">
                      {s.nis_nip ?? '-'}
                    </td>
                    <td className="px-3 py-2.5 font-semibold text-slate-900">
                      {s.nama_lengkap}
                    </td>
                    <td className="px-3 py-2.5 text-xs text-slate-600">
                      {s.kelas?.nama_kelas ?? '-'}
                    </td>
                    <td className="px-3 py-2.5 font-bold text-[#065F46]">
                      {s.total_poin}
                    </td>
                    <td className="px-3 py-2.5">
                      <span
                        className={cn(
                          'inline-block rounded-full px-2.5 py-0.5 text-[11px] font-bold',
                          s.is_active
                            ? 'bg-emerald-100 text-[#065F46]'
                            : 'bg-rose-100 text-rose-700'
                        )}
                      >
                        {s.is_active ? 'Aktif' : 'Nonaktif'}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setResetTarget(s)}
                          title="Reset Password"
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-amber-50 hover:text-amber-700"
                        >
                          <KeyRound className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleActive(s)}
                          title={s.is_active ? 'Nonaktifkan' : 'Aktifkan'}
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
                        >
                          <Power className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(s)}
                          title="Hapus Akun"
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Tambah Siswa */}
      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Tambah Akun Siswa">
        <form onSubmit={handleCreateStudent} className="space-y-3">
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-600">NIS</label>
            <input
              type="text"
              required
              value={nis}
              onChange={(e) => setNis(e.target.value)}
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
              value={nama}
              onChange={(e) => setNama(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-600">Kelas</label>
            <select
              value={kelasId}
              onChange={(e) => setKelasId(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            >
              <option value="">-- Pilih Kelas --</option>
              {classes.map((k) => (
                <option key={k.id} value={k.id}>
                  {k.nama_kelas}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-600">
              Password Awal
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-xl bg-[#065F46] px-4 py-2.5 text-sm font-bold text-white hover:bg-emerald-800 disabled:opacity-60"
          >
            {submitting ? 'Menyimpan...' : 'Simpan Siswa'}
          </button>
        </form>
      </Modal>

      {/* Modal Import Excel/CSV */}
      <Modal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        title="Import Masal Siswa (CSV / Excel)"
        maxWidthClass="max-w-lg"
      >
        <div className="space-y-3">
          <p className="text-xs text-slate-600">
            Gunakan kolom: <code>nis</code>, <code>nama_lengkap</code>, <code>kelas</code>,{' '}
            <code>password</code>. Nama kelas harus sesuai dengan data di menu Kelola Kelas.
          </p>

          <button
            type="button"
            onClick={async () => {
              const { downloadStudentImportTemplate } = await import(
                '@/lib/excel/import-parser'
              );
              downloadStudentImportTemplate();
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Unduh Template Excel (.xlsx)</span>
          </button>

          <input
            type="file"
            accept=".xlsx,.xls,.csv"
            onChange={handleFileImportChange}
            className="block w-full rounded-xl border border-dashed border-slate-300 p-3 text-xs"
          />

          {parsedRows.length > 0 && (
            <div className="rounded-xl bg-emerald-50 p-3 text-xs text-[#065F46]">
              <strong>{parsedRows.length} baris siswa</strong> siap diimpor (contoh:{' '}
              {parsedRows[0].nis} - {parsedRows[0].nama_lengkap}).
            </div>
          )}

          <button
            type="button"
            disabled={importing || parsedRows.length === 0}
            onClick={handleRunImport}
            className="w-full rounded-xl bg-[#065F46] px-4 py-2.5 text-sm font-bold text-white hover:bg-emerald-800 disabled:opacity-50"
          >
            {importing ? 'Mengimpor...' : `Import ${parsedRows.length} Siswa`}
          </button>
        </div>
      </Modal>

      {/* Modal Reset Password */}
      <Modal
        open={Boolean(resetTarget)}
        onClose={() => setResetTarget(null)}
        title={`Reset Password: ${resetTarget?.nama_lengkap ?? ''}`}
      >
        <form onSubmit={handleResetPassword} className="space-y-3">
          <input
            type="password"
            required
            minLength={6}
            value={resetPw}
            onChange={(e) => setResetPw(e.target.value)}
            placeholder="Password baru (minimal 6 karakter)"
            className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
          />
          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-xl bg-[#065F46] px-4 py-2.5 text-sm font-bold text-white hover:bg-emerald-800 disabled:opacity-60"
          >
            {submitting ? 'Memperbarui...' : 'Simpan Password Baru'}
          </button>
        </form>
      </Modal>

      <StatusModal
        open={statusModal.open}
        variant={statusModal.variant}
        title={statusModal.title}
        message={statusModal.message}
        onConfirm={() => setStatusModal((prev) => ({ ...prev, open: false }))}
      />
    </div>
  );
}
