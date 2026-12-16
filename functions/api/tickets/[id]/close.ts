import { getCurrentUser, unauthorized } from '../../../_shared/auth';
import { errorResponse, json, requireSameOrigin } from '../../../_shared/http';
import {
  getTicketRow,
  parseTicketData,
  persistTicketChange,
} from '../../../_shared/tickets';
import type { ApiHandler } from '../../../_shared/types';

export const onRequestPost: ApiHandler = async ({ request, env, params }) => {
  const originError = requireSameOrigin(request);
  if (originError) return originError;

  try {
    const user = await getCurrentUser(request, env);
    if (!user) return unauthorized();
    if (user.role !== 'EMPLOYEE' && user.role !== 'SUPER_ADMIN') {
      return json({ error: 'Hanya karyawan yang mengajukan tiket dapat menutupnya.' }, 403);
    }

    const row = await getTicketRow(env, params.id);
    if (!row || (user.role !== 'SUPER_ADMIN' && row.requester_id !== user.id)) {
      return json({ error: 'Tiket tidak ditemukan.' }, 404);
    }
    const ticket = parseTicketData(row);
    if (ticket.status !== 'RESOLVED') {
      return json({ error: 'Hanya tiket yang sudah selesai dikerjakan dapat ditutup.' }, 409);
    }

    const savedTicket = await persistTicketChange(env, row, {
      ticket: { ...ticket, status: 'CLOSED', closedBy: user.id },
      actor: user,
      previousStatus: ticket.status,
      action: 'TICKET_CLOSED',
      description: 'Karyawan menutup tiket yang telah selesai',
      expectedUpdatedAt: row.updated_at,
    });
    if (!savedTicket) {
      return json({ error: 'Tiket baru saja berubah. Muat ulang lalu coba kembali.' }, 409);
    }
    return json({ ticket: savedTicket });
  } catch (error) {
    return errorResponse(error);
  }
};
