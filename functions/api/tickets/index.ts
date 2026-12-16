import { getCurrentUser, unauthorized } from '../../_shared/auth';
import { errorResponse, isRecord, json, readJson, requireSameOrigin } from '../../_shared/http';
import type { ApiHandler, Env, User } from '../../_shared/types';
import { listTicketsForUser, parseTicketData } from '../../_shared/tickets';

interface TicketInput {
  subject: string;
  description: string;
  type: 'IT_SUPPORT' | 'GENERAL_AFFAIRS';
  category: string;
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
  requestDetails?: Record<string, unknown>;
  attachments: Record<string, unknown>[];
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
      (!Array.isArray(body.attachments) || !body.attachments.every(isRecord)))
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
    attachments: Array.isArray(body.attachments) ? body.attachments : [],
  };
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

function buildTicket(input: TicketInput, user: User, ticketNumber: string) {
  const submittedAt = new Date().toISOString();
  const activityId = crypto.randomUUID();
  return {
    id: crypto.randomUUID(),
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
    attachments: input.attachments,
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
    const input = parseTicketInput(await readJson(request));
    if (!input) return json({ error: 'Data tiket tidak valid. Periksa kembali isian Anda.' }, 400);

    const ticket = buildTicket(input, user, await createTicketNumber(env));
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
    return errorResponse(error);
  }
};
