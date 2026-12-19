import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { createAdminClient, requireAdminAccess } from '@/lib/supabase/admin';
import { buildStudentInternalEmail } from '@/lib/auth/domain';

const rowSchema = z.object({
  nis: z.string().trim().min(2).max(40),
  nama_lengkap: z.string().trim().min(2).max(120),
  nama_kelas: z.string().trim().min(1).max(40).optional(),
  kelas_id: z.string().uuid().optional(),
  password: z.string().min(6).max(128),
});

const importSchema = z.object({
  rows: z.array(rowSchema).min(1).max(500),
});

export async function POST(request: NextRequest) {
  const access = await requireAdminAccess();
  if (!access.ok) {
    return NextResponse.json({ error: access.error }, { status: access.status });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Payload JSON tidak valid.' }, { status: 400 });
  }

  const parsed = importSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Format data import tidak valid.' },
      { status: 400 }
    );
  }

  const adminClient = createAdminClient();
  const { data: kelasList } = await adminClient.from('kelas').select('id, nama_kelas');
  const kelasByName = new Map(
    (kelasList ?? []).map((k) => [k.nama_kelas.trim().toLowerCase(), k.id])
  );

  let inserted = 0;
  let skipped = 0;
  const errors: string[] = [];

  for (const row of parsed.data.rows) {
    const email = buildStudentInternalEmail(row.nis);
    let resolvedKelasId: string | null = row.kelas_id ?? null;

    if (!resolvedKelasId && row.nama_kelas) {
      resolvedKelasId = kelasByName.get(row.nama_kelas.trim().toLowerCase()) ?? null;
    }

    const { data: created, error: createError } = await adminClient.auth.admin.createUser({
      email,
      password: row.password,
      email_confirm: true,
      app_metadata: { role: 'siswa' },
      user_metadata: {
        nama_lengkap: row.nama_lengkap,
        nis_nip: row.nis,
      },
    });

    if (createError || !created.user) {
      skipped += 1;
      errors.push(`${row.nis} (${row.nama_lengkap}): ${createError?.message ?? 'gagal'}`);
      continue;
    }

    const { error: profileError } = await adminClient.from('profiles').upsert(
      {
        id: created.user.id,
        nis_nip: row.nis,
        nama_lengkap: row.nama_lengkap,
        email,
        role: 'siswa',
        kelas_id: resolvedKelasId,
        is_active: true,
      },
      { onConflict: 'id' }
    );

    if (profileError) {
      await adminClient.auth.admin.deleteUser(created.user.id);
      skipped += 1;
      errors.push(`${row.nis}: ${profileError.message}`);
      continue;
    }

    inserted += 1;
  }

  return NextResponse.json({
    ok: true,
    inserted,
    skipped,
    errors: errors.slice(0, 20),
  });
}
