import { getCurrentUser, unauthorized } from '../../_shared/auth';
import { errorResponse, json, readJson, requireSameOrigin } from '../../_shared/http';
import { hashPassword } from '../../_shared/password';
import type { ApiHandler, UserRole } from '../../_shared/types';

interface ManagedUserRow {
  id: string;
  employeeId: string;
  email: string;
  name: string;
  department: string;
  jobTitle: string;
  phone: string;
  role: UserRole;
  createdAt: string;
}

function canManageUsers(role: UserRole): boolean {
  return role === 'ADMIN' || role === 'SUPER_ADMIN';
}

function isUserRole(value: unknown): value is UserRole {
  return value === 'EMPLOYEE' ||
    value === 'ADMIN' ||
    value === 'IT_GA' ||
    value === 'SUPER_ADMIN';
}

export const onRequestGet: ApiHandler = async ({ request, env }) => {
  try {
    const actor = await getCurrentUser(request, env);
    if (!actor) return unauthorized();
    if (!canManageUsers(actor.role)) {
      return json({ error: 'Hanya Admin dan Super Admin yang dapat mengelola pengguna.' }, 403);
    }

    const result = await env.DB.prepare(
      `SELECT users.id, users.employee_id AS employeeId, users.email,
              users.full_name AS name, users.department,
              users.job_title AS jobTitle, users.phone,
              COALESCE(role_assignments.role,
                CASE users.role WHEN 'SUPPORT' THEN 'IT_GA' ELSE 'EMPLOYEE' END
              ) AS role,
              users.created_at AS createdAt
       FROM users
       LEFT JOIN user_role_assignments AS role_assignments
         ON role_assignments.user_id = users.id
       ORDER BY users.created_at DESC`,
    ).all<ManagedUserRow>();

    return json({ users: result.results });
  } catch (error) {
    return errorResponse(error);
  }
};

export const onRequestPost: ApiHandler = async ({ request, env }) => {
  const originError = requireSameOrigin(request);
  if (originError) return originError;

  try {
    const actor = await getCurrentUser(request, env);
    if (!actor) return unauthorized();
    if (!canManageUsers(actor.role)) {
      return json({ error: 'Hanya Admin dan Super Admin yang dapat membuat pengguna.' }, 403);
    }

    const body = await readJson(request);
    const fullName = typeof body?.fullName === 'string' ? body.fullName.trim() : '';
    const employeeId = typeof body?.employeeId === 'string' ? body.employeeId.trim() : '';
    const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
    const department = typeof body?.department === 'string' ? body.department.trim() : '';
    const jobTitle = typeof body?.jobTitle === 'string' ? body.jobTitle.trim() : '';
    const phone = typeof body?.phone === 'string' ? body.phone.trim() : '';
    const password = typeof body?.password === 'string' ? body.password : '';
    const requestedRole = body?.role;

    if (!isUserRole(requestedRole)) {
      return json({ error: 'Role pengguna tidak valid.' }, 400);
    }
    if (actor.role === 'ADMIN' && requestedRole === 'SUPER_ADMIN') {
      return json({ error: 'Hanya Super Admin yang dapat membuat akun Super Admin.' }, 403);
    }

    const allowedDomains = (env.FIXORA_ALLOWED_EMAIL_DOMAINS ?? '')
      .split(',')
      .map((domain) => domain.trim().toLowerCase().replace(/^@/, ''))
      .filter(Boolean);
    const emailDomain = email.split('@').at(-1);
    if (allowedDomains.length === 0) {
      return json({ error: 'Domain email perusahaan belum dikonfigurasi.' }, 503);
    }
    if (!emailDomain || !allowedDomains.includes(emailDomain)) {
      return json({ error: 'Gunakan email dari domain perusahaan yang diizinkan.' }, 400);
    }

    if (
      !fullName || fullName.length > 160 ||
      !employeeId || employeeId.length > 80 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 ||
      !department || department.length > 120 ||
      !jobTitle || jobTitle.length > 120 ||
      !phone || phone.length > 40 ||
      password.length < 8 || password.length > 128 ||
      typeof body?.passwordConfirmation !== 'string' ||
      body.passwordConfirmation !== password ||
      body?.acceptedTerms !== true
    ) {
      return json(
        { error: 'Periksa kembali data pengguna. Password minimal 8 karakter dan konfirmasi persetujuan wajib dicentang.' },
        400,
      );
    }
    const passwordData = await hashPassword(password);
    const userId = crypto.randomUUID();
    const createdAt = new Date().toISOString();
    const statements = [
      env.DB.prepare(
        `INSERT INTO users (
          id, employee_id, email, full_name, department, job_title, phone,
          password_salt, password_hash, password_iterations, role,
          accepted_terms_at, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'EMPLOYEE', ?, ?)`,
      ).bind(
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
        createdAt,
      ),
    ];

    if (requestedRole !== 'EMPLOYEE') {
      statements.push(
        env.DB.prepare(
          `INSERT INTO user_role_assignments (user_id, role, assigned_by, assigned_at)
           VALUES (?, ?, ?, ?)`,
        ).bind(userId, requestedRole, actor.id, createdAt),
      );
    }

    const results = await env.DB.batch(statements);
    if (results.some((result) => !result.success || result.meta?.changes !== 1)) {
      throw new Error('User creation batch did not complete successfully.');
    }

    return json({
      user: {
        id: userId,
        employeeId,
        email,
        name: fullName,
        department,
        jobTitle,
        phone,
        role: requestedRole,
        createdAt,
      },
    }, 201);
  } catch (error) {
    if (error instanceof Error && /UNIQUE constraint failed/i.test(error.message)) {
      return json({ error: 'Email atau nomor induk karyawan sudah terdaftar.' }, 409);
    }
    return errorResponse(error);
  }
};
