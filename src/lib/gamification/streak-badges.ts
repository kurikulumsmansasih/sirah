import { addDaysWib, getTodayWib } from '@/lib/utils/date-wib';

export interface BadgeItem {
  id: string;
  title: string;
  description: string;
  unlocked: boolean;
  progressText: string;
}

export function calculateIbadahStreak(
  activeDates: string[],
  todayWib = getTodayWib()
): number {
  const dateSet = new Set(activeDates);
  if (dateSet.size === 0) return 0;

  let cursor = dateSet.has(todayWib) ? todayWib : addDaysWib(todayWib, -1);
  if (!dateSet.has(cursor)) {
    return 0;
  }

  let streak = 0;
  while (dateSet.has(cursor)) {
    streak += 1;
    cursor = addDaysWib(cursor, -1);
  }
  return streak;
}

export function computeStudentBadges(params: {
  streak: number;
  subuhCount: number;
  kultumApprovedOrSubmitted: number;
  tadarusPages: number;
  totalPoin: number;
}): BadgeItem[] {
  return [
    {
      id: 'pejuang-subuh',
      title: 'Pejuang Subuh',
      description: 'Menunaikan Sholat Subuh minimal 5 hari di bulan Ramadhan.',
      unlocked: params.subuhCount >= 5,
      progressText: `${Math.min(params.subuhCount, 5)}/5 hari`,
    },
    {
      id: 'istiqomah-3',
      title: 'Istiqomah Pemula',
      description: 'Mencatat ibadah harian 3 hari berturut-turut tanpa putus.',
      unlocked: params.streak >= 3,
      progressText: `${Math.min(params.streak, 3)}/3 hari`,
    },
    {
      id: 'istiqomah-7',
      title: 'Ksatria Ramadhan',
      description: 'Menjaga Ibadah Streak selama 7 hari berturut-turut.',
      unlocked: params.streak >= 7,
      progressText: `${Math.min(params.streak, 7)}/7 hari`,
    },
    {
      id: 'penuntut-ilmu',
      title: 'Penuntut Ilmu',
      description: 'Menulis minimal 3 Jurnal Kultum Ramadhan.',
      unlocked: params.kultumApprovedOrSubmitted >= 3,
      progressText: `${Math.min(params.kultumApprovedOrSubmitted, 3)}/3 kultum`,
    },
    {
      id: 'pecinta-quran',
      title: 'Pecinta Al-Quran',
      description: 'Membaca minimal 20 halaman Al-Quran (1 Juz) di Tadarus Tracker.',
      unlocked: params.tadarusPages >= 20,
      progressText: `${Math.min(params.tadarusPages, 20)}/20 hal`,
    },
    {
      id: 'bintang-ramadhan',
      title: 'Bintang Ramadhan',
      description: 'Mengumpulkan total minimal 300 poin kebaikan.',
      unlocked: params.totalPoin >= 300,
      progressText: `${Math.min(params.totalPoin, 300)}/300 poin`,
    },
  ];
}
