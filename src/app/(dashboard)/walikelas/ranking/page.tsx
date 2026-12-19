import { Trophy, Medal } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { requireRole } from '@/lib/auth/session';
import { getWalikelasContext } from '@/lib/walikelas/queries';
import { cn } from '@/lib/utils/cn';
import type { LeaderboardEntry } from '@/types/database';

export default async function WalikelasRankingPage() {
  const { userId, profile } = await requireRole(['walikelas']);
  const supabase = await createClient();
  const { activeClass } = await getWalikelasContext(userId, profile.kelas_id);

  const { data } = activeClass
    ? await supabase.rpc('get_class_leaderboard', {
        p_kelas_id: activeClass.id,
        p_limit: 100,
      })
    : { data: [] };

  const entries = (data ?? []) as LeaderboardEntry[];

  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-gradient-to-r from-[#065F46] to-[#10B981] p-5 text-white shadow-md">
        <h2 className="text-xl font-extrabold">
          Ranking Kelas {activeClass?.nama_kelas ?? '-'}
        </h2>
        <p className="mt-1 text-xs text-emerald-50">
          Daftar peringkat perolehan poin amaliyah siswa kelas binaan
        </p>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="mb-4 flex items-center gap-2">
          <Trophy className="h-5 w-5 text-[#D97706]" />
          <h3 className="text-base font-bold text-slate-900">
            Peringkat Siswa ({entries.length})
          </h3>
        </div>

        <div className="space-y-2">
          {entries.length === 0 ? (
            <p className="rounded-xl bg-slate-50 p-4 text-center text-xs text-slate-500">
              Belum ada data peringkat kelas.
            </p>
          ) : (
            entries.map((entry) => (
              <div
                key={entry.user_id}
                className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/80 px-4 py-3"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span
                    className={cn(
                      'flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-extrabold',
                      entry.rank === 1
                        ? 'bg-amber-100 text-amber-700'
                        : entry.rank === 2
                        ? 'bg-slate-200 text-slate-700'
                        : entry.rank === 3
                        ? 'bg-orange-100 text-orange-700'
                        : 'bg-slate-100 text-slate-600'
                    )}
                  >
                    {entry.rank <= 3 ? <Medal className="h-4 w-4" /> : `#${entry.rank}`}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-slate-900">
                      {entry.nama_lengkap}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      NIS: {entry.nis_nip ?? '-'}
                    </p>
                  </div>
                </div>
                <span className="rounded-xl bg-emerald-100 px-3 py-1 text-xs font-extrabold text-[#065F46]">
                  {entry.total_poin} Poin
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
