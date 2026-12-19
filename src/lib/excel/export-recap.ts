import * as XLSX from 'xlsx';
import type { StudentReportPayload } from '@/lib/pdf/student-report';

function getPredikatSikap(totalPoin: number): string {
  if (totalPoin >= 400) return 'Sangat Baik (A)';
  if (totalPoin >= 250) return 'Baik (B)';
  if (totalPoin >= 100) return 'Cukup (C)';
  return 'Perlu Pembinaan (D)';
}

export function exportSchoolRecapExcel(
  reports: Omit<StudentReportPayload, 'logoDataUrl'>[],
  fileName = 'Rekap_Nilai_PAI_SIRAH.xlsx'
) {
  const studentRows = reports.map((r, idx) => ({
    No: idx + 1,
    NIS: r.nisNip,
    'Nama Lengkap': r.namaLengkap,
    Kelas: r.namaKelas,
    'Hari Aktif': r.activeDaysCount,
    'Jumlah Kultum': r.kultumCount,
    'Halaman Tadarus': r.totalTadarusPages,
    'Total Poin': r.totalPoin,
    'Predikat Sikap / PAI': getPredikatSikap(r.totalPoin),
  }));

  const classMap = new Map<
    string,
    { namaKelas: string; jumlahSiswa: number; totalPoin: number }
  >();
  for (const r of reports) {
    const key = r.namaKelas || '-';
    const existing = classMap.get(key) ?? {
      namaKelas: key,
      jumlahSiswa: 0,
      totalPoin: 0,
    };
    existing.jumlahSiswa += 1;
    existing.totalPoin += r.totalPoin;
    classMap.set(key, existing);
  }

  const classRows = Array.from(classMap.values()).map((c, idx) => ({
    No: idx + 1,
    Kelas: c.namaKelas,
    'Jumlah Siswa': c.jumlahSiswa,
    'Total Poin Kelas': c.totalPoin,
    'Rata-rata Poin':
      c.jumlahSiswa > 0 ? Number((c.totalPoin / c.jumlahSiswa).toFixed(1)) : 0,
  }));

  const wb = XLSX.utils.book_new();
  const wsStudents = XLSX.utils.json_to_sheet(studentRows);
  const wsClasses = XLSX.utils.json_to_sheet(classRows);

  XLSX.utils.book_append_sheet(wb, wsStudents, 'Rekap Nilai Siswa');
  XLSX.utils.book_append_sheet(wb, wsClasses, 'Ringkasan Kelas');
  XLSX.writeFile(wb, fileName);
}
