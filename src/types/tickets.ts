import type { UserRole } from './auth';

export const TICKET_STATUSES = [
  'SUBMITTED',
  'UNDER_REVIEW',
  'APPROVED',
  'FORWARDED_TO_IT_GA',
  'OPEN',
  'IN_PROGRESS',
  'WAITING_FOR_USER',
  'RESOLVED',
  'CLOSED',
  'REJECTED',
] as const;

export type TicketStatus = (typeof TICKET_STATUSES)[number];

export const TICKET_PRIORITIES = ['LOW', 'MEDIUM', 'HIGH', 'URGENT'] as const;

export type TicketPriority = (typeof TICKET_PRIORITIES)[number];

export const TICKET_TYPES = ['IT_SUPPORT', 'GENERAL_AFFAIRS'] as const;

export type TicketType = (typeof TICKET_TYPES)[number];

export interface Requester {
  id: string;
  name: string;
  email: string;
}

export interface TicketRequestDetails {
  assetId?: string;
  location: string;
  contactPhone: string;
  itemName?: string;
  quantity?: number;
  reason?: string;
  estimatedNeededAt?: string;
}

export interface Attachment {
  id: string;
  fileName: string;
  fileSize: number;
  fileType: string;
  url?: string;
  storageKey?: string;
}

export interface TicketTimeline {
  id: string;
  status: TicketStatus;
  description: string;
  createdAt: string;
  createdBy: string;
  actorId?: string;
  actorRole?: UserRole;
  action?: string;
  previousStatus?: TicketStatus;
  newStatus?: TicketStatus;
}

export interface TicketComment {
  id: string;
  message: string;
  sender: string;
  senderRole: UserRole | 'SUPPORT';
  userId?: string;
  createdAt: string;
}

export interface Ticket {
  id: string;
  ticketNumber: string;
  subject: string;
  description: string;
  type: TicketType;
  category: string;
  status: TicketStatus;
  priority: TicketPriority;
  submittedAt: string;
  updatedAt: string;
  requester: Requester;
  assignedTo?: string;
  assignedTeam?: string;
  reviewedBy?: string;
  approvedBy?: string;
  forwardedBy?: string;
  resolvedBy?: string;
  closedBy?: string;
  awaitingRole?: UserRole;
  requestDetails?: TicketRequestDetails;
  attachments: Attachment[];
  timeline: TicketTimeline[];
  comments: TicketComment[];
}

export type CreateTicketInput = Pick<
  Ticket,
  'subject' | 'description' | 'type' | 'category' | 'priority' | 'requester'
> & {
  requestDetails?: TicketRequestDetails;
  attachments?: Attachment[];
};

export function isTicketStatus(value: unknown): value is TicketStatus {
  return typeof value === 'string' && (TICKET_STATUSES as readonly string[]).includes(value);
}

export function isTicketPriority(value: unknown): value is TicketPriority {
  return typeof value === 'string' && (TICKET_PRIORITIES as readonly string[]).includes(value);
}

export function isTicketType(value: unknown): value is TicketType {
  return typeof value === 'string' && (TICKET_TYPES as readonly string[]).includes(value);
}
