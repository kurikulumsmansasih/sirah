import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';

const requestSchema = z.object({
  path: z
    .string()
    .trim()
    .min(5)
    .max(300)
    .refine((val) => !val.includes('..') && val.includes('/'), 'Path file tidak valid.'),
});

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Payload tidak valid.' }, { status: 400 });
  }

  const parsed = requestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Path file tidak valid.' }, { status: 400 });
  }

  const filePath = parsed.data.path;
  const ownerId = filePath.split('/')[0];

  const { data: caller } = await supabase
    .from('profiles')
    .select('id, role, kelas_id, is_active')
    .eq('id', user.id)
    .maybeSingle();

  if (!caller || caller.is_active === false) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  if (caller.role === 'siswa' && ownerId !== user.id) {
    return NextResponse.json({ error: 'Akses ditolak.' }, { status: 403 });
  }

  if (caller.role === 'walikelas') {
    const { data: student } = await supabase
      .from('profiles')
      .select('id, kelas_id, kelas:kelas_id(wali_kelas_id)')
      .eq('id', ownerId)
      .maybeSingle();

    const kelasData = student?.kelas as unknown as { wali_kelas_id?: string | null } | null;
    const isMyStudent =
      Boolean(student) &&
      (kelasData?.wali_kelas_id === user.id ||
        (Boolean(caller.kelas_id) && student?.kelas_id === caller.kelas_id));

    if (!isMyStudent) {
      return NextResponse.json({ error: 'Bukan siswa kelas binaan Anda.' }, { status: 403 });
    }
  }

  const { data: signed, error: signError } = await supabase.storage
    .from('kultum-bukti')
    .createSignedUrl(filePath, 300);

  if (signError || !signed?.signedUrl) {
    return NextResponse.json(
      { error: 'Gagal membuat tautan foto bukti.' },
      { status: 404 }
    );
  }

  return NextResponse.json({ signedUrl: signed.signedUrl });
}
