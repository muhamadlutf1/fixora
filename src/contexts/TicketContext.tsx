import { createContext, useContext, useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { useAuth } from './AuthContext';
import { apiRequest } from '../services/api';
import type {
  CreateTicketInput,
  Ticket,
  TicketStatus,
} from '../types/tickets';

const ACTIVE_STATUSES: readonly TicketStatus[] = [
  'SUBMITTED',
  'UNDER_REVIEW',
  'APPROVED',
  'FORWARDED_TO_IT_GA',
  'OPEN',
  'IN_PROGRESS',
  'WAITING_FOR_USER',
];

interface TicketContextValue {
  tickets: readonly Ticket[];
  loading: boolean;
  error: string | null;
  getAllTickets: () => Ticket[];
  getTicketById: (id: string) => Ticket | undefined;
  createTicket: (input: CreateTicketInput, files?: File[]) => Promise<Ticket>;
  addTicketComment: (id: string, message: string) => Promise<Ticket>;
  filterTicketsByStatus: (status: TicketStatus) => Ticket[];
  getActiveTickets: () => Ticket[];
  getTicketHistory: () => Ticket[];
}

const TicketContext = createContext<TicketContextValue | undefined>(undefined);

export function TicketProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const ticketsRef = useRef<Ticket[]>([]);

  useEffect(() => {
    let active = true;
    if (!user) {
      ticketsRef.current = [];
      setTickets([]);
      setError(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    apiRequest<{ tickets: Ticket[] }>('/api/tickets')
      .then(({ tickets: loadedTickets }) => {
        if (!active) return;
        ticketsRef.current = loadedTickets;
        setTickets(loadedTickets);
      })
      .catch((requestError: unknown) => {
        if (!active) return;
        setError(
          requestError instanceof Error
            ? requestError.message
            : 'Tiket tidak dapat dimuat.',
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [user]);

  const commitTickets = (nextTickets: Ticket[]) => {
    ticketsRef.current = nextTickets;
    setTickets(nextTickets);
  };

  const getAllTickets = () => [...ticketsRef.current];

  const getTicketById = (id: string) =>
    ticketsRef.current.find((ticket) => ticket.id === id);

  const createTicket = async (input: CreateTicketInput, files: File[] = []): Promise<Ticket> => {
    const formData = new FormData();
    formData.append('ticket', JSON.stringify({ ...input, attachments: [] }));
    files.forEach((file) => formData.append('attachments', file, file.name));
    const { ticket } = await apiRequest<{ ticket: Ticket }>('/api/tickets', {
      method: 'POST',
      body: formData,
    });
    commitTickets([ticket, ...ticketsRef.current]);
    setError(null);
    return ticket;
  };

  const addTicketComment = async (id: string, message: string): Promise<Ticket> => {
    const trimmedMessage = message.trim();
    if (!trimmedMessage) {
      throw new Error('Komentar tidak boleh kosong.');
    }

    const { ticket: updatedTicket } = await apiRequest<{ ticket: Ticket }>(
      `/api/tickets/${encodeURIComponent(id)}/comments`,
      { method: 'POST', body: JSON.stringify({ message: trimmedMessage }) },
    );
    commitTickets(ticketsRef.current.map((ticket) => ticket.id === id ? updatedTicket : ticket));
    setError(null);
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
    loading,
    error,
    getAllTickets,
    getTicketById,
    createTicket,
    addTicketComment,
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
