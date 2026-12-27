import { onRequestGet as getSession } from './api/auth/me';
import { onRequestPost as login } from './api/auth/login';
import { onRequestPost as logout } from './api/auth/logout';
import { onRequestPost as register } from './api/auth/register';
import { onRequestGet as getTickets, onRequestPost as createTicket } from './api/tickets';
import { onRequestPost as createTicketComment } from './api/tickets/[id]/comments';
import { onRequestGet as downloadTicketAttachment } from './api/tickets/[id]/attachments/[attachmentId]';
import { onRequestPost as closeTicket } from './api/tickets/[id]/close';
import { onRequestPost as reviewTicket } from './api/tickets/[id]/review';
import { onRequestPost as workTicket } from './api/tickets/[id]/work';
import { onRequestGet as getStaff } from './api/staff';
import { onRequestGet as getUsers, onRequestPost as createUser } from './api/users';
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

    if (pathname === '/api/staff') {
      return request.method === 'GET'
        ? callHandler(getStaff, request, env)
        : methodNotAllowed('GET');
    }

    if (pathname === '/api/users') {
      if (request.method === 'GET') return callHandler(getUsers, request, env);
      if (request.method === 'POST') return callHandler(createUser, request, env);
      return methodNotAllowed('GET, POST');
    }

    const attachmentMatch = /^\/api\/tickets\/([^/]+)\/attachments\/([^/]+)$/.exec(pathname);
    if (attachmentMatch) {
      if (request.method !== 'GET') return methodNotAllowed('GET');
      try {
        return callHandler(downloadTicketAttachment, request, env, {
          id: decodeURIComponent(attachmentMatch[1]),
          attachmentId: decodeURIComponent(attachmentMatch[2]),
        });
      } catch {
        return json({ error: 'ID tiket atau lampiran tidak valid.' }, 400);
      }
    }

    const ticketActionMatch = /^\/api\/tickets\/([^/]+)\/(comments|review|work|close)$/.exec(pathname);
    if (ticketActionMatch) {
      if (request.method !== 'POST') return methodNotAllowed('POST');
      let ticketId: string;
      try {
        ticketId = decodeURIComponent(ticketActionMatch[1]);
      } catch {
        return json({ error: 'ID tiket tidak valid.' }, 400);
      }
      const params = { id: ticketId };
      switch (ticketActionMatch[2]) {
        case 'comments':
          return callHandler(createTicketComment, request, env, params);
        case 'review':
          return callHandler(reviewTicket, request, env, params);
        case 'work':
          return callHandler(workTicket, request, env, params);
        case 'close':
          return callHandler(closeTicket, request, env, params);
      }
      return notFound();
    }

    if (pathname.startsWith('/api/')) return notFound();
    return env.ASSETS.fetch(request);
  },
};
