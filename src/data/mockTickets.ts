import { TICKET_STATUS_PRESENTATION } from './ticketPresentation';
import type { Ticket, TicketStatus } from '../types/tickets';

const requester = {
  id: 'EMP-2026-001',
  name: 'Ahmad Rizky',
  email: 'ahmad.rizky@fixora-corp.com',
};

type MockTicketInput = Omit<
  Ticket,
  'updatedAt' | 'status' | 'requester' | 'attachments' | 'timeline' | 'comments'
> & {
  timelineStatuses: [TicketStatus, ...TicketStatus[]];
};

function createMockTicket({
  timelineStatuses,
  ...ticket
}: MockTicketInput): Ticket {
  const submittedTime = Date.parse(ticket.submittedAt);
  const timeline = timelineStatuses.map((status, index) => ({
    id: `${ticket.ticketNumber}-event-${index + 1}`,
    status,
    description: TICKET_STATUS_PRESENTATION[status].label,
    createdAt: new Date(submittedTime + index * 60 * 60 * 1000).toISOString(),
    createdBy: status === 'SUBMITTED' ? requester.name : 'Tim Support',
  }));
  const lastTimelineEvent = timeline[timeline.length - 1];

  return {
    ...ticket,
    status: lastTimelineEvent.status,
    updatedAt: lastTimelineEvent.createdAt,
    requester,
    attachments: [],
    timeline,
    comments: [],
  };
}

export const MOCK_TICKETS: Ticket[] = [
  createMockTicket({
    id: 'mock-ticket-001',
    ticketNumber: 'FX-2026-001',
    subject: 'Laptop tidak dapat terhubung ke jaringan kantor',
    description: 'Laptop tidak bisa tersambung ke jaringan kantor.',
    type: 'IT_SUPPORT',
    category: 'IT Support',
    priority: 'HIGH',
    submittedAt: '2026-10-24T02:00:00.000Z',
    timelineStatuses: ['SUBMITTED', 'OPEN', 'IN_PROGRESS'],
  }),
  createMockTicket({
    id: 'mock-ticket-002',
    ticketNumber: 'FX-2026-002',
    subject: 'Permintaan penggantian kursi kerja',
    description: 'Mengajukan penggantian kursi kerja yang rusak.',
    type: 'GENERAL_AFFAIRS',
    category: 'Fasilitas',
    priority: 'MEDIUM',
    submittedAt: '2026-10-23T02:00:00.000Z',
    timelineStatuses: ['SUBMITTED', 'OPEN', 'IN_PROGRESS', 'WAITING_FOR_USER'],
  }),
  createMockTicket({
    id: 'mock-ticket-003',
    ticketNumber: 'FX-2026-003',
    subject: 'Akses software desain untuk tim kreatif',
    description: 'Permintaan akses lisensi software desain.',
    type: 'IT_SUPPORT',
    category: 'Aset & Lisensi',
    priority: 'LOW',
    submittedAt: '2026-10-20T02:00:00.000Z',
    timelineStatuses: ['SUBMITTED', 'OPEN', 'IN_PROGRESS', 'RESOLVED'],
  }),
  createMockTicket({
    id: 'mock-ticket-004',
    ticketNumber: 'FX-2026-004',
    subject: 'Permintaan instalasi aplikasi kerja',
    description: 'Memerlukan instalasi aplikasi kerja pada perangkat kantor.',
    type: 'IT_SUPPORT',
    category: 'Software',
    priority: 'MEDIUM',
    submittedAt: '2026-10-19T02:00:00.000Z',
    timelineStatuses: ['SUBMITTED'],
  }),
  createMockTicket({
    id: 'mock-ticket-005',
    ticketNumber: 'FX-2026-005',
    subject: 'Akses ke folder proyek',
    description: 'Memerlukan akses ke folder bersama tim proyek.',
    type: 'IT_SUPPORT',
    category: 'Account / Access',
    priority: 'HIGH',
    submittedAt: '2026-10-18T02:00:00.000Z',
    timelineStatuses: ['SUBMITTED', 'OPEN'],
  }),
  createMockTicket({
    id: 'mock-ticket-006',
    ticketNumber: 'FX-2026-006',
    subject: 'Perbaikan lampu ruang rapat',
    description: 'Lampu di ruang rapat perlu diperbaiki.',
    type: 'GENERAL_AFFAIRS',
    category: 'Facility',
    priority: 'LOW',
    submittedAt: '2026-10-17T02:00:00.000Z',
    timelineStatuses: ['SUBMITTED', 'OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'],
  }),
  createMockTicket({
    id: 'mock-ticket-007',
    ticketNumber: 'FX-2026-007',
    subject: 'Permintaan perangkat di luar katalog',
    description: 'Permintaan perangkat yang belum tersedia pada katalog perusahaan.',
    type: 'GENERAL_AFFAIRS',
    category: 'Other Requests',
    priority: 'LOW',
    submittedAt: '2026-10-16T02:00:00.000Z',
    timelineStatuses: ['SUBMITTED', 'REJECTED'],
  }),
];
