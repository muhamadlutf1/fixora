import type {
  Env,
  TicketActivity,
  TicketAttachment,
  TicketData,
  TicketRow,
  User,
} from './types';

const TICKET_SELECT = `SELECT id, ticket_number, requester_id, status, submitted_at,
  updated_at, data_json, assigned_to, assigned_team, awaiting_role
  FROM tickets`;

export async function getTicketRow(env: Env, ticketId: string): Promise<TicketRow | null> {
  return env.DB.prepare(`${TICKET_SELECT} WHERE id = ?`)
    .bind(ticketId)
    .first<TicketRow>();
}

export function canAccessTicket(user: User, row: TicketRow): boolean {
  if (user.role === 'ADMIN' || user.role === 'SUPER_ADMIN') return true;
  if (user.role === 'EMPLOYEE') return row.requester_id === user.id;
  return row.assigned_to === user.id ||
    (row.assigned_team !== null && row.assigned_team === user.department);
}

export function parseTicketData(row: TicketRow): TicketData {
  const parsed: unknown = JSON.parse(row.data_json);
  const isAttachment = (value: unknown): value is TicketAttachment =>
    typeof value === 'object' &&
    value !== null &&
    'id' in value &&
    typeof value.id === 'string' &&
    'fileName' in value &&
    typeof value.fileName === 'string' &&
    'fileSize' in value &&
    typeof value.fileSize === 'number' &&
    'fileType' in value &&
    typeof value.fileType === 'string' &&
    (!('storageKey' in value) || typeof value.storageKey === 'string') &&
    (!('url' in value) || typeof value.url === 'string');
  if (
    typeof parsed !== 'object' ||
    parsed === null ||
    !('timeline' in parsed) ||
    !Array.isArray(parsed.timeline) ||
    !('comments' in parsed) ||
    !Array.isArray(parsed.comments) ||
    !('attachments' in parsed) ||
    !Array.isArray(parsed.attachments) ||
    !parsed.attachments.every(isAttachment)
  ) {
    throw new Error(`Ticket ${row.id} has invalid stored data.`);
  }
  return parsed as TicketData;
}

export async function listTicketsForUser(env: Env, user: User): Promise<TicketRow[]> {
  if (user.role === 'ADMIN' || user.role === 'SUPER_ADMIN') {
    const result = await env.DB.prepare(
      `${TICKET_SELECT} ORDER BY submitted_at DESC`,
    ).all<TicketRow>();
    return result.results;
  }

  if (user.role === 'IT_GA') {
    const result = await env.DB.prepare(
      `${TICKET_SELECT}
       WHERE assigned_to = ? OR assigned_team = ?
       ORDER BY submitted_at DESC`,
    )
      .bind(user.id, user.department)
      .all<TicketRow>();
    return result.results;
  }

  const result = await env.DB.prepare(
    `${TICKET_SELECT} WHERE requester_id = ? ORDER BY submitted_at DESC`,
  )
    .bind(user.id)
    .all<TicketRow>();
  return result.results;
}

export interface TicketChange {
  ticket: TicketData;
  previousStatus: string;
  action: string;
  description: string;
  actor: User;
  expectedUpdatedAt: string;
}

export async function persistTicketChange(
  env: Env,
  row: TicketRow,
  change: TicketChange,
): Promise<TicketData | null> {
  const { ticket, actor, previousStatus } = change;
  const updatedAt = new Date().toISOString();
  const activity: TicketActivity = {
    id: crypto.randomUUID(),
    status: ticket.status,
    description: change.description,
    createdAt: updatedAt,
    createdBy: actor.name,
    actorId: actor.id,
    actorRole: actor.role,
    action: change.action,
    previousStatus,
    newStatus: ticket.status,
  };
  const updatedTicket: TicketData = {
    ...ticket,
    updatedAt,
    timeline: [...ticket.timeline, activity],
  };

  const results = await env.DB.batch([
    env.DB.prepare(
      `UPDATE tickets
       SET status = ?, updated_at = ?, assigned_to = ?, assigned_team = ?,
           awaiting_role = ?, reviewed_by = ?, approved_by = ?, forwarded_by = ?,
           resolved_by = ?, closed_by = ?, data_json = ?
       WHERE id = ? AND status = ? AND updated_at = ?`,
    )
      .bind(
        updatedTicket.status,
        updatedAt,
        updatedTicket.assignedTo ?? null,
        updatedTicket.assignedTeam ?? null,
        updatedTicket.awaitingRole ?? null,
        updatedTicket.reviewedBy ?? null,
        updatedTicket.approvedBy ?? null,
        updatedTicket.forwardedBy ?? null,
        updatedTicket.resolvedBy ?? null,
        updatedTicket.closedBy ?? null,
        JSON.stringify(updatedTicket),
        row.id,
        previousStatus,
        change.expectedUpdatedAt,
      ),
    env.DB.prepare(
      `INSERT INTO ticket_activities (
        id, ticket_id, actor_id, actor_role, action, description,
        previous_status, new_status, created_at
      )
      SELECT ?, ?, ?, ?, ?, ?, ?, ?, ?
      WHERE EXISTS (
        SELECT 1 FROM tickets WHERE id = ? AND status = ? AND updated_at = ?
      )`,
    ).bind(
      activity.id,
      row.id,
      actor.id,
      actor.role,
      activity.action,
      activity.description,
      previousStatus,
      activity.newStatus,
      updatedAt,
      row.id,
      updatedTicket.status,
      updatedAt,
    ),
  ]);

  return results[0]?.meta?.changes === 1 ? updatedTicket : null;
}
