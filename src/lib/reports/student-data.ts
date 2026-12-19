import type {
  IbadahLogRow,
  IbadahMasterRow,
  KultumLogRow,
  ProfileWithKelas,
  TadarusLogRow,
} from '@/types/database';
import type {
  StudentDailyReportRow,
  StudentReportPayload,
} from '@/lib/pdf/student-report';

export function buildStudentReportPayload(params: {
  schoolName: string;
  tahunHijriah: string;
  student: ProfileWithKelas;
  ibadahMaster: IbadahMasterRow[];
  ibadahLogs: IbadahLogRow[];
  kultumLogs: KultumLogRow[];
  tadarusLogs: TadarusLogRow[];
}): Omit<StudentReportPayload, 'logoDataUrl'> {
  const ibadahNameById = new Map(
    params.ibadahMaster.map((item) => [item.id, item.nama_ibadah])
  );

  const dayMap = new Map<string, StudentDailyReportRow>();

  const ensureDay = (tanggal: string): StudentDailyReportRow => {
    const existing = dayMap.get(tanggal);
    if (existing) return existing;
    const created: StudentDailyReportRow = {
      tanggal,
      ibadahList: [],
      kultumTitles: [],
      tadarusSummary: [],
      totalPoin: 0,
    };
    dayMap.set(tanggal, created);
    return created;
  };

  for (const log of params.ibadahLogs) {
    if (!log.is_completed && !log.is_udzur) continue;
    const row = ensureDay(log.tanggal);
    const label = ibadahNameById.get(log.ibadah_id) ?? 'Ibadah';
    row.ibadahList.push(log.is_udzur ? `${label} (Udzur)` : label);
    row.totalPoin += log.poin_earned;
  }

  for (const kultum of params.kultumLogs) {
    const row = ensureDay(kultum.tanggal);
    row.kultumTitles.push(`Kultum: ${kultum.judul} (${kultum.penceramah})`);
    row.totalPoin += kultum.poin_earned;
  }

  let totalTadarusPages = 0;
  for (const tadarus of params.tadarusLogs) {
    totalTadarusPages += tadarus.jumlah_halaman;
    const row = ensureDay(tadarus.tanggal);
    row.tadarusSummary.push(
      `Tadarus: ${tadarus.nama_surah} (${tadarus.jumlah_halaman} hal)`
    );
    row.totalPoin += tadarus.poin_earned;
  }

  const rows = Array.from(dayMap.values()).sort((a, b) =>
    b.tanggal.localeCompare(a.tanggal)
  );

  return {
    schoolName: params.schoolName,
    tahunHijriah: params.tahunHijriah,
    namaLengkap: params.student.nama_lengkap,
    nisNip: params.student.nis_nip ?? '-',
    namaKelas: params.student.kelas?.nama_kelas ?? '-',
    activeDaysCount: rows.length,
    kultumCount: params.kultumLogs.length,
    totalTadarusPages,
    totalPoin: params.student.total_poin,
    rows,
  };
}
