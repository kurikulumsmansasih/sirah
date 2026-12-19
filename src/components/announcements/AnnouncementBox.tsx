'use client';

import { Megaphone, Calendar } from 'lucide-react';
import { formatTanggalSingkat } from '@/lib/utils/date-wib';
import type { PengumumanRow } from '@/types/database';

interface AnnouncementBoxProps {
  announcements: PengumumanRow[];
  title?: string;
}

export function AnnouncementBox({
  announcements,
  title = 'Pengumuman Terbaru',
}: AnnouncementBoxProps) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-100 text-[#D97706]">
            <Megaphone className="h-4 w-4" />
          </div>
          <h2 className="text-sm font-bold text-slate-900 sm:text-base">{title}</h2>
        </div>
        {announcements.length > 0 && (
          <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-800">
            {announcements.length} Info
          </span>
        )}
      </div>

      {announcements.length === 0 ? (
        <p className="rounded-xl bg-slate-50 p-4 text-center text-xs text-slate-500">
          Belum ada pengumuman aktif saat ini.
        </p>
      ) : (
        <div className="space-y-3">
          {announcements.map((item) => (
            <article
              key={item.id}
              className="rounded-xl border border-slate-100 bg-slate-50/80 p-3.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-slate-900">{item.judul}</h3>
                <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                  <Calendar className="h-3 w-3" />
                  {formatTanggalSingkat(item.tayang_mulai.slice(0, 10))}
                </span>
              </div>
              <p className="mt-1.5 whitespace-pre-line text-xs leading-relaxed text-slate-600 sm:text-sm">
                {item.isi}
              </p>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
