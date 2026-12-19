import JSZip from 'jszip';
import {
  buildStudentActivityPdf,
  loadLogoAsDataUrl,
  type StudentReportPayload,
} from './student-report';

export async function generateBulkReportsZip(
  students: Omit<StudentReportPayload, 'logoDataUrl'>[]
): Promise<Blob> {
  const zip = new JSZip();
  const logoDataUrl = await loadLogoAsDataUrl();

  for (const student of students) {
    const doc = buildStudentActivityPdf({ ...student, logoDataUrl });
    const safeName = student.namaLengkap.replace(/[^a-zA-Z0-9_-]+/g, '_');
    const safeNis = (student.nisNip || 'siswa').replace(/[^a-zA-Z0-9_-]+/g, '_');
    const arrayBuffer = doc.output('arraybuffer');
    zip.file(`${safeNis}_${safeName}.pdf`, arrayBuffer);
  }

  return zip.generateAsync({ type: 'blob' });
}
