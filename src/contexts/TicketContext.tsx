import { createContext, useContext, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { TICKET_STATUS_PRESENTATION } from '../data/ticketPresentation';
import { loadTickets, saveTickets } from '../services/ticketStorage';
import type {
  CreateTicketInput,
  Ticket,
  TicketComment,
  TicketStatus,
} from '../types/tickets';

const ACTIVE_STATUSES: readonly TicketStatus[] = [
  'SUBMITTED',
  'OPEN',
  'IN_PROGRESS',
  'WAITING_FOR_USER',
];

interface TicketContextValue {
  tickets: readonly Ticket[];
  getAllTickets: () => Ticket[];
  getTicketById: (id: string) => Ticket | undefined;
  createTicket: (input: CreateTicketInput) => Ticket;
  addTicketComment: (id: string, message: string) => Ticket;
  updateTicketStatus: (
    id: string,
    status: TicketStatus,
    description?: string,
    createdBy?: string,
  ) => Ticket;
  filterTicketsByStatus: (status: TicketStatus) => Ticket[];
  getActiveTickets: () => Ticket[];
  getTicketHistory: () => Ticket[];
}

const TicketContext = createContext<TicketContextValue | undefined>(undefined);

function createTicketNumber(tickets: readonly Ticket[], year: number): string {
  const yearText = String(year);
  const highestSequence = tickets.reduce((highest, ticket) => {
    const match = /^FX-(\d{4})-(\d+)$/.exec(ticket.ticketNumber);
    if (match?.[1] !== yearText) return highest;
    return Math.max(highest, Number(match[2]));
  }, 0);

  return `FX-${yearText}-${String(highestSequence + 1).padStart(3, '0')}`;
}

export function TicketProvider({ children }: { children: ReactNode }) {
  const [tickets, setTickets] = useState<Ticket[]>(loadTickets);
  const ticketsRef = useRef(tickets);

  const commitTickets = (nextTickets: Ticket[]) => {
    saveTickets(nextTickets);
    ticketsRef.current = nextTickets;
    setTickets(nextTickets);
  };

  const getAllTickets = () => [...ticketsRef.current];

  const getTicketById = (id: string) =>
    ticketsRef.current.find((ticket) => ticket.id === id);

  const createTicket = (input: CreateTicketInput): Ticket => {
    const currentTickets = ticketsRef.current;
    const now = new Date();
    const submittedAt = now.toISOString();
    const createdTicket: Ticket = {
      ...input,
      id: crypto.randomUUID(),
      ticketNumber: createTicketNumber(currentTickets, now.getFullYear()),
      status: 'SUBMITTED',
      submittedAt,
      updatedAt: submittedAt,
      attachments: input.attachments ? [...input.attachments] : [],
      timeline: [
        {
          id: crypto.randomUUID(),
          status: 'SUBMITTED',
          description: TICKET_STATUS_PRESENTATION.SUBMITTED.label,
          createdAt: submittedAt,
          createdBy: input.requester.name,
        },
      ],
      comments: [],
    };

    commitTickets([...currentTickets, createdTicket]);
    return createdTicket;
  };

  const addTicketComment = (id: string, message: string): Ticket => {
    const trimmedMessage = message.trim();
    if (!trimmedMessage) {
      throw new Error('Komentar tidak boleh kosong.');
    }

    const currentTickets = ticketsRef.current;
    const ticketToUpdate = currentTickets.find((ticket) => ticket.id === id);
    if (!ticketToUpdate) {
      throw new Error(`Tiket dengan ID "${id}" tidak ditemukan.`);
    }

    const createdAt = new Date().toISOString();
    const comment: TicketComment = {
      id: crypto.randomUUID(),
      message: trimmedMessage,
      sender: ticketToUpdate.requester.name,
      senderRole: 'EMPLOYEE',
      createdAt,
    };
    const updatedTicket: Ticket = {
      ...ticketToUpdate,
      updatedAt: createdAt,
      comments: [...ticketToUpdate.comments, comment],
    };

    commitTickets(
      currentTickets.map((ticket) => (ticket.id === id ? updatedTicket : ticket)),
    );
    return updatedTicket;
  };

  const updateTicketStatus = (
    id: string,
    status: TicketStatus,
    description?: string,
    createdBy = 'Tim Support',
  ): Ticket => {
    const currentTickets = ticketsRef.current;
    const ticketToUpdate = currentTickets.find((ticket) => ticket.id === id);
    if (!ticketToUpdate) {
      throw new Error(`Tiket dengan ID "${id}" tidak ditemukan.`);
    }
    if (ticketToUpdate.status === status) return ticketToUpdate;

    const updatedAt = new Date().toISOString();
    const updatedTicket: Ticket = {
      ...ticketToUpdate,
      status,
      updatedAt,
      timeline: [
        ...ticketToUpdate.timeline,
        {
          id: crypto.randomUUID(),
          status,
          description: description ?? TICKET_STATUS_PRESENTATION[status].label,
          createdAt: updatedAt,
          createdBy,
        },
      ],
    };

    commitTickets(
      currentTickets.map((ticket) => (ticket.id === id ? updatedTicket : ticket)),
    );
    return updatedTicket;
  };

  const filterTicketsByStatus = (status: TicketStatus) =>
    ticketsRef.current.filter((ticket) => ticket.status === status);

  const getActiveTickets = () =>
    ticketsRef.current.filter((ticket) => ACTIVE_STATUSES.includes(ticket.status));

  const getTicketHistory = () =>
    [...ticketsRef.current].sort((left, right) =>
      right.submittedAt.localeCompare(left.submittedAt),
    );

  const contextValue: TicketContextValue = {
    tickets,
    getAllTickets,
    getTicketById,
    createTicket,
    addTicketComment,
    updateTicketStatus,
    filterTicketsByStatus,
    getActiveTickets,
    getTicketHistory,
  };

  return <TicketContext.Provider value={contextValue}>{children}</TicketContext.Provider>;
}

export function useTickets(): TicketContextValue {
  const context = useContext(TicketContext);
  if (!context) {
    throw new Error('useTickets harus digunakan di dalam TicketProvider.');
  }
  return context;
}
