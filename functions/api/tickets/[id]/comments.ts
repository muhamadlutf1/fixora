import { getCurrentUser, unauthorized } from '../../../_shared/auth';
import { errorResponse, json, readJson, requireSameOrigin } from '../../../_shared/http';
import type { PagesFunction, TicketRow, User } from '../../../_shared/types';

interface TicketComment {
  id: string;
  message: string;
  sender: string;
  senderRole: 'EMPLOYEE' | 'SUPPORT';
  createdAt: string;
}

export const onRequestPost: PagesFunction = async ({ request, env, params }) => {
  const originError = requireSameOrigin(request);
  if (originError) return originError;

  try {
    const user = await getCurrentUser(request, env);
    if (!user) return unauthorized();
    const body = await readJson(request);
    const message = typeof body?.message === 'string' ? body.message.trim() : '';
    if (!message || message.length > 5_000) {
      return json({ error: 'Komentar wajib diisi dan maksimal 5.000 karakter.' }, 400);
    }

    const row = await env.DB.prepare(
      `SELECT id, ticket_number, requester_id, status, submitted_at, updated_at, data_json
       FROM tickets WHERE id = ? AND requester_id = ?`,
    )
      .bind(params.id, user.id)
      .first<TicketRow>();
    if (!row) return json({ error: 'Tiket tidak ditemukan.' }, 404);

    const ticket = JSON.parse(row.data_json) as Record<string, unknown>;
    const comment: TicketComment = {
      id: crypto.randomUUID(),
      message,
      sender: user.name,
      senderRole: 'EMPLOYEE',
      createdAt: new Date().toISOString(),
    };
    const updatedTicket = {
      ...ticket,
      updatedAt: comment.createdAt,
      comments: [...(Array.isArray(ticket.comments) ? ticket.comments : []), comment],
    };

    await env.DB.prepare(
      'UPDATE tickets SET updated_at = ?, data_json = ? WHERE id = ? AND requester_id = ?',
    )
      .bind(comment.createdAt, JSON.stringify(updatedTicket), params.id, user.id)
      .run();
    return json({ ticket: updatedTicket });
  } catch (error) {
    return errorResponse(error);
  }
};
