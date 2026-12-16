import { createSession, publicUser } from '../../_shared/auth';
import { errorResponse, json, readJson, requireSameOrigin } from '../../_shared/http';
import { verifyPassword } from '../../_shared/password';
import type { ApiHandler, UserRow } from '../../_shared/types';

export const onRequestPost: ApiHandler = async ({ request, env }) => {
  const originError = requireSameOrigin(request);
  if (originError) return originError;

  const body = await readJson(request);
  const identifier = typeof body?.identifier === 'string' ? body.identifier.trim() : '';
  const password = typeof body?.password === 'string' ? body.password : '';
  if (!identifier || !password) {
    return json({ error: 'Masukkan email/NIK dan kata sandi.' }, 400);
  }

  try {
    const user = await env.DB.prepare(
      `SELECT id, employee_id, email, full_name, department, job_title, phone,
              password_salt, password_hash, password_iterations,
              COALESCE(role_assignments.role,
                CASE users.role WHEN 'SUPPORT' THEN 'IT_GA' ELSE 'EMPLOYEE' END
              ) AS role
       FROM users
       LEFT JOIN user_role_assignments AS role_assignments ON role_assignments.user_id = users.id
       WHERE email = ? COLLATE NOCASE OR employee_id = ? COLLATE NOCASE`,
    )
      .bind(identifier, identifier)
      .first<UserRow>();

    const passwordMatches = user
      ? await verifyPassword(
          password,
          user.password_salt,
          user.password_hash,
          user.password_iterations,
        )
      : false;
    if (!user || !passwordMatches) {
      return json({ error: 'Email/NIK atau kata sandi tidak valid.' }, 401);
    }

    const cookie = await createSession(env, user.id, body?.rememberMe === true);
    return json({ user: publicUser(user) }, 200, { 'Set-Cookie': cookie });
  } catch (error) {
    return errorResponse(error);
  }
};
