import { getCurrentUser, unauthorized } from '../../_shared/auth';
import { errorResponse, json } from '../../_shared/http';
import type { ApiHandler } from '../../_shared/types';

export const onRequestGet: ApiHandler = async ({ request, env }) => {
  try {
    const user = await getCurrentUser(request, env);
    if (!user) return unauthorized();
    if (user.role !== 'ADMIN' && user.role !== 'SUPER_ADMIN') {
      return json({ error: 'Hanya Admin yang dapat melihat daftar petugas.' }, 403);
    }

    const result = await env.DB.prepare(
      `SELECT users.id, users.full_name AS name, users.email, users.department,
              users.job_title AS jobTitle
       FROM users
       LEFT JOIN user_role_assignments AS role_assignments
         ON role_assignments.user_id = users.id
       WHERE COALESCE(role_assignments.role,
         CASE users.role WHEN 'SUPPORT' THEN 'IT_GA' ELSE 'EMPLOYEE' END
       ) = 'IT_GA'
       ORDER BY users.department, users.full_name`,
    ).all<{
      id: string;
      name: string;
      email: string;
      department: string;
      jobTitle: string;
    }>();
    return json({ staff: result.results });
  } catch (error) {
    return errorResponse(error);
  }
};
