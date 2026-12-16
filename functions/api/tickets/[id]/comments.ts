import { getCurrentUser, unauthorized } from '../../../_shared/auth';
import { errorResponse, json, readJson, requireSameOrigin } from '../../../_shared/http';
import { canAccessTicket, getTicketRow, parseTicketData, persistTicketChange } from '../../../_shared/tickets';
import type { ApiHandler, TicketComment } from '../../../_shared/types';

export const onRequestPost: ApiHandler = async ({ request, env, params }) => {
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

    const row = await getTicketRow(env, params.id);
    if (!row || !canAccessTicket(user, row)) {
      return json({ error: 'Tiket tidak ditemukan.' }, 404);
    }

    const ticket = parseTicketData(row);
    const previousStatus = ticket.status;
    let nextStatus = previousStatus;
    let awaitingRole = ticket.awaitingRole;
    if (user.role === 'EMPLOYEE' && previousStatus === 'WAITING_FOR_USER') {
      nextStatus = awaitingRole === 'IT_GA' ? 'IN_PROGRESS' : 'UNDER_REVIEW';
      awaitingRole = undefined;
    }
    const comment: TicketComment = {
      id: crypto.randomUUID(),
      message,
      sender: user.name,
      senderRole: user.role,
      userId: user.id,
      createdAt: new Date().toISOString(),
    };
    const updatedTicket = await persistTicketChange(env, row, {
      ticket: {
        ...ticket,
        status: nextStatus,
        awaitingRole,
        comments: [...ticket.comments, comment],
      },
      actor: user,
      previousStatus,
      action: user.role === 'EMPLOYEE' && previousStatus === 'WAITING_FOR_USER'
        ? 'INFORMATION_PROVIDED'
        : 'COMMENT_ADDED',
      description: user.role === 'EMPLOYEE' && previousStatus === 'WAITING_FOR_USER'
        ? 'Karyawan memberikan informasi tambahan'
        : `${user.role === 'SUPER_ADMIN' ? 'Super Admin' : user.role === 'ADMIN' ? 'Admin' : user.role === 'IT_GA' ? 'IT/GA' : 'Karyawan'} menambahkan komentar`,
      expectedUpdatedAt: row.updated_at,
    });
    if (!updatedTicket) {
      return json({ error: 'Tiket baru saja berubah. Muat ulang lalu coba kembali.' }, 409);
    }
    return json({ ticket: updatedTicket });
  } catch (error) {
    return errorResponse(error);
  }
};
