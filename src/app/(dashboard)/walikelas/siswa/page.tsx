import { Users } from 'lucide-react';
import { requireRole } from '@/lib/auth/session';
import { getWalikelasContext } from '@/lib/walikelas/queries';

export default async function WalikelasSiswaPage() {
  const { userId, profile } = await requireRole(['walikelas']);
  const { activeClass, students } = await getWalikelasContext(userId, profile.kelas_id);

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
                Daftar Siswa Kelas {activeClass?.nama_kelas ?? '-'}
              </h2>
              <p className="text-xs text-slate-500">
                Total {students.length} siswa terdaftar di kelas binaan Anda
              </p>
            </div>
          </div>
        </div>

        <div className="mt-5 overflow-x-auto">
          <table className="w-full min-w-[540px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-bold tracking-wider text-slate-500 uppercase">
                <th className="px-3.5 py-3">No</th>
                <th className="px-3.5 py-3">NIS</th>
                <th className="px-3.5 py-3">Nama Lengkap</th>
                <th className="px-3.5 py-3">Status</th>
                <th className="px-3.5 py-3 text-right">Total Poin</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {students.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-xs text-slate-500">
                    Belum ada siswa di kelas ini.
                  </td>
                </tr>
              ) : (
                students.map((s, idx) => (
                  <tr key={s.id} className="hover:bg-slate-50/80">
                    <td className="px-3.5 py-3 text-xs text-slate-500">{idx + 1}</td>
                    <td className="px-3.5 py-3 font-mono text-xs text-slate-700">
                      {s.nis_nip ?? '-'}
                    </td>
                    <td className="px-3.5 py-3 font-semibold text-slate-900">
                      {s.nama_lengkap}
                    </td>
                    <td className="px-3.5 py-3">
                      <span
                        className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          s.is_active
                            ? 'bg-emerald-100 text-[#065F46]'
                            : 'bg-rose-100 text-rose-700'
                        }`}
                      >
                        {s.is_active ? 'Aktif' : 'Nonaktif'}
                      </span>
                    </td>
                    <td className="px-3.5 py-3 text-right font-extrabold text-[#065F46]">
                      {s.total_poin}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
