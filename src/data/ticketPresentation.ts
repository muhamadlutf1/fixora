import type { TicketPriority, TicketStatus } from '../types/tickets';

export const TICKET_STATUS_PRESENTATION: Record<
  TicketStatus,
  { label: string; className: string }
> = {
  SUBMITTED: { label: 'Diajukan', className: 'bg-slate-100 text-slate-600' },
  UNDER_REVIEW: { label: 'Sedang ditinjau', className: 'bg-indigo-50 text-indigo-600' },
  APPROVED: { label: 'Disetujui', className: 'bg-emerald-50 text-emerald-700' },
  FORWARDED_TO_IT_GA: { label: 'Diteruskan ke IT/GA', className: 'bg-blue-50 text-blue-600' },
  OPEN: { label: 'Diterima', className: 'bg-indigo-50 text-indigo-600' },
  IN_PROGRESS: { label: 'Sedang diproses', className: 'bg-blue-50 text-blue-600' },
  WAITING_FOR_USER: { label: 'Menunggu', className: 'bg-amber-50 text-amber-600' },
  RESOLVED: { label: 'Selesai', className: 'bg-emerald-50 text-emerald-600' },
  CLOSED: { label: 'Ditutup', className: 'bg-slate-100 text-slate-600' },
  REJECTED: { label: 'Ditolak', className: 'bg-red-50 text-red-600' },
};

export const TICKET_PRIORITY_PRESENTATION: Record<
  TicketPriority,
  { label: string; className: string }
> = {
  LOW: { label: 'Rendah', className: 'bg-slate-100 text-slate-600' },
  MEDIUM: { label: 'Sedang', className: 'bg-orange-50 text-orange-600' },
  HIGH: { label: 'Tinggi', className: 'bg-red-50 text-red-600' },
  URGENT: { label: 'Mendesak', className: 'bg-red-100 text-red-700' },
};
