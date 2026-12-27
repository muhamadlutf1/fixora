import { getCurrentUser, unauthorized } from '../../../../_shared/auth';
import { errorResponse, json } from '../../../../_shared/http';
import { canAccessTicket, getTicketRow, parseTicketData } from '../../../../_shared/tickets';
import type { ApiHandler } from '../../../../_shared/types';

const ALLOWED_CONTENT_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'application/pdf',
]);

function encodeFileName(fileName: string): string {
  return encodeURIComponent(fileName).replace(/['()*]/g, (character) =>
    `%${character.charCodeAt(0).toString(16).toUpperCase()}`,
  );
}

export const onRequestGet: ApiHandler = async ({ request, env, params }) => {
  try {
    const user = await getCurrentUser(request, env);
    if (!user) return unauthorized();

    const row = await getTicketRow(env, params.id);
    if (!row || !canAccessTicket(user, row)) {
      return json({ error: 'Tiket tidak ditemukan.' }, 404);
    }

    const ticket = parseTicketData(row);
    const attachment = ticket.attachments.find((item) => item.id === params.attachmentId);
    if (
      !attachment?.storageKey ||
      !attachment.storageKey.startsWith(`tickets/${row.id}/`)
    ) {
      return json({ error: 'Berkas lampiran tidak ditemukan.' }, 404);
    }

    const object = await env.ATTACHMENTS.get(attachment.storageKey);
    if (!object) return json({ error: 'Berkas lampiran tidak ditemukan di penyimpanan.' }, 404);

    const contentType = ALLOWED_CONTENT_TYPES.has(attachment.fileType)
      ? attachment.fileType
      : 'application/octet-stream';
    return new Response(object.body, {
      headers: {
        'Cache-Control': 'private, no-store',
        'Content-Disposition': `attachment; filename*=UTF-8''${encodeFileName(attachment.fileName)}`,
        'Content-Length': String(object.size),
        'Content-Type': contentType,
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch (error) {
    return errorResponse(error);
  }
};
