import { json } from './http';
import type { Env, User, UserRow } from './types';

const SESSION_COOKIE = 'fixora_session';

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

export async function sha256(value: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
  return bytesToHex(new Uint8Array(digest));
}

export function publicUser(row: UserRow): User {
  return {
    id: row.id,
    employeeId: row.employee_id,
    email: row.email,
    name: row.full_name,
    department: row.department,
    jobTitle: row.job_title,
    phone: row.phone,
    role: row.role,
  };
}

function getCookie(request: Request, name: string): string | null {
  const cookieHeader = request.headers.get('Cookie');
  if (!cookieHeader) return null;

  for (const cookie of cookieHeader.split(';')) {
    const separator = cookie.indexOf('=');
    if (separator < 0 || cookie.slice(0, separator).trim() !== name) continue;
    return decodeURIComponent(cookie.slice(separator + 1).trim());
  }
  return null;
}

export async function getCurrentUser(request: Request, env: Env): Promise<User | null> {
  const token = getCookie(request, SESSION_COOKIE);
  if (!token) return null;

  const tokenHash = await sha256(token);
  const row = await env.DB.prepare(
    `SELECT users.id, users.employee_id, users.email, users.full_name,
           users.department, users.job_title, users.phone,
           COALESCE(role_assignments.role,
             CASE users.role WHEN 'SUPPORT' THEN 'IT_GA' ELSE 'EMPLOYEE' END
           ) AS role,
            users.password_salt, users.password_hash, users.password_iterations
     FROM sessions
     JOIN users ON users.id = sessions.user_id
    LEFT JOIN user_role_assignments AS role_assignments
      ON role_assignments.user_id = users.id
     WHERE sessions.token_hash = ? AND sessions.expires_at > ?`,
  )
    .bind(tokenHash, Date.now())
    .first<UserRow>();

  return row ? publicUser(row) : null;
}

export async function createSession(
  env: Env,
  userId: string,
  rememberMe: boolean,
): Promise<string> {
  const tokenBytes = crypto.getRandomValues(new Uint8Array(32));
  const token = bytesToHex(tokenBytes);
  const expiresAt = Date.now() + (rememberMe ? 30 : 1) * 24 * 60 * 60 * 1000;

  await env.DB.prepare(
    'INSERT INTO sessions (token_hash, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)',
  )
    .bind(await sha256(token), userId, expiresAt, new Date().toISOString())
    .run();

  return `${SESSION_COOKIE}=${encodeURIComponent(token)}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${Math.floor((expiresAt - Date.now()) / 1000)}`;
}

export async function deleteSession(request: Request, env: Env): Promise<void> {
  const token = getCookie(request, SESSION_COOKIE);
  if (!token) return;
  await env.DB.prepare('DELETE FROM sessions WHERE token_hash = ?')
    .bind(await sha256(token))
    .run();
}

export function expiredSessionCookie(): string {
  return `${SESSION_COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0`;
}

export function unauthorized(): Response {
  return json({ error: 'Sesi tidak valid atau telah berakhir. Silakan masuk kembali.' }, 401);
}
