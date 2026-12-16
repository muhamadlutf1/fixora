import { getCurrentUser, unauthorized } from '../../../_shared/auth';
import { errorResponse, json, readJson, requireSameOrigin } from '../../../_shared/http';
import {
  getTicketRow,
  parseTicketData,
  persistTicketChange,
} from '../../../_shared/tickets';
import type { ApiHandler, TicketComment, UserRole } from '../../../_shared/types';

const STAFF_ROLE_SQL = `COALESCE(role_assignments.role,
  CASE users.role WHEN 'SUPPORT' THEN 'IT_GA' ELSE 'EMPLOYEE' END)`;

function makeComment(
  user: { id: string; name: string; role: UserRole },
  message: string,
): TicketComment {
  return {
    id: crypto.randomUUID(),
    message,
    sender: user.name,
    senderRole: user.role,
    userId: user.id,
    createdAt: new Date().toISOString(),
  };
}

export const onRequestPost: ApiHandler = async ({ request, env, params }) => {
  const originError = requireSameOrigin(request);
  if (originError) return originError;

  try {
    const user = await getCurrentUser(request, env);
    if (!user) return unauthorized();
    if (user.role !== 'ADMIN' && user.role !== 'SUPER_ADMIN') {
      return json({ error: 'Hanya Admin yang dapat meninjau tiket.' }, 403);
    }

    const row = await getTicketRow(env, params.id);
    if (!row) return json({ error: 'Tiket tidak ditemukan.' }, 404);
    const ticket = parseTicketData(row);
    const body = await readJson(request);
    const action = body?.action;
    const previousStatus = ticket.status;
    let updatedTicket = { ...ticket };
    let actionName: string;
    let description: string;
    let commentMessage: string | undefined;

    if (action === 'start_review') {
      if (previousStatus !== 'SUBMITTED') {
        return json({ error: 'Hanya tiket yang baru diajukan dapat mulai ditinjau.' }, 409);
      }
      updatedTicket.status = 'UNDER_REVIEW';
      updatedTicket.reviewedBy = user.id;
      actionName = 'REVIEW_STARTED';
      description = 'Admin mulai meninjau pengajuan';
    } else if (action === 'request_information') {
      if (!['SUBMITTED', 'UNDER_REVIEW'].includes(previousStatus)) {
        return json({ error: 'Informasi hanya dapat diminta saat tahap review.' }, 409);
      }
      const message = typeof body?.message === 'string' ? body.message.trim() : '';
      if (!message || message.length > 5_000) {
        return json({ error: 'Pertanyaan wajib diisi dan maksimal 5.000 karakter.' }, 400);
      }
      updatedTicket.status = 'WAITING_FOR_USER';
      updatedTicket.awaitingRole = 'ADMIN';
      updatedTicket.reviewedBy = user.id;
      actionName = 'INFORMATION_REQUESTED';
      description = 'Admin meminta informasi tambahan dari karyawan';
      commentMessage = message;
    } else if (action === 'approve') {
      if (previousStatus !== 'UNDER_REVIEW') {
        return json({ error: 'Tiket harus sedang ditinjau sebelum disetujui.' }, 409);
      }
      updatedTicket.status = 'APPROVED';
      updatedTicket.approvedBy = user.id;
      actionName = 'APPROVED';
      description = 'Admin menyetujui pengajuan';
    } else if (action === 'reject') {
      if (!['SUBMITTED', 'UNDER_REVIEW'].includes(previousStatus)) {
        return json({ error: 'Tiket tidak dapat ditolak pada tahap ini.' }, 409);
      }
      const reason = typeof body?.reason === 'string' ? body.reason.trim() : '';
      if (!reason || reason.length > 5_000) {
        return json({ error: 'Alasan penolakan wajib diisi dan maksimal 5.000 karakter.' }, 400);
      }
      updatedTicket.status = 'REJECTED';
      updatedTicket.reviewedBy = user.id;
      actionName = 'REJECTED';
      description = `Admin menolak pengajuan: ${reason}`;
      commentMessage = `Pengajuan ditolak. Alasan: ${reason}`;
    } else if (action === 'forward') {
      if (previousStatus !== 'APPROVED') {
        return json({ error: 'Hanya tiket yang disetujui dapat diteruskan ke IT/GA.' }, 409);
      }

      const assignedTo = typeof body?.assignedTo === 'string' ? body.assignedTo.trim() : '';
      const assignedTeam = typeof body?.assignedTeam === 'string' ? body.assignedTeam.trim() : '';
      if (Boolean(assignedTo) === Boolean(assignedTeam)) {
        return json({ error: 'Pilih satu petugas IT/GA atau satu tim IT/GA.' }, 400);
      }

      if (assignedTo) {
        const assignee = await env.DB.prepare(
          `SELECT users.id FROM users
           LEFT JOIN user_role_assignments AS role_assignments
             ON role_assignments.user_id = users.id
           WHERE users.id = ? AND ${STAFF_ROLE_SQL} = 'IT_GA'`,
        )
          .bind(assignedTo)
          .first<{ id: string }>();
        if (!assignee) {
          return json({ error: 'Petugas yang dipilih bukan anggota IT/GA.' }, 400);
        }
        updatedTicket.assignedTo = assignee.id;
        updatedTicket.assignedTeam = undefined;
      } else {
        const team = await env.DB.prepare(
          `SELECT 1 AS available FROM users
           LEFT JOIN user_role_assignments AS role_assignments
             ON role_assignments.user_id = users.id
           WHERE ${STAFF_ROLE_SQL} = 'IT_GA' AND users.department = ? LIMIT 1`,
        )
          .bind(assignedTeam)
          .first<{ available: number }>();
        if (!team) {
          return json({ error: 'Tim tersebut belum memiliki anggota IT/GA.' }, 400);
        }
        updatedTicket.assignedTeam = assignedTeam;
        updatedTicket.assignedTo = undefined;
      }

      updatedTicket.status = 'FORWARDED_TO_IT_GA';
      updatedTicket.forwardedBy = user.id;
      actionName = 'FORWARDED_TO_IT_GA';
      description = 'Admin meneruskan tiket ke IT/GA';
    } else {
      return json({ error: 'Tindakan review tidak dikenal.' }, 400);
    }

    if (commentMessage) {
      updatedTicket.comments = [
        ...ticket.comments,
        makeComment(user, commentMessage),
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
