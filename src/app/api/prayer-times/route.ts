import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { getPrayerTimes } from '@/lib/prayer/service';
import { getTodayWib } from '@/lib/utils/date-wib';

const querySchema = z.object({
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  kotaId: z
    .string()
    .regex(/^\d{3,6}$/)
    .optional(),
  lat: z.coerce.number().min(-90).max(90).optional(),
  lng: z.coerce.number().min(-180).max(180).optional(),
  lokasi: z.string().max(80).optional(),
});

export async function GET(request: NextRequest) {
  const rawParams = Object.fromEntries(request.nextUrl.searchParams.entries());
  const parsed = querySchema.safeParse(rawParams);

  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Parameter jadwal sholat tidak valid.' },
      { status: 400 }
    );
  }

  let defaultKotaId = '1622';
  let defaultKotaNama = 'KAB. PROBOLINGGO';
  let defaultLat = -7.7543;
  let defaultLng = 113.2159;

  try {
    const supabase = await createClient();
    const { data: settings } = await supabase
      .from('app_settings')
      .select('kota_id, kota_nama, latitude, longitude')
      .eq('id', 1)
      .maybeSingle();

    if (settings) {
      defaultKotaId = settings.kota_id || defaultKotaId;
      defaultKotaNama = settings.kota_nama || defaultKotaNama;
      defaultLat = settings.latitude ?? defaultLat;
      defaultLng = settings.longitude ?? defaultLng;
    }
  } catch {
    // Gunakan default Kabupaten Probolinggo bila DB belum tersedia
  }

  const { date, kotaId, lat, lng, lokasi } = parsed.data;
  const hasCustomCoords = typeof lat === 'number' && typeof lng === 'number';

  const schedule = await getPrayerTimes({
    date: date || getTodayWib(),
    kotaId: kotaId || defaultKotaId,
    kotaNama: lokasi || (hasCustomCoords ? 'Lokasi GPS Anda' : defaultKotaNama),
    latitude: hasCustomCoords ? lat : defaultLat,
    longitude: hasCustomCoords ? lng : defaultLng,
    useCoordsOnly: hasCustomCoords,
  });

  return NextResponse.json(schedule, {
    headers: {
      'Cache-Control': 'public, max-age=300, s-maxage=3600',
    },
  });
}
