import { Trophy, Medal } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { requireRole } from '@/lib/auth/session';
import { cn } from '@/lib/utils/cn';
import type { LeaderboardEntry } from '@/types/database';

export default async function SiswaRankingPage() {
  const { userId, profile } = await requireRole(['siswa']);
  const supabase = await createClient();

  const { data } = await supabase.rpc('get_class_leaderboard', {
    p_kelas_id: null,
    p_limit: 100,
  });

  const entries = (data ?? []) as LeaderboardEntry[];
  const myEntry = entries.find((item) => item.user_id === userId);

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div className="rounded-2xl bg-gradient-to-r from-[#065F46] to-[#10B981] p-5 text-white shadow-md">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold tracking-wider text-emerald-100 uppercase">
              Peringkat Kelas {profile.kelas?.nama_kelas ?? ''}
            </p>
            <h2 className="mt-1 text-xl font-extrabold sm:text-2xl">
              Papan Peringkat Sportif
            </h2>
            <p className="mt-0.5 text-xs text-emerald-50">
              Berlomba-lomba dalam kebaikan selama bulan suci Ramadhan
            </p>
          </div>
          <div className="rounded-2xl bg-white/20 px-4 py-2.5 text-center backdrop-blur-xs">
            <p className="text-xs font-medium text-emerald-100">Posisimu</p>
            <p className="text-2xl font-extrabold">
              {myEntry ? `#${myEntry.rank}` : '#-'}
            </p>
          </div>
        </div>
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
        <div className="mb-4 flex items-center gap-2">
          <Trophy className="h-5 w-5 text-[#D97706]" />
          <h3 className="text-base font-bold text-slate-900">
            Daftar Peringkat Siswa ({entries.length})
          </h3>
        </div>

        {entries.length === 0 ? (
          <p className="rounded-xl bg-slate-50 p-4 text-center text-xs text-slate-500">
            Belum ada data peringkat untuk kelas Anda.
          </p>
        ) : (
          <div className="space-y-2">
            {entries.map((entry) => {
              const isMe = entry.user_id === userId;
              return (
                <div
                  key={entry.user_id}
                  className={cn(
                    'flex items-center justify-between gap-3 rounded-xl border px-3.5 py-3 transition',
                    isMe
                      ? 'border-emerald-400 bg-emerald-50/90 ring-1 ring-emerald-300'
                      : 'border-slate-100 bg-slate-50/60'
                  )}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div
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
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-slate-900">
                        {entry.nama_lengkap} {isMe && '(Kamu)'}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        NIS: {entry.nis_nip ?? '-'}
                      </p>
                    </div>
                  </div>

                  <span className="shrink-0 rounded-xl bg-emerald-100 px-3 py-1 text-xs font-extrabold text-[#065F46]">
                    {entry.total_poin} Poin
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
