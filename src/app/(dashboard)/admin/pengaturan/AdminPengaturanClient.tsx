'use client';

import { useState, type FormEvent } from 'react';
import { Settings, Save } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import {
  invalidateLocalMasterCache,
  MASTER_CACHE_KEYS,
} from '@/lib/cache/local-master-cache';
import { StatusModal } from '@/components/ui/Modal';
import type { AppSettingsRow } from '@/types/database';

interface AdminPengaturanClientProps {
  initialSettings: AppSettingsRow;
}

export function AdminPengaturanClient({ initialSettings }: AdminPengaturanClientProps) {
  const [form, setForm] = useState<AppSettingsRow>(initialSettings);
  const [saving, setSaving] = useState(false);
  const [modalState, setModalState] = useState<{
    open: boolean;
    variant: 'success' | 'error';
    title: string;
    message: string;
  }>({ open: false, variant: 'success', title: '', message: '' });

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const supabase = createClient();
      const { error } = await supabase
        .from('app_settings')
        .update({
          nama_sekolah: form.nama_sekolah.trim(),
          tahun_hijriah: form.tahun_hijriah.trim(),
          tanggal_awal_ramadhan: form.tanggal_awal_ramadhan,
          kota_id: form.kota_id.trim(),
          kota_nama: form.kota_nama.trim(),
          latitude: Number(form.latitude),
          longitude: Number(form.longitude),
          poin_kultum: Number(form.poin_kultum),
          poin_tadarus_per_halaman: Number(form.poin_tadarus_per_halaman),
          updated_at: new Date().toISOString(),
        })
        .eq('id', 1);

      if (error) throw error;

      invalidateLocalMasterCache(MASTER_CACHE_KEYS.appSettings);

      setModalState({
        open: true,
        variant: 'success',
        title: 'Pengaturan Disimpan!',
        message: 'Konfigurasi sistem SIRAH berhasil diperbarui.',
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

  return (
    <div className="mx-auto max-w-3xl">
      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6"
      >
        <div className="mb-5 flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-[#065F46]">
            <Settings className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-extrabold text-slate-900">Pengaturan Sistem</h2>
            <p className="text-xs text-slate-500">
              Identitas sekolah, awal Ramadhan (hasil sidang isbat), lokasi sholat, &amp; bobot poin
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-bold text-slate-600">
              Nama Sekolah
            </label>
            <input
              type="text"
              required
              value={form.nama_sekolah}
              onChange={(e) => setForm({ ...form, nama_sekolah: e.target.value })}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-600">
              Tahun Hijriah
            </label>
            <input
              type="text"
              required
              value={form.tahun_hijriah}
              onChange={(e) => setForm({ ...form, tahun_hijriah: e.target.value })}
              placeholder="Contoh: 1448 H"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-600">
              Tanggal 1 Ramadhan
            </label>
            <input
              type="date"
              required
              value={form.tanggal_awal_ramadhan}
              onChange={(e) =>
                setForm({ ...form, tanggal_awal_ramadhan: e.target.value })
              }
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-600">
              Kode Kota MyQuran (Default Kab. Probolinggo: 1622)
            </label>
            <input
              type="text"
              required
              value={form.kota_id}
              onChange={(e) => setForm({ ...form, kota_id: e.target.value })}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-600">
              Nama Kota / Kabupaten
            </label>
            <input
              type="text"
              required
              value={form.kota_nama}
              onChange={(e) => setForm({ ...form, kota_nama: e.target.value })}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-600">
              Latitude
            </label>
            <input
              type="number"
              step="0.0001"
              required
              value={form.latitude}
              onChange={(e) => setForm({ ...form, latitude: Number(e.target.value) })}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-600">
              Longitude
            </label>
            <input
              type="number"
              step="0.0001"
              required
              value={form.longitude}
              onChange={(e) => setForm({ ...form, longitude: Number(e.target.value) })}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-600">
              Poin Jurnal Kultum
            </label>
            <input
              type="number"
              min={0}
              max={100}
              required
              value={form.poin_kultum}
              onChange={(e) => setForm({ ...form, poin_kultum: Number(e.target.value) })}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-600">
              Poin Tadarus per Halaman
            </label>
            <input
              type="number"
              min={0}
              max={50}
              required
              value={form.poin_tadarus_per_halaman}
              onChange={(e) =>
                setForm({ ...form, poin_tadarus_per_halaman: Number(e.target.value) })
              }
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#065F46] px-5 py-3 text-sm font-bold text-white transition hover:bg-emerald-800 disabled:opacity-60"
        >
          <Save className="h-4 w-4" />
          <span>{saving ? 'Menyimpan...' : 'Simpan Pengaturan'}</span>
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
