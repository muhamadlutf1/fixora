import { getCurrentUser, unauthorized } from '../../_shared/auth';
import { errorResponse, isRecord, json, readJson, requireSameOrigin } from '../../_shared/http';
import type { PagesFunction, TicketRow, User } from '../../_shared/types';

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

function toTicket(row: TicketRow) {
  return JSON.parse(row.data_json) as Record<string, unknown>;
}

async function createTicketNumber(env: Parameters<PagesFunction>[0]['env']): Promise<string> {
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
    ...(input.requestDetails ? { requestDetails: input.requestDetails } : {}),
    attachments: input.attachments,
    timeline: [{
      id: crypto.randomUUID(),
      status: 'SUBMITTED',
      description: 'Tiket berhasil diajukan',
      createdAt: submittedAt,
      createdBy: user.name,
    }],
    comments: [],
  };
}

export const onRequestGet: PagesFunction = async ({ request, env }) => {
  try {
    const user = await getCurrentUser(request, env);
    if (!user) return unauthorized();
    const result = await env.DB.prepare(
      `SELECT id, ticket_number, requester_id, status, submitted_at, updated_at, data_json
       FROM tickets WHERE requester_id = ? ORDER BY submitted_at DESC`,
    )
      .bind(user.id)
      .all<TicketRow>();
    return json({ tickets: result.results.map(toTicket) });
  } catch (error) {
    return errorResponse(error);
  }
};

export const onRequestPost: PagesFunction = async ({ request, env }) => {
  const originError = requireSameOrigin(request);
  if (originError) return originError;

  try {
    const user = await getCurrentUser(request, env);
    if (!user) return unauthorized();
    const input = parseTicketInput(await readJson(request));
    if (!input) return json({ error: 'Data tiket tidak valid. Periksa kembali isian Anda.' }, 400);

    const ticket = buildTicket(input, user, await createTicketNumber(env));
    await env.DB.prepare(
      `INSERT INTO tickets (id, ticket_number, requester_id, status, submitted_at, updated_at, data_json)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
    )
      .bind(
        ticket.id,
        ticket.ticketNumber,
        user.id,
        ticket.status,
        ticket.submittedAt,
        ticket.updatedAt,
        JSON.stringify(ticket),
      )
      .run();

    return json({ ticket }, 201);
  } catch (error) {
    return errorResponse(error);
  }
};
