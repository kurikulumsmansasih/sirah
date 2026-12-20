import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { createAdminClient, requireAdminAccess } from '@/lib/supabase/admin';
import { SUPABASE_COLUMNS } from '@/lib/supabase/columns';
import { buildStudentInternalEmail, getStaffEmailDomain } from '@/lib/auth/domain';

const createUserSchema = z.object({
  nis_nip: z.string().trim().min(2, 'NIS/NIP minimal 2 karakter.').max(40),
  nama_lengkap: z.string().trim().min(2, 'Nama minimal 2 karakter.').max(120),
  email: z.string().trim().email().optional().or(z.literal('')),
  password: z.string().min(6, 'Password minimal 6 karakter.').max(128),
  role: z.enum(['siswa', 'walikelas', 'admin']).default('siswa'),
  kelas_id: z.string().uuid().nullable().optional(),
});

const patchUserSchema = z.object({
  id: z.string().uuid(),
  nama_lengkap: z.string().trim().min(2).max(120).optional(),
  nis_nip: z.string().trim().min(2).max(40).optional(),
  kelas_id: z.string().uuid().nullable().optional(),
  is_active: z.boolean().optional(),
  new_password: z.string().min(6).max(128).optional(),
});

const deleteUserSchema = z.object({
  id: z.string().uuid(),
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

  const parsed = createUserSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Data pengguna tidak valid.' },
      { status: 400 }
    );
  }

  const { nis_nip, nama_lengkap, email, password, role, kelas_id } = parsed.data;
  const resolvedEmail =
    email && email.length > 0
      ? email.toLowerCase()
      : role === 'siswa'
      ? buildStudentInternalEmail(nis_nip)
      : `${nis_nip.toLowerCase().replace(/[^a-z0-9._-]/g, '')}@${getStaffEmailDomain()}`;

  const adminClient = createAdminClient();
  const { data: created, error: createError } = await adminClient.auth.admin.createUser({
    email: resolvedEmail,
    password,
    email_confirm: true,
    app_metadata: { role },
    user_metadata: { nama_lengkap, nis_nip },
  });

  if (createError || !created.user) {
    return NextResponse.json(
      { error: createError?.message ?? 'Gagal membuat akun pengguna.' },
      { status: 400 }
    );
  }

  const { data: profile, error: profileError } = await adminClient
    .from('profiles')
    .upsert(
      {
        id: created.user.id,
        nis_nip,
        nama_lengkap,
        email: resolvedEmail,
        role,
        kelas_id: kelas_id ?? null,
        is_active: true,
      },
      { onConflict: 'id' }
    )
    .select(SUPABASE_COLUMNS.profileAdminSiswa)
    .single();

  if (profileError) {
    await adminClient.auth.admin.deleteUser(created.user.id);
    return NextResponse.json(
      { error: `Gagal menyimpan profil: ${profileError.message}` },
      { status: 400 }
    );
  }

  return NextResponse.json({ ok: true, profile });
}

export async function PATCH(request: NextRequest) {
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

  const parsed = patchUserSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Data pembaruan tidak valid.' },
      { status: 400 }
    );
  }

  const { id, nama_lengkap, nis_nip, kelas_id, is_active, new_password } = parsed.data;
  const adminClient = createAdminClient();

  if (new_password) {
    const { error: pwErr } = await adminClient.auth.admin.updateUserById(id, {
      password: new_password,
    });
    if (pwErr) {
      return NextResponse.json(
        { error: `Gagal reset password: ${pwErr.message}` },
        { status: 400 }
      );
    }
  }

  const updates: Record<string, unknown> = {};
  if (nama_lengkap !== undefined) updates.nama_lengkap = nama_lengkap;
  if (nis_nip !== undefined) updates.nis_nip = nis_nip;
  if (kelas_id !== undefined) updates.kelas_id = kelas_id;
  if (is_active !== undefined) updates.is_active = is_active;

  if (Object.keys(updates).length > 0) {
    const { data: updatedProfile, error: updateErr } = await adminClient
      .from('profiles')
      .update(updates)
      .eq('id', id)
      .select('*, kelas:kelas_id(id, nama_kelas, tingkat)')
      .single();

    if (updateErr) {
      return NextResponse.json(
        { error: `Gagal memperbarui profil: ${updateErr.message}` },
        { status: 400 }
      );
    }

    return NextResponse.json({ ok: true, profile: updatedProfile });
  }

  return NextResponse.json({ ok: true });
}

export async function DELETE(request: NextRequest) {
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

  const parsed = deleteUserSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'ID pengguna tidak valid.' }, { status: 400 });
  }

  if (parsed.data.id === access.user.id) {
    return NextResponse.json(
      { error: 'Tidak dapat menghapus akun admin yang sedang login.' },
      { status: 400 }
    );
  }

  const adminClient = createAdminClient();
  const { error } = await adminClient.auth.admin.deleteUser(parsed.data.id);

  if (error) {
    return NextResponse.json(
      { error: `Gagal menghapus akun: ${error.message}` },
      { status: 400 }
    );
  }

  return NextResponse.json({ ok: true });
}
