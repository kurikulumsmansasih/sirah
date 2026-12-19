import { Trophy, School, Medal } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { requireRole } from '@/lib/auth/session';
import type { ClassLeaderboardEntry, LeaderboardEntry } from '@/types/database';

export default async function AdminRankingPage() {
  await requireRole(['admin']);
  const supabase = await createClient();

  const [{ data: topStudents }, { data: topClasses }] = await Promise.all([
    supabase.rpc('get_school_leaderboard', { p_limit: 50 }),
    supabase.rpc('get_top_classes_leaderboard', { p_limit: 30 }),
  ]);

  const students = (topStudents ?? []) as LeaderboardEntry[];
  const classes = (topClasses ?? []) as ClassLeaderboardEntry[];

  return (
    <div className="space-y-5">
      {/* Top Kelas */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="mb-4 flex items-center gap-2">
          <School className="h-5 w-5 text-[#065F46]" />
          <h2 className="text-base font-extrabold text-slate-900">
            Top Kelas Teraktif
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {classes.length === 0 ? (
            <p className="col-span-full rounded-xl bg-slate-50 p-4 text-center text-xs text-slate-500">
              Belum ada data kelas.
            </p>
          ) : (
            classes.map((c) => (
              <div
                key={c.kelas_id}
                className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50/70 p-3.5"
              >
                <div>
                  <p className="text-xs font-extrabold text-[#065F46]">
                    Rank #{c.rank} &bull; Tingkat {c.tingkat}
                  </p>
                  <p className="text-base font-bold text-slate-900">{c.nama_kelas}</p>
                  <p className="text-[11px] text-slate-500">
                    {c.jumlah_siswa} siswa &bull; Rata-rata {c.rata_rata_poin} poin
                  </p>
                </div>
                <div className="rounded-xl bg-emerald-100 px-3 py-1.5 text-center">
                  <p className="text-sm font-extrabold text-[#065F46]">{c.total_poin}</p>
                  <p className="text-[10px] font-semibold text-emerald-800">Poin</p>
                </div>
              </div>
            ))
          )}
        </div>
      </section>

      {/* Top 50 Siswa Sekolah */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="mb-4 flex items-center gap-2">
          <Trophy className="h-5 w-5 text-[#D97706]" />
          <h2 className="text-base font-extrabold text-slate-900">
            Ranking Sekolah (Top 50 Siswa)
          </h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[540px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-bold tracking-wider text-slate-500 uppercase">
                <th className="px-3 py-2.5">Rank</th>
                <th className="px-3 py-2.5">NIS</th>
                <th className="px-3 py-2.5">Nama Siswa</th>
                <th className="px-3 py-2.5">Kelas</th>
                <th className="px-3 py-2.5 text-right">Total Poin</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {students.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-6 text-center text-xs text-slate-500">
                    Belum ada data siswa.
                  </td>
                </tr>
              ) : (
                students.map((s) => (
                  <tr key={s.user_id} className="hover:bg-slate-50/70">
                    <td className="px-3 py-2.5 font-extrabold text-[#065F46]">
                      <span className="inline-flex items-center gap-1">
                        {s.rank <= 3 && <Medal className="h-4 w-4 text-[#D97706]" />}
                        #{s.rank}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 font-mono text-xs text-slate-600">
                      {s.nis_nip ?? '-'}
                    </td>
                    <td className="px-3 py-2.5 font-semibold text-slate-900">
                      {s.nama_lengkap}
                    </td>
                    <td className="px-3 py-2.5 text-xs text-slate-600">{s.nama_kelas}</td>
                    <td className="px-3 py-2.5 text-right font-extrabold text-[#065F46]">
                      {s.total_poin}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
