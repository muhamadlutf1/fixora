import { MOCK_TICKETS } from '../data/mockTickets';
import {
  isTicketPriority,
  isTicketStatus,
  isTicketType,
  type Attachment,
  type Ticket,
  type TicketComment,
  type TicketRequestDetails,
  type TicketTimeline,
} from '../types/tickets';

const STORAGE_KEY = 'fixora:tickets:v1';
const STORAGE_VERSION = 1;

type StoredTickets = {
  version: typeof STORAGE_VERSION;
  tickets: Ticket[];
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isDateString(value: unknown): value is string {
  return typeof value === 'string' && Number.isFinite(Date.parse(value));
}

function isAttachment(value: unknown): value is Attachment {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.fileName === 'string' &&
    typeof value.fileSize === 'number' &&
    Number.isFinite(value.fileSize) &&
    value.fileSize >= 0 &&
    typeof value.fileType === 'string' &&
    (value.url === undefined || typeof value.url === 'string') &&
    (value.storageKey === undefined || typeof value.storageKey === 'string')
  );
}

function isTimelineEvent(value: unknown): value is TicketTimeline {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    isTicketStatus(value.status) &&
    typeof value.description === 'string' &&
    isDateString(value.createdAt) &&
    typeof value.createdBy === 'string'
  );
}

function isComment(value: unknown): value is TicketComment {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.message === 'string' &&
    typeof value.sender === 'string' &&
    (value.senderRole === 'EMPLOYEE' ||
      value.senderRole === 'ADMIN' ||
      value.senderRole === 'IT_GA' ||
    value.senderRole === 'SUPER_ADMIN' ||
      value.senderRole === 'SUPPORT') &&
    isDateString(value.createdAt) &&
    (value.userId === undefined || typeof value.userId === 'string')
  );
}

function isRequestDetails(value: unknown): value is TicketRequestDetails {
  return (
    isRecord(value) &&
    typeof value.location === 'string' &&
    typeof value.contactPhone === 'string' &&
    (value.assetId === undefined || typeof value.assetId === 'string') &&
    (value.itemName === undefined || typeof value.itemName === 'string') &&
    (value.quantity === undefined ||
      (typeof value.quantity === 'number' &&
        Number.isFinite(value.quantity) &&
        value.quantity > 0)) &&
    (value.reason === undefined || typeof value.reason === 'string') &&
    (value.estimatedNeededAt === undefined || isDateString(value.estimatedNeededAt))
  );
}

function isTicket(value: unknown): value is Ticket {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.ticketNumber === 'string' &&
    typeof value.subject === 'string' &&
    typeof value.description === 'string' &&
    isTicketType(value.type) &&
    typeof value.category === 'string' &&
    isTicketStatus(value.status) &&
    isTicketPriority(value.priority) &&
    isDateString(value.submittedAt) &&
    isDateString(value.updatedAt) &&
    isRecord(value.requester) &&
    typeof value.requester.id === 'string' &&
    typeof value.requester.name === 'string' &&
    typeof value.requester.email === 'string' &&
    (value.requestDetails === undefined || isRequestDetails(value.requestDetails)) &&
    Array.isArray(value.attachments) &&
    value.attachments.every(isAttachment) &&
    Array.isArray(value.timeline) &&
    value.timeline.every(isTimelineEvent) &&
    Array.isArray(value.comments) &&
    value.comments.every(isComment)
  );
}

function isStoredTickets(value: unknown): value is StoredTickets {
  return (
    isRecord(value) &&
    value.version === STORAGE_VERSION &&
    Array.isArray(value.tickets) &&
    value.tickets.every(isTicket)
  );
}

function getStorage(): Storage {
  if (typeof window === 'undefined') {
    throw new Error('Ticket storage hanya tersedia di browser.');
  }

  return window.localStorage;
}

export function loadTickets(): Ticket[] {
  let serialized: string | null;
  try {
    serialized = getStorage().getItem(STORAGE_KEY);
  } catch (error) {
    throw new Error('Gagal membaca data tiket dari localStorage.', { cause: error });
  }

  if (serialized === null) {
    const initialTickets = structuredClone(MOCK_TICKETS);
    saveTickets(initialTickets);
    return initialTickets;
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(serialized);
  } catch (error) {
    throw new Error('Data tiket di localStorage bukan JSON yang valid.', { cause: error });
  }

  if (!isStoredTickets(parsed)) {
    throw new Error(
      'Data tiket di localStorage tidak sesuai skema. Hapus key fixora:tickets:v1 untuk memuat ulang data contoh.',
    );
  }

  return parsed.tickets;
}

export function saveTickets(tickets: Ticket[]): void {
  const data: StoredTickets = { version: STORAGE_VERSION, tickets };

  try {
    getStorage().setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (error) {
    throw new Error('Gagal menyimpan data tiket ke localStorage.', { cause: error });
  }
}
