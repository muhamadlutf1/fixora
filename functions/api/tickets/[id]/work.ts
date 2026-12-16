import { getCurrentUser, unauthorized } from '../../../_shared/auth';
import { errorResponse, json, readJson, requireSameOrigin } from '../../../_shared/http';
import {
  canAccessTicket,
  getTicketRow,
  parseTicketData,
  persistTicketChange,
} from '../../../_shared/tickets';
import type { ApiHandler, TicketComment } from '../../../_shared/types';

function makeComment(userId: string, sender: string, message: string): TicketComment {
  return {
    id: crypto.randomUUID(),
    message,
    sender,
    senderRole: 'IT_GA',
    userId,
    createdAt: new Date().toISOString(),
  };
}

export const onRequestPost: ApiHandler = async ({ request, env, params }) => {
  const originError = requireSameOrigin(request);
  if (originError) return originError;

  try {
    const user = await getCurrentUser(request, env);
    if (!user) return unauthorized();
    if (user.role !== 'IT_GA' && user.role !== 'SUPER_ADMIN') {
      return json({ error: 'Hanya IT/GA yang dapat memperbarui pengerjaan tiket.' }, 403);
    }

    const row = await getTicketRow(env, params.id);
    if (!row || !canAccessTicket(user, row)) {
      return json({ error: 'Tiket tidak ditemukan.' }, 404);
    }
    const ticket = parseTicketData(row);
    const body = await readJson(request);
    const previousStatus = ticket.status;
    const action = body?.action;
    let updatedTicket = { ...ticket };
    let actionName: string;
    let description: string;
    let commentMessage: string | undefined;

    if (action === 'accept') {
      if (previousStatus !== 'FORWARDED_TO_IT_GA') {
        return json({ error: 'Hanya tiket yang diteruskan Admin dapat diterima.' }, 409);
      }
      updatedTicket.status = 'IN_PROGRESS';
      actionName = 'WORK_ACCEPTED';
      description = 'IT/GA menerima tiket dan mulai mengerjakan';
    } else if (action === 'request_information') {
      if (previousStatus !== 'IN_PROGRESS') {
        return json({ error: 'Informasi hanya dapat diminta saat tiket sedang dikerjakan.' }, 409);
      }
      const message = typeof body?.message === 'string' ? body.message.trim() : '';
      if (!message || message.length > 5_000) {
        return json({ error: 'Pertanyaan wajib diisi dan maksimal 5.000 karakter.' }, 400);
      }
      updatedTicket.status = 'WAITING_FOR_USER';
      updatedTicket.awaitingRole = 'IT_GA';
      actionName = 'INFORMATION_REQUESTED';
      description = 'IT/GA meminta informasi tambahan dari karyawan';
      commentMessage = message;
    } else if (action === 'resolve') {
      if (previousStatus !== 'IN_PROGRESS') {
        return json({ error: 'Tiket harus sedang dikerjakan sebelum ditandai selesai.' }, 409);
      }
      const resolution = typeof body?.resolution === 'string' ? body.resolution.trim() : '';
      if (!resolution || resolution.length > 5_000) {
        return json({ error: 'Catatan penyelesaian wajib diisi dan maksimal 5.000 karakter.' }, 400);
      }
      updatedTicket.status = 'RESOLVED';
      updatedTicket.resolvedBy = user.id;
      actionName = 'WORK_RESOLVED';
      description = `IT/GA menyelesaikan pekerjaan: ${resolution}`;
      commentMessage = `Pekerjaan selesai. Catatan: ${resolution}`;
    } else {
      return json({ error: 'Tindakan pengerjaan tidak dikenal.' }, 400);
    }

    if (commentMessage) {
      updatedTicket.comments = [
        ...ticket.comments,
        makeComment(user.id, user.name, commentMessage),
      ];
    }

    const savedTicket = await persistTicketChange(env, row, {
      ticket: updatedTicket,
      actor: user,
      previousStatus,
      action: actionName,
      description,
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
