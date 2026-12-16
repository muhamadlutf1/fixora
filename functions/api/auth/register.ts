import { createSession, publicUser } from '../../_shared/auth';
import { errorResponse, json, readJson, requireSameOrigin } from '../../_shared/http';
import { hashPassword } from '../../_shared/password';
import type { ApiHandler, UserRow } from '../../_shared/types';

export const onRequestPost: ApiHandler = async ({ request, env }) => {
  const originError = requireSameOrigin(request);
  if (originError) return originError;

  const body = await readJson(request);
  const fullName = typeof body?.fullName === 'string' ? body.fullName.trim() : '';
  const employeeId = typeof body?.employeeId === 'string' ? body.employeeId.trim() : '';
  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
  const department = typeof body?.department === 'string' ? body.department.trim() : '';
  const jobTitle = typeof body?.jobTitle === 'string' ? body.jobTitle.trim() : '';
  const phone = typeof body?.phone === 'string' ? body.phone.trim() : '';
  const password = typeof body?.password === 'string' ? body.password : '';

  const allowedDomains = (env.FIXORA_ALLOWED_EMAIL_DOMAINS ?? '')
    .split(',')
    .map((domain) => domain.trim().toLowerCase().replace(/^@/, ''))
    .filter(Boolean);
  if (allowedDomains.length === 0) {
    return json(
      { error: 'Pendaftaran belum diaktifkan. Konfigurasikan domain email perusahaan terlebih dahulu.' },
      503,
    );
  }
  const emailDomain = email.split('@').at(-1);
  if (!emailDomain || !allowedDomains.includes(emailDomain)) {
    return json({ error: 'Gunakan email dari domain perusahaan yang diizinkan.' }, 403);
  }

  if (
    !fullName || !employeeId || !department || !jobTitle || !phone ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 8 ||
    password.length > 128 || body?.acceptedTerms !== true
  ) {
    return json({ error: 'Periksa kembali data pendaftaran. Kata sandi minimal 8 karakter dan persetujuan wajib dicentang.' }, 400);
  }

  try {
    const passwordData = await hashPassword(password);
    const userId = crypto.randomUUID();
    await env.DB.prepare(
      `INSERT INTO users (
        id, employee_id, email, full_name, department, job_title, phone,
        password_salt, password_hash, password_iterations, role,
        accepted_terms_at, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'EMPLOYEE', ?, ?)`,
    )
      .bind(
        userId,
        employeeId,
        email,
        fullName,
        department,
        jobTitle,
        phone,
        passwordData.salt,
        passwordData.hash,
        passwordData.iterations,
        Date.now(),
        new Date().toISOString(),
      )
      .run();

    const userRow = await env.DB.prepare(
      `SELECT id, employee_id, email, full_name, department, job_title, phone,
              'EMPLOYEE' AS role, password_salt, password_hash, password_iterations
       FROM users WHERE id = ?`,
    )
      .bind(userId)
      .first<UserRow>();
    if (!userRow) throw new Error('Registered user was not returned by D1.');

    const cookie = await createSession(env, userId, false);
    return json({ user: publicUser(userRow) }, 201, { 'Set-Cookie': cookie });
  } catch (error) {
    if (error instanceof Error && /UNIQUE constraint failed/i.test(error.message)) {
      return json({ error: 'Email atau nomor induk karyawan sudah terdaftar.' }, 409);
    }
    return errorResponse(error);
  }
};
