'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { SlidersHorizontal, Plus, Trash2, Power } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { SUPABASE_COLUMNS } from '@/lib/supabase/columns';
import {
  invalidateLocalMasterCache,
  MASTER_CACHE_KEYS,
  setLocalMasterCache,
} from '@/lib/cache/local-master-cache';
import { StatusModal } from '@/components/ui/Modal';
import { cn } from '@/lib/utils/cn';
import type { IbadahKategori, IbadahMasterRow, JamMulaiField } from '@/types/database';

interface AdminIbadahClientProps {
  initialItems: IbadahMasterRow[];
}

export function AdminIbadahClient({ initialItems }: AdminIbadahClientProps) {
  const [items, setItems] = useState<IbadahMasterRow[]>(initialItems);

  useEffect(() => {
    setLocalMasterCache(MASTER_CACHE_KEYS.ibadahMaster, items);
  }, [items]);
  const [namaIbadah, setNamaIbadah] = useState('');
  const [kategori, setKategori] = useState<IbadahKategori>('wajib');
  const [poin, setPoin] = useState(10);
  const [jamMulaiField, setJamMulaiField] = useState<JamMulaiField | ''>('');
  const [bisaUdzur, setBisaUdzur] = useState(false);
  const [urutan, setUrutan] = useState(initialItems.length + 1);
  const [saving, setSaving] = useState(false);
  const [modalState, setModalState] = useState<{
    open: boolean;
    variant: 'success' | 'error';
    title: string;
    message: string;
  }>({ open: false, variant: 'success', title: '', message: '' });

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const supabase = createClient();
      const { data, error } = await supabase
        .from('ibadah_master')
        .insert({
          nama_ibadah: namaIbadah.trim(),
          kategori,
          poin,
          jam_mulai_field: jamMulaiField || null,
          bisa_udzur: bisaUdzur,
          urutan,
          is_active: true,
        })
        .select(SUPABASE_COLUMNS.ibadahMaster)
        .single();

      if (error) throw error;

      setItems((prev) =>
        [...prev, data as IbadahMasterRow].sort((a, b) => a.urutan - b.urutan)
      );
      invalidateLocalMasterCache(MASTER_CACHE_KEYS.ibadahMaster);
      setNamaIbadah('');
      setUrutan((prev) => prev + 1);
      setModalState({
        open: true,
        variant: 'success',
        title: 'Item Ibadah Ditambahkan',
        message: 'Master ibadah berhasil diperbarui.',
      });
    } catch (err) {
      setModalState({
        open: true,
        variant: 'error',
        title: 'Gagal Menyimpan',
        message: err instanceof Error ? err.message : 'Terjadi kesalahan.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (item: IbadahMasterRow) => {
    const supabase = createClient();
    const { data, error } = await supabase
      .from('ibadah_master')
      .update({ is_active: !item.is_active })
      .eq('id', item.id)
      .select(SUPABASE_COLUMNS.ibadahMaster)
      .single();

    if (!error && data) {
      invalidateLocalMasterCache(MASTER_CACHE_KEYS.ibadahMaster);
      setItems((prev) =>
        prev.map((row) => (row.id === item.id ? (data as IbadahMasterRow) : row))
      );
    }
  };

  const handleDelete = async (id: string) => {
    const supabase = createClient();
    const { error } = await supabase.from('ibadah_master').delete().eq('id', id);
    if (!error) {
      setItems((prev) => prev.filter((row) => row.id !== id));
    }
  };

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
      <form
        onSubmit={handleCreate}
        className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-4"
      >
        <div className="mb-4 flex items-center gap-2">
          <SlidersHorizontal className="h-5 w-5 text-[#065F46]" />
          <h2 className="text-base font-extrabold text-slate-900">Tambah Master Ibadah</h2>
        </div>

        <div className="space-y-3">
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-600">
              Nama Ibadah
            </label>
            <input
              type="text"
              required
              value={namaIbadah}
              onChange={(e) => setNamaIbadah(e.target.value)}
              placeholder="Contoh: Sholat Tahajud"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-600">
                Kategori
              </label>
              <select
                value={kategori}
                onChange={(e) => setKategori(e.target.value as IbadahKategori)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
              >
                <option value="wajib">Wajib</option>
                <option value="sunnah">Sunnah</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-600">
                Bobot Poin
              </label>
              <input
                type="number"
                min={0}
                max={200}
                required
                value={poin}
                onChange={(e) => setPoin(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-600">
                Validasi Jam Sholat
              </label>
              <select
                value={jamMulaiField}
                onChange={(e) => setJamMulaiField(e.target.value as JamMulaiField | '')}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
              >
                <option value="">Kapan saja</option>
                <option value="imsak">Imsak</option>
                <option value="subuh">Subuh</option>
                <option value="dzuhur">Dzuhur</option>
                <option value="ashar">Ashar</option>
                <option value="maghrib">Maghrib</option>
                <option value="isya">Isya</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-600">Urutan</label>
              <input
                type="number"
                min={1}
                required
                value={urutan}
                onChange={(e) => setUrutan(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <label className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-semibold text-slate-700">
            <input
              type="checkbox"
              checked={bisaUdzur}
              onChange={(e) => setBisaUdzur(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-[#065F46]"
            />
            <span>Dapat ditandai Udzur Syar&apos;i</span>
          </label>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#065F46] px-4 py-2.5 text-sm font-bold text-white hover:bg-emerald-800 disabled:opacity-60"
          >
            <Plus className="h-4 w-4" />
            <span>{saving ? 'Menyimpan...' : 'Simpan Item'}</span>
          </button>
        </div>
      </form>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-8">
        <h3 className="mb-4 text-base font-bold text-slate-900">
          Daftar Master Ibadah ({items.length})
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-bold tracking-wider text-slate-500 uppercase">
                <th className="px-3 py-2.5">#</th>
                <th className="px-3 py-2.5">Nama Ibadah</th>
                <th className="px-3 py-2.5">Kategori</th>
                <th className="px-3 py-2.5">Poin</th>
                <th className="px-3 py-2.5">Jam Mulai</th>
                <th className="px-3 py-2.5">Status</th>
                <th className="px-3 py-2.5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {items.map((item) => (
                <tr key={item.id} className="hover:bg-slate-50/70">
                  <td className="px-3 py-2.5 text-xs text-slate-500">{item.urutan}</td>
                  <td className="px-3 py-2.5 font-semibold text-slate-900">
                    {item.nama_ibadah}
                    {item.bisa_udzur && (
                      <span className="ml-1.5 rounded bg-sky-100 px-1.5 py-0.5 text-[10px] font-bold text-sky-700">
                        Udzur
                      </span>
                    )}
                  </td>
                  <td className="px-3 py-2.5 text-xs uppercase text-slate-600">
                    {item.kategori}
                  </td>
                  <td className="px-3 py-2.5 font-bold text-[#065F46]">+{item.poin}</td>
                  <td className="px-3 py-2.5 text-xs text-slate-500">
                    {item.jam_mulai_field ?? '-'}
                  </td>
                  <td className="px-3 py-2.5">
                    <span
                      className={cn(
                        'rounded-full px-2 py-0.5 text-[11px] font-bold',
                        item.is_active
                          ? 'bg-emerald-100 text-[#065F46]'
                          : 'bg-slate-200 text-slate-600'
                      )}
                    >
                      {item.is_active ? 'Aktif' : 'Nonaktif'}
                    </span>
                  </td>
                  <td className="px-3 py-2.5 text-right">
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleToggleActive(item)}
                        title="Aktif/Nonaktifkan"
                        className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
                      >
                        <Power className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(item.id)}
                        title="Hapus"
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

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
