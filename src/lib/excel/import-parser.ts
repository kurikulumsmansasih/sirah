import * as XLSX from 'xlsx';

export interface ParsedStudentImportRow {
  nis: string;
  nama_lengkap: string;
  nama_kelas?: string;
  password: string;
}

export async function parseStudentSpreadsheet(
  file: File
): Promise<ParsedStudentImportRow[]> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array' });
  const firstSheet = workbook.SheetNames[0];
  if (!firstSheet) return [];

  const sheet = workbook.Sheets[firstSheet];
  const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
    defval: '',
  });

  const normalized: ParsedStudentImportRow[] = [];

  for (const row of rawRows) {
    const lowerMap = new Map<string, string>();
    for (const [key, val] of Object.entries(row)) {
      lowerMap.set(key.trim().toLowerCase(), String(val ?? '').trim());
    }

    const nis =
      lowerMap.get('nis') ||
      lowerMap.get('nis_nip') ||
      lowerMap.get('nisn') ||
      '';
    const nama =
      lowerMap.get('nama_lengkap') ||
      lowerMap.get('nama') ||
      lowerMap.get('nama siswa') ||
      '';
    const kelas =
      lowerMap.get('kelas') ||
      lowerMap.get('nama_kelas') ||
      '';
    const password = lowerMap.get('password') || 'smansasih';

    if (!nis || !nama) continue;

    normalized.push({
      nis,
      nama_lengkap: nama,
      nama_kelas: kelas || undefined,
      password: password.length >= 6 ? password : 'smansasih',
    });
  }

  return normalized;
}

export function downloadStudentImportTemplate() {
  const sample = [
    {
      nis: '2026001',
      nama_lengkap: 'Ahmad Fathurrahman',
      kelas: 'X-A',
      password: 'smansasih',
    },
    {
      nis: '2026002',
      nama_lengkap: 'Aisyah Nur Hidayah',
      kelas: 'XI-A',
      password: 'smansasih',
    },
  ];
  const ws = XLSX.utils.json_to_sheet(sample);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Template Siswa');
  XLSX.writeFile(wb, 'Template_Import_Siswa_SIRAH.xlsx');
}
