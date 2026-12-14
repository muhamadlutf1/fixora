import { onRequestGet as getSession } from './api/auth/me';
import { onRequestPost as login } from './api/auth/login';
import { onRequestPost as logout } from './api/auth/logout';
import { onRequestPost as register } from './api/auth/register';
import { onRequestGet as getTickets, onRequestPost as createTicket } from './api/tickets';
import { onRequestPost as createTicketComment } from './api/tickets/[id]/comments';
import { json } from './_shared/http';
import type { ApiHandler, Env } from './_shared/types';

function methodNotAllowed(allowed: string): Response {
  return json({ error: 'Metode HTTP tidak diizinkan.' }, 405, { Allow: allowed });
}

function notFound(): Response {
  return json({ error: 'Endpoint API tidak ditemukan.' }, 404);
}

async function callHandler(
  handler: ApiHandler,
  request: Request,
  env: Env,
  params: Record<string, string> = {},
): Promise<Response> {
  return handler({ request, env, params });
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const { pathname } = new URL(request.url);

    if (pathname === '/api/auth/me') {
      return request.method === 'GET'
        ? callHandler(getSession, request, env)
        : methodNotAllowed('GET');
    }
    if (pathname === '/api/auth/login') {
      return request.method === 'POST'
        ? callHandler(login, request, env)
        : methodNotAllowed('POST');
    }
    if (pathname === '/api/auth/register') {
      return request.method === 'POST'
        ? callHandler(register, request, env)
        : methodNotAllowed('POST');
    }
    if (pathname === '/api/auth/logout') {
      return request.method === 'POST'
        ? callHandler(logout, request, env)
        : methodNotAllowed('POST');
    }
    if (pathname === '/api/tickets') {
      if (request.method === 'GET') return callHandler(getTickets, request, env);
      if (request.method === 'POST') return callHandler(createTicket, request, env);
      return methodNotAllowed('GET, POST');
    }

    const commentMatch = /^\/api\/tickets\/([^/]+)\/comments$/.exec(pathname);
    if (commentMatch) {
      if (request.method !== 'POST') return methodNotAllowed('POST');
      let ticketId: string;
      try {
        ticketId = decodeURIComponent(commentMatch[1]);
      } catch {
        return json({ error: 'ID tiket tidak valid.' }, 400);
      }
      return callHandler(createTicketComment, request, env, { id: ticketId });
    }

    if (pathname.startsWith('/api/')) return notFound();
    return env.ASSETS.fetch(request);
  },
};
