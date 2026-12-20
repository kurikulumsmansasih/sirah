'use client';

import { useMemo, useState } from 'react';
import { FileSpreadsheet, Download, FileDown, Search } from 'lucide-react';
import type { StudentReportPayload } from '@/lib/pdf/student-report';
import { StatusModal } from '@/components/ui/Modal';
import type { KelasRow } from '@/types/database';

interface AdminReportItem {
  userId: string;
  kelasId: string | null;
  payload: Omit<StudentReportPayload, 'logoDataUrl'>;
}

interface AdminLaporanClientProps {
  classes: KelasRow[];
  reports: AdminReportItem[];
}

export function AdminLaporanClient({ classes, reports }: AdminLaporanClientProps) {
  const [search, setSearch] = useState('');
  const [kelasFilter, setKelasFilter] = useState('all');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [downloadingZip, setDownloadingZip] = useState(false);
  const [doneModal, setDoneModal] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return reports.filter((item) => {
      const matchKelas = kelasFilter === 'all' || item.kelasId === kelasFilter;
      const matchQuery =
        !q ||
        item.payload.namaLengkap.toLowerCase().includes(q) ||
        item.payload.nisNip.toLowerCase().includes(q);
      return matchKelas && matchQuery;
    });
  }, [reports, search, kelasFilter]);

  const allFilteredSelected =
    filtered.length > 0 && filtered.every((item) => selectedIds.includes(item.userId));

  const toggleSelectAll = () => {
    if (allFilteredSelected) {
      const filteredSet = new Set(filtered.map((i) => i.userId));
      setSelectedIds((prev) => prev.filter((id) => !filteredSet.has(id)));
    } else {
      const merged = new Set([...selectedIds, ...filtered.map((i) => i.userId)]);
      setSelectedIds(Array.from(merged));
    }
  };

  const toggleOne = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleExportExcel = async () => {
    const scopeName =
      kelasFilter === 'all'
        ? 'Sekolah'
        : classes.find((c) => c.id === kelasFilter)?.nama_kelas ?? 'Kelas';
    const { exportSchoolRecapExcel } = await import('@/lib/excel/export-recap');
    exportSchoolRecapExcel(
      filtered.map((f) => f.payload),
      `Rekap_Nilai_PAI_SIRAH_${scopeName.replace(/[^a-zA-Z0-9_-]+/g, '_')}.xlsx`
    );
  };

  const handleSinglePdf = async (item: AdminReportItem) => {
    const { buildStudentActivityPdf, loadLogoAsDataUrl } = await import(
      '@/lib/pdf/student-report'
    );
    const logoDataUrl = await loadLogoAsDataUrl();
    const doc = buildStudentActivityPdf({ ...item.payload, logoDataUrl });
    const safeName = item.payload.namaLengkap.replace(/[^a-zA-Z0-9_-]+/g, '_');
    doc.save(`Laporan_${item.payload.nisNip}_${safeName}.pdf`);
  };

  const handleDownloadZip = async () => {
    const chosen =
      selectedIds.length > 0
        ? reports.filter((r) => selectedIds.includes(r.userId))
        : filtered;
    if (chosen.length === 0) return;

    setDownloadingZip(true);
    try {
      const { generateBulkReportsZip } = await import('@/lib/pdf/bulk-zip');
      const blob = await generateBulkReportsZip(chosen.map((c) => c.payload));
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Laporan_SIRAH_SMA_Negeri_1_Sumberasih.zip`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);

      setDoneModal(`${chosen.length} laporan PDF berhasil diunduh dalam ZIP.`);
    } finally {
      setDownloadingZip(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-[#065F46]">
              <FileSpreadsheet className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-extrabold text-slate-900">
                Download Laporan Sekolah
              </h2>
              <p className="text-xs text-slate-500">
                Ekspor rekap Excel (nilai PAI/sikap) serta PDF/ZIP per kelas atau siswa
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleExportExcel}
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-bold text-[#065F46] hover:bg-emerald-100"
            >
              <FileSpreadsheet className="h-4 w-4" />
              <span>Export Excel ({filtered.length})</span>
            </button>

            <button
              type="button"
              disabled={downloadingZip || filtered.length === 0}
              onClick={handleDownloadZip}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#065F46] px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-800 disabled:opacity-50"
            >
              <Download className="h-4 w-4" />
              <span>
                {downloadingZip
                  ? 'Mengemas ZIP...'
                  : selectedIds.length > 0
                  ? `Download ZIP (${selectedIds.length})`
                  : `Download ZIP Filter (${filtered.length})`}
              </span>
            </button>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-3">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari Nama / NIS..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pr-3.5 pl-10 text-sm"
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

        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[600px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-bold tracking-wider text-slate-500 uppercase">
                <th className="w-10 px-3 py-2.5">
                  <input
                    type="checkbox"
                    checked={allFilteredSelected}
                    onChange={toggleSelectAll}
                    aria-label="Pilih semua"
                    className="h-4 w-4 rounded border-slate-300 text-[#065F46]"
                  />
                </th>
                <th className="px-3 py-2.5">NIS</th>
                <th className="px-3 py-2.5">Nama Lengkap</th>
                <th className="px-3 py-2.5">Kelas</th>
                <th className="px-3 py-2.5 text-right">Hari</th>
                <th className="px-3 py-2.5 text-right">Kultum</th>
                <th className="px-3 py-2.5 text-right">Poin</th>
                <th className="px-3 py-2.5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((item) => (
                <tr key={item.userId} className="hover:bg-slate-50/70">
                  <td className="px-3 py-2.5">
                    <input
                      type="checkbox"
                      checked={selectedIds.includes(item.userId)}
                      onChange={() => toggleOne(item.userId)}
                      aria-label={`Pilih ${item.payload.namaLengkap}`}
                      className="h-4 w-4 rounded border-slate-300 text-[#065F46]"
                    />
                  </td>
                  <td className="px-3 py-2.5 font-mono text-xs text-slate-600">
                    {item.payload.nisNip}
                  </td>
                  <td className="px-3 py-2.5 font-semibold text-slate-900">
                    {item.payload.namaLengkap}
                  </td>
                  <td className="px-3 py-2.5 text-xs text-slate-600">
                    {item.payload.namaKelas}
                  </td>
                  <td className="px-3 py-2.5 text-right text-xs text-slate-600">
                    {item.payload.activeDaysCount}
                  </td>
                  <td className="px-3 py-2.5 text-right text-xs text-slate-600">
                    {item.payload.kultumCount}
                  </td>
                  <td className="px-3 py-2.5 text-right font-bold text-[#065F46]">
                    {item.payload.totalPoin}
                  </td>
                  <td className="px-3 py-2.5 text-right">
                    <button
                      type="button"
                      onClick={() => handleSinglePdf(item)}
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-bold text-[#065F46] hover:bg-emerald-100"
                    >
                      <FileDown className="h-3.5 w-3.5" />
                      <span>PDF</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <StatusModal
        open={Boolean(doneModal)}
        variant="success"
        title="Selesai!"
        message={doneModal ?? ''}
        onConfirm={() => setDoneModal(null)}
      />
    </div>
  );
}
