import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { formatTanggalSingkat } from '@/lib/utils/date-wib';

export interface StudentDailyReportRow {
  tanggal: string;
  ibadahList: string[];
  kultumTitles: string[];
  tadarusSummary: string[];
  totalPoin: number;
}

export interface StudentReportPayload {
  schoolName: string;
  tahunHijriah: string;
  namaLengkap: string;
  nisNip: string;
  namaKelas: string;
  activeDaysCount: number;
  kultumCount: number;
  totalTadarusPages: number;
  totalPoin: number;
  rows: StudentDailyReportRow[];
  logoDataUrl?: string | null;
}

export async function loadLogoAsDataUrl(): Promise<string | null> {
  if (typeof window === 'undefined') return null;
  try {
    const res = await fetch('/logo-sirah.png');
    if (!res.ok) return null;
    const blob = await res.blob();
    return await new Promise<string | null>((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () =>
        resolve(typeof reader.result === 'string' ? reader.result : null);
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

export function buildStudentActivityPdf(payload: StudentReportPayload): jsPDF {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();

  // Header Deep Emerald
  doc.setFillColor(6, 95, 70);
  doc.rect(0, 0, pageWidth, 34, 'F');

  if (payload.logoDataUrl) {
    try {
      doc.setFillColor(255, 255, 255);
      doc.roundedRect(14, 5, 24, 24, 3, 3, 'F');
      doc.addImage(payload.logoDataUrl, 'PNG', 15.5, 6.5, 21, 21);
    } catch {
      // Abaikan jika gambar tidak bisa dirender
    }
  }

  const textStartX = payload.logoDataUrl ? 43 : 14;
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text('Laporan Aktivitas Siswa — SIRAH', textStartX, 14);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text(
    `${payload.schoolName} • Ramadhan ${payload.tahunHijriah}`,
    textStartX,
    21
  );
  doc.setFontSize(8.5);
  doc.setTextColor(209, 250, 229);
  doc.text(
    `Dicetak: ${new Date().toLocaleDateString('id-ID', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    })}`,
    textStartX,
    27
  );

  // Kartu Identitas Siswa
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(14, 41, pageWidth - 28, 24, 3, 3, 'FD');

  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text(payload.namaLengkap, 19, 50);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(71, 85, 105);
  doc.text(`NIS: ${payload.nisNip || '-'} • Kelas: ${payload.namaKelas || '-'}`, 19, 57);

  // Ringkasan angka kanan
  const stats = [
    { label: 'HARI', value: String(payload.activeDaysCount), x: pageWidth - 68 },
    { label: 'KULTUM', value: String(payload.kultumCount), x: pageWidth - 48 },
    { label: 'POIN', value: String(payload.totalPoin), x: pageWidth - 26 },
  ];
  for (const s of stats) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.setTextColor(6, 95, 70);
    doc.text(s.value, s.x, 51, { align: 'center' });
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text(s.label, s.x, 57, { align: 'center' });
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(51, 65, 85);
  doc.text('RINCIAN KEGIATAN HARIAN', 14, 74);

  const bodyRows = payload.rows.map((row) => [
    formatTanggalSingkat(row.tanggal),
    row.ibadahList.length > 0 ? row.ibadahList.join(', ') : '-',
    [...row.kultumTitles, ...row.tadarusSummary].join(' | ') || '-',
    `+${row.totalPoin}`,
  ]);

  autoTable(doc, {
    startY: 77,
    head: [['TANGGAL', 'CHECKLIST IBADAH', 'JURNAL KULTUM & TADARUS', 'POIN']],
    body:
      bodyRows.length > 0
        ? bodyRows
        : [['-', 'Belum ada catatan amaliyah yang tersimpan.', '-', '0']],
    theme: 'grid',
    headStyles: {
      fillColor: [15, 23, 42],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 8.5,
    },
    bodyStyles: {
      fontSize: 8.5,
      textColor: [30, 41, 59],
      valign: 'top',
    },
    columnStyles: {
      0: { cellWidth: 28 },
      1: { cellWidth: 68 },
      2: { cellWidth: 66 },
      3: { cellWidth: 20, halign: 'right', fontStyle: 'bold', textColor: [6, 95, 70] },
    },
    margin: { left: 14, right: 14 },
  });

  const pageHeight = doc.internal.pageSize.getHeight();
  doc.setFontSize(8);
  doc.setTextColor(148, 163, 184);
  doc.text(
    `SIRAH — ${payload.schoolName} | Dokumen digenerate otomatis oleh sistem`,
    pageWidth / 2,
    pageHeight - 10,
    { align: 'center' }
  );

  return doc;
}

export function buildStudentCertificatePdf(payload: StudentReportPayload): jsPDF {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const w = doc.internal.pageSize.getWidth();
  const h = doc.internal.pageSize.getHeight();

  // Bingkai ganda Emerald & Gold
  doc.setDrawColor(6, 95, 70);
  doc.setLineWidth(3);
  doc.rect(10, 10, w - 20, h - 20);
  doc.setDrawColor(217, 119, 6);
  doc.setLineWidth(0.9);
  doc.rect(14, 14, w - 28, h - 28);

  if (payload.logoDataUrl) {
    try {
      doc.addImage(payload.logoDataUrl, 'PNG', w / 2 - 14, 20, 28, 28);
    } catch {
      // Abaikan
    }
  }

  doc.setTextColor(6, 95, 70);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(22);
  doc.text('SERTIFIKAT PARTISIPASI AMALIYAH RAMADHAN', w / 2, 58, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.setTextColor(71, 85, 105);
  doc.text(`${payload.schoolName} • Ramadhan ${payload.tahunHijriah}`, w / 2, 66, {
    align: 'center',
  });

  doc.setFontSize(12);
  doc.text('Diberikan sebagai bentuk apresiasi kepada:', w / 2, 84, { align: 'center' });

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(24);
  doc.setTextColor(15, 23, 42);
  doc.text(payload.namaLengkap, w / 2, 98, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(12);
  doc.setTextColor(71, 85, 105);
  doc.text(`NIS: ${payload.nisNip || '-'}   |   Kelas: ${payload.namaKelas || '-'}`, w / 2, 107, {
    align: 'center',
  });

  // Kotak pencapaian
  doc.setFillColor(236, 253, 245);
  doc.setDrawColor(16, 185, 129);
  doc.roundedRect(38, 118, w - 76, 30, 4, 4, 'FD');

  const summaryItems = [
    { label: 'Total Poin Kebaikan', val: `${payload.totalPoin} Poin`, x: w * 0.25 },
    { label: 'Hari Aktif Beribadah', val: `${payload.activeDaysCount} Hari`, x: w * 0.45 },
    { label: 'Jurnal Kultum', val: `${payload.kultumCount} Catatan`, x: w * 0.62 },
    { label: 'Tadarus Al-Quran', val: `${payload.totalTadarusPages} Halaman`, x: w * 0.78 },
  ];
  for (const item of summaryItems) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.setTextColor(6, 95, 70);
    doc.text(item.val, item.x, 132, { align: 'center' });
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(51, 65, 85);
    doc.text(item.label, item.x, 140, { align: 'center' });
  }

  doc.setFont('helvetica', 'italic');
  doc.setFontSize(10.5);
  doc.setTextColor(100, 116, 139);
  doc.text(
    '"Mencatat Jejak Kebaikan, Membangun Kebiasaan Ramadhan."',
    w / 2,
    165,
    { align: 'center' }
  );

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(51, 65, 85);
  doc.text(
    `Sumberasih, ${new Date().toLocaleDateString('id-ID', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    })}`,
    w - 50,
    178,
    { align: 'center' }
  );
  doc.text('Sistem Informasi SIRAH', w - 50, 190, { align: 'center' });

  return doc;
}
