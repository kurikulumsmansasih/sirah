'use client';

import { useMemo, useState } from 'react';
import { FileSpreadsheet, Search, Download, FileDown } from 'lucide-react';
import type { StudentReportPayload } from '@/lib/pdf/student-report';
import { StatusModal } from '@/components/ui/Modal';

interface StudentReportItem {
  userId: string;
  payload: Omit<StudentReportPayload, 'logoDataUrl'>;
}

interface WaliLaporanClientProps {
  className: string;
  studentReports: StudentReportItem[];
}

export function WaliLaporanClient({
  className,
  studentReports,
}: WaliLaporanClientProps) {
  const [search, setSearch] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [downloading, setDownloading] = useState(false);
  const [doneModal, setDoneModal] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return studentReports;
    return studentReports.filter(
      (item) =>
        item.payload.namaLengkap.toLowerCase().includes(q) ||
        item.payload.nisNip.toLowerCase().includes(q)
    );
  }, [studentReports, search]);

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

  const handleSinglePdf = async (item: StudentReportItem) => {
    const { buildStudentActivityPdf, loadLogoAsDataUrl } = await import(
      '@/lib/pdf/student-report'
    );
    const logoDataUrl = await loadLogoAsDataUrl();
    const doc = buildStudentActivityPdf({ ...item.payload, logoDataUrl });
    const safeName = item.payload.namaLengkap.replace(/[^a-zA-Z0-9_-]+/g, '_');
    doc.save(`Laporan_${item.payload.nisNip}_${safeName}.pdf`);
  };

  const handleDownloadZip = async () => {
    const chosen = studentReports.filter((i) => selectedIds.includes(i.userId));
    if (chosen.length === 0) return;

    setDownloading(true);
    try {
      const { generateBulkReportsZip } = await import('@/lib/pdf/bulk-zip');
      const blob = await generateBulkReportsZip(chosen.map((c) => c.payload));
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Laporan_SIRAH_Kelas_${className.replace(/[^a-zA-Z0-9_-]+/g, '_')}.zip`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);

      setDoneModal(`${chosen.length} laporan berhasil diunduh dalam ZIP.`);
    } finally {
      setDownloading(false);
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
                Laporan Siswa Kelas {className}
              </h2>
              <p className="text-xs text-slate-500">
                Pilih siswa untuk download laporan masal (ZIP) atau unduh PDF satuan
              </p>
            </div>
          </div>

          {selectedIds.length > 0 && (
            <button
              type="button"
              disabled={downloading}
              onClick={handleDownloadZip}
              className="inline-flex items-center gap-2 rounded-xl bg-[#065F46] px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-800 disabled:opacity-60"
            >
              <Download className="h-4 w-4" />
              <span>
                {downloading
                  ? 'Mengemas ZIP...'
                  : `Download ZIP (${selectedIds.length})`}
              </span>
            </button>
          )}
        </div>

        <div className="relative mt-4">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari Nama / NIS..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pr-4 pl-10 text-sm text-slate-800 focus:border-[#10B981] focus:bg-white focus:outline-none sm:max-w-sm"
          />
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[560px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-bold tracking-wider text-slate-500 uppercase">
                <th className="w-10 px-3 py-3">
                  <input
                    type="checkbox"
                    checked={allFilteredSelected}
                    onChange={toggleSelectAll}
                    aria-label="Pilih semua siswa"
                    className="h-4 w-4 rounded border-slate-300 text-[#065F46]"
                  />
                </th>
                <th className="px-3 py-3">NIS</th>
                <th className="px-3 py-3">Nama Lengkap</th>
                <th className="px-3 py-3">Kelas</th>
                <th className="px-3 py-3 text-right">Poin</th>
                <th className="px-3 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-xs text-slate-500">
                    Tidak ada siswa yang sesuai pencarian.
                  </td>
                </tr>
              ) : (
                filtered.map((item) => {
                  const checked = selectedIds.includes(item.userId);
                  return (
                    <tr key={item.userId} className="hover:bg-slate-50/80">
                      <td className="px-3 py-3">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleOne(item.userId)}
                          aria-label={`Pilih ${item.payload.namaLengkap}`}
                          className="h-4 w-4 rounded border-slate-300 text-[#065F46]"
                        />
                      </td>
                      <td className="px-3 py-3 font-mono text-xs text-slate-600">
                        {item.payload.nisNip}
                      </td>
                      <td className="px-3 py-3 font-semibold text-slate-900">
                        {item.payload.namaLengkap}
                      </td>
                      <td className="px-3 py-3 text-xs font-medium text-slate-600">
                        {item.payload.namaKelas}
                      </td>
                      <td className="px-3 py-3 text-right font-bold text-[#065F46]">
                        {item.payload.totalPoin}
                      </td>
                      <td className="px-3 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => handleSinglePdf(item)}
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1.5 text-xs font-bold text-[#065F46] hover:bg-emerald-100"
                        >
                          <FileDown className="h-3.5 w-3.5" />
                          <span>PDF</span>
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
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
