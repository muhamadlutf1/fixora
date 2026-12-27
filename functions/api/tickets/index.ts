import { getCurrentUser, unauthorized } from '../../_shared/auth';
import { errorResponse, isRecord, json, readJson, requireSameOrigin } from '../../_shared/http';
import type { ApiHandler, Env, TicketAttachment, User } from '../../_shared/types';
import { listTicketsForUser, parseTicketData } from '../../_shared/tickets';

const MAX_ATTACHMENT_SIZE = 10 * 1024 * 1024;
const MAX_ATTACHMENTS = 10;
const MAX_TOTAL_ATTACHMENT_SIZE = 30 * 1024 * 1024;
const CONTENT_TYPES_BY_EXTENSION: Record<string, string> = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  pdf: 'application/pdf',
};

interface TicketInput {
  subject: string;
  description: string;
  type: 'IT_SUPPORT' | 'GENERAL_AFFAIRS';
  category: string;
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
  requestDetails?: Record<string, unknown>;
}

function parseTicketInput(body: Record<string, unknown> | null): TicketInput | null {
  if (
    !body ||
    typeof body.subject !== 'string' ||
    !body.subject.trim() ||
    body.subject.length > 160 ||
    typeof body.description !== 'string' ||
    !body.description.trim() ||
    body.description.length > 20_000 ||
    (body.type !== 'IT_SUPPORT' && body.type !== 'GENERAL_AFFAIRS') ||
    typeof body.category !== 'string' ||
    !body.category.trim() ||
    !['LOW', 'MEDIUM', 'HIGH', 'URGENT'].includes(String(body.priority)) ||
    (body.requestDetails !== undefined && !isRecord(body.requestDetails)) ||
    (body.attachments !== undefined &&
      (!Array.isArray(body.attachments) || body.attachments.length > 0))
  ) {
    return null;
  }

  return {
    subject: body.subject.trim(),
    description: body.description.trim(),
    type: body.type,
    category: body.category.trim(),
    priority: body.priority as TicketInput['priority'],
    requestDetails: isRecord(body.requestDetails) ? body.requestDetails : undefined,
  };
}

async function readTicketSubmission(
  request: Request,
): Promise<{ body: Record<string, unknown>; files: File[] } | null> {
  if (!request.headers.get('Content-Type')?.toLowerCase().startsWith('multipart/form-data')) {
    const body = await readJson(request);
    return body ? { body, files: [] } : null;
  }

  try {
    const form = await request.formData();
    const ticketField = form.get('ticket');
    if (typeof ticketField !== 'string') return null;

    let body: unknown;
    try {
      body = JSON.parse(ticketField);
    } catch {
      return null;
    }
    if (!isRecord(body)) return null;

    const files: File[] = [];
    for (const entry of form.getAll('attachments')) {
      if (typeof entry === 'string') return null;
      files.push(entry);
    }
    return { body, files };
  } catch {
    return null;
  }
}

function getValidatedFileType(file: File): string | null {
  const extension = file.name.split('.').pop()?.toLowerCase() ?? '';
  const expectedType = CONTENT_TYPES_BY_EXTENSION[extension];
  if (!expectedType || (file.type && file.type !== expectedType)) return null;
  return expectedType;
}

async function hasValidFileSignature(file: File, contentType: string): Promise<boolean> {
  const bytes = new Uint8Array(await file.slice(0, 8).arrayBuffer());
  if (contentType === 'image/png') {
    return bytes.length === 8 &&
      bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47 &&
      bytes[4] === 0x0d && bytes[5] === 0x0a && bytes[6] === 0x1a && bytes[7] === 0x0a;
  }
  if (contentType === 'image/jpeg') {
    return bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  }
  if (contentType === 'application/pdf') {
    return new TextDecoder().decode(bytes.slice(0, 5)) === '%PDF-';
  }
  return false;
}

function safeFileName(fileName: string): string {
  const basename = fileName.split(/[\\/]/).pop() ?? '';
  const sanitized = basename.replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, 180);
  return sanitized || 'attachment';
}

async function createTicketNumber(env: Env): Promise<string> {
  const year = new Date().getFullYear();
  const result = await env.DB.prepare(
    `INSERT INTO ticket_sequences (year, last_sequence) VALUES (?, 1)
     ON CONFLICT(year) DO UPDATE SET last_sequence = last_sequence + 1
     RETURNING last_sequence`,
  )
    .bind(year)
    .first<{ last_sequence: number }>();
  if (!result) throw new Error('Ticket sequence could not be allocated.');
  return `FX-${year}-${String(result.last_sequence).padStart(3, '0')}`;
}

function buildTicket(
  input: TicketInput,
  user: User,
  ticketNumber: string,
  ticketId: string,
  attachments: TicketAttachment[],
) {
  const submittedAt = new Date().toISOString();
  const activityId = crypto.randomUUID();
  return {
    id: ticketId,
    ticketNumber,
    subject: input.subject,
    description: input.description,
    type: input.type,
    category: input.category,
    status: 'SUBMITTED',
    priority: input.priority,
    submittedAt,
    updatedAt: submittedAt,
    requester: { id: user.id, name: user.name, email: user.email },
    timeline: [{
      id: activityId,
      status: 'SUBMITTED',
      description: 'Tiket berhasil diajukan',
      createdAt: submittedAt,
      createdBy: user.name,
      actorId: user.id,
      actorRole: user.role,
      action: 'TICKET_CREATED',
      newStatus: 'SUBMITTED',
    }],
    attachments,
    ...(input.requestDetails ? { requestDetails: input.requestDetails } : {}),
    comments: [],
  };
}

export const onRequestGet: ApiHandler = async ({ request, env }) => {
  try {
    const user = await getCurrentUser(request, env);
    if (!user) return unauthorized();
    const rows = await listTicketsForUser(env, user);
    return json({ tickets: rows.map(parseTicketData) });
  } catch (error) {
    return errorResponse(error);
  }
};

export const onRequestPost: ApiHandler = async ({ request, env }) => {
  const originError = requireSameOrigin(request);
  if (originError) return originError;

  try {
    const user = await getCurrentUser(request, env);
    if (!user) return unauthorized();
    if (user.role !== 'EMPLOYEE' && user.role !== 'SUPER_ADMIN') {
      return json({ error: 'Hanya karyawan atau Super Admin yang dapat membuat tiket.' }, 403);
    }
    const submission = await readTicketSubmission(request);
    const input = parseTicketInput(submission?.body ?? null);
    if (!input) return json({ error: 'Data tiket tidak valid. Periksa kembali isian Anda.' }, 400);

    const files = submission?.files ?? [];
    if (files.length > MAX_ATTACHMENTS) {
      return json({ error: `Maksimal ${MAX_ATTACHMENTS} lampiran per tiket.` }, 400);
    }
    const totalSize = files.reduce((total, file) => total + file.size, 0);
    if (totalSize > MAX_TOTAL_ATTACHMENT_SIZE) {
      return json({ error: 'Total ukuran lampiran maksimal 30 MB per tiket.' }, 400);
    }
    if (files.some((file) => file.size <= 0 || file.size > MAX_ATTACHMENT_SIZE)) {
      return json({ error: 'Ukuran setiap lampiran harus lebih dari 0 dan maksimal 10 MB.' }, 400);
    }
    const validatedFiles: Array<{ file: File; contentType: string }> = [];
    for (const file of files) {
      const contentType = getValidatedFileType(file);
      if (!contentType) {
        return json({ error: 'Lampiran hanya boleh berupa PNG, JPG, atau PDF dengan tipe berkas yang sesuai.' }, 400);
      }
      if (!(await hasValidFileSignature(file, contentType))) {
        return json({ error: `Isi berkas ${safeFileName(file.name)} tidak sesuai dengan format yang diizinkan.` }, 400);
      }
      validatedFiles.push({ file, contentType });
    }

    const ticketNumber = await createTicketNumber(env);
    const ticketId = crypto.randomUUID();
    const uploadedKeys: string[] = [];
    try {
      const attachments: TicketAttachment[] = [];
      for (const { file, contentType } of validatedFiles) {
        const id = crypto.randomUUID();
        const fileName = safeFileName(file.name);
        const storageKey = `tickets/${ticketId}/${id}`;
        await env.ATTACHMENTS.put(storageKey, file.stream(), {
          httpMetadata: { contentType },
        });
        uploadedKeys.push(storageKey);
        attachments.push({
          id,
          fileName,
          fileSize: file.size,
          fileType: contentType,
          url: `/api/tickets/${encodeURIComponent(ticketId)}/attachments/${encodeURIComponent(id)}`,
          storageKey,
        });
      }

      const ticket = buildTicket(input, user, ticketNumber, ticketId, attachments);
      const activity = ticket.timeline[0];
      await env.DB.batch([
        env.DB.prepare(
          `INSERT INTO tickets (
            id, ticket_number, requester_id, status, submitted_at, updated_at, data_json
          ) VALUES (?, ?, ?, ?, ?, ?, ?)`,
        ).bind(
          ticket.id,
          ticket.ticketNumber,
          user.id,
          ticket.status,
          ticket.submittedAt,
          ticket.updatedAt,
          JSON.stringify(ticket),
        ),
        env.DB.prepare(
          `INSERT INTO ticket_activities (
            id, ticket_id, actor_id, actor_role, action, description,
            previous_status, new_status, created_at
          ) VALUES (?, ?, ?, ?, ?, ?, NULL, ?, ?)`,
        ).bind(
          activity.id,
          ticket.id,
          user.id,
          user.role,
          activity.action,
          activity.description,
          activity.newStatus,
          activity.createdAt,
        ),
      ]);

      return json({ ticket }, 201);
    } catch (error) {
      const cleanup = await Promise.allSettled(
        uploadedKeys.map((key) => env.ATTACHMENTS.delete(key)),
      );
      cleanup.forEach((result) => {
        if (result.status === 'rejected') {
          console.error('Failed to remove an orphaned ticket attachment from R2:', result.reason);
        }
      });
      throw error;
    }
  } catch (error) {
    return errorResponse(error);
  }
};
