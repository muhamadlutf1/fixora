import { ChevronLeft, ChevronRight, Search, Ticket as TicketIcon } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useTickets } from '../contexts/TicketContext';
import { TICKET_PRIORITY_PRESENTATION, TICKET_STATUS_PRESENTATION } from '../data/ticketPresentation';
import { AppShell } from '../layouts/AppShell';
import { isTicketStatus, TICKET_STATUSES } from '../types/tickets';
import type { Ticket, TicketStatus } from '../types/tickets';

const PAGE_SIZE = 4;

function formatSubmittedDate(value: string) {
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Jakarta',
  }).format(new Date(value));
}

function TicketRow({ ticket }: { ticket: Ticket }) {
  const priority = TICKET_PRIORITY_PRESENTATION[ticket.priority];
  const status = TICKET_STATUS_PRESENTATION[ticket.status];
  const detailPath = `/tickets/${ticket.id}`;

  return (
    <tr className="border-t border-[#edf1f6] text-[11px] text-slate-500">
      <td className="px-4 py-3.5">
        <Link
          to={detailPath}
          className="font-bold text-[#0b69d1] hover:underline"
        >
          {ticket.ticketNumber}
        </Link>
        <span className="mt-1 block whitespace-nowrap text-[10px] text-slate-400">
          {formatSubmittedDate(ticket.submittedAt)}
        </span>
      </td>
      <td className="max-w-[320px] px-4 py-3.5">
        <Link to={detailPath} className="font-semibold text-[#253754] hover:text-[#0b69d1]">
          {ticket.subject}
        </Link>
        <span className="mt-1 block text-[10px] text-slate-400">{ticket.category}</span>
      </td>
      <td className="px-4 py-3.5">
        <span className={`rounded-full px-2 py-1 text-[10px] font-semibold ${priority.className}`}>
          {priority.label}
        </span>
      </td>
      <td className="px-4 py-3.5">
        <span className={`rounded-full px-2 py-1 text-[10px] font-semibold ${status.className}`}>
          {status.label}
        </span>
      </td>
    </tr>
  );
}

export function TicketStatusPage() {
  const { getActiveTickets } = useTickets();
  const { user } = useAuth();
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<TicketStatus | 'ALL'>('ALL');
  const [page, setPage] = useState(1);

  const activeTickets = getActiveTickets().sort((left, right) =>
    right.submittedAt.localeCompare(left.submittedAt),
  );
  const normalizedQuery = query.trim().toLocaleLowerCase('id-ID');
  const filteredTickets = activeTickets.filter((ticket) => {
    const matchesQuery =
      ticket.ticketNumber.toLocaleLowerCase('id-ID').includes(normalizedQuery) ||
      ticket.subject.toLocaleLowerCase('id-ID').includes(normalizedQuery);
    const matchesStatus = statusFilter === 'ALL' || ticket.status === statusFilter;
    return matchesQuery && matchesStatus;
  });
  const pageCount = Math.max(1, Math.ceil(filteredTickets.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const pageStart = (currentPage - 1) * PAGE_SIZE;
  const visibleTickets = filteredTickets.slice(pageStart, pageStart + PAGE_SIZE);
  const firstItem = filteredTickets.length === 0 ? 0 : pageStart + 1;
  const lastItem = Math.min(pageStart + PAGE_SIZE, filteredTickets.length);
  const hasFilters = query.trim() !== '' || statusFilter !== 'ALL';
  const isEmployee = user?.role === 'EMPLOYEE';
  const pageTitle = user?.role === 'IT_GA'
    ? 'Antrean Pengerjaan'
    : isEmployee
      ? 'Status Tiket'
      : 'Semua Tiket Aktif';
  const listTitle = isEmployee
    ? 'Daftar Tiket Anda'
    : user?.role === 'IT_GA'
      ? 'Tiket yang Ditugaskan'
      : 'Daftar Tiket Aktif';

  const resetFilters = () => {
    setQuery('');
    setStatusFilter('ALL');
    setPage(1);
  };

  return (
    <AppShell>
      <div className="mx-auto max-w-[1100px] px-5 py-7 sm:px-8 sm:py-8">
        <header className="mb-6">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-[22px] font-bold tracking-[-0.03em] text-[#12233f] sm:text-[25px]">
              {pageTitle}
            </h1>
            <span className="rounded-full bg-[#eaf3ff] px-2.5 py-1 text-[10px] font-bold text-[#0b69d1]">
              {user?.role === 'IT_GA' ? 'Workspace IT/GA' : isEmployee ? 'Portal Pengguna' : 'Workspace Admin'}
            </span>
          </div>
          <p className="mt-2 text-[12px] leading-5 text-slate-500">
            {isEmployee
              ? 'Pantau perkembangan laporan dan permintaan Anda.'
              : user?.role === 'IT_GA'
                ? 'Tindak lanjuti tiket yang ditugaskan kepada Anda atau tim Anda.'
                : 'Tinjau dan pantau tiket sesuai akses peran Anda.'}
          </p>
        </header>

        <section className="overflow-hidden rounded-xl border border-[#e3eaf3] bg-white">
          <div className="flex flex-col justify-between gap-4 border-b border-[#edf1f6] p-4 sm:flex-row sm:items-center sm:px-5">
            <div className="flex items-center gap-2">
              <h2 className="text-[14px] font-bold text-[#12233f]">{listTitle}</h2>
              <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-blue-600">
                {activeTickets.length} Aktif
              </span>
            </div>
            <div className="grid gap-2 sm:grid-cols-[minmax(190px,1fr)_180px]">
              <label className="relative">
                <Search
                  aria-hidden="true"
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                  size={14}
                />
                <input
                  type="search"
                  value={query}
                  onChange={(event) => {
                    setQuery(event.target.value);
                    setPage(1);
                  }}
                  aria-label="Cari berdasarkan Ticket ID atau subject"
                  placeholder="Cari Ticket ID atau Subject..."
                  className="h-9 w-full rounded-md border border-[#dce5ef] pl-9 pr-3 text-[11px] text-[#253754] outline-none placeholder:text-slate-400 focus:border-blue-400"
                />
              </label>
              <label>
                <span className="sr-only">Filter berdasarkan status</span>
                <select
                  value={statusFilter}
                  onChange={(event) => {
                    const selectedStatus = event.currentTarget.value;
                    setStatusFilter(
                      selectedStatus === 'ALL'
                        ? 'ALL'
                        : isTicketStatus(selectedStatus)
                          ? selectedStatus
                          : 'ALL',
                    );
                    setPage(1);
                  }}
                  aria-label="Filter berdasarkan status"
                  className="h-9 w-full rounded-md border border-[#dce5ef] bg-white px-3 text-[11px] text-[#253754] outline-none focus:border-blue-400"
                >
                  <option value="ALL">Semua Status</option>
                  {TICKET_STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {TICKET_STATUS_PRESENTATION[status].label}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left">
              <thead className="bg-[#fafcff] text-[10px] uppercase tracking-wide text-slate-400">
                <tr>
                  <th scope="col" className="px-4 py-3 font-semibold">Ticket ID</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Subject</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Prioritas</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody>
                {visibleTickets.map((ticket) => (
                  <TicketRow key={ticket.id} ticket={ticket} />
                ))}
              </tbody>
            </table>
          </div>

          {filteredTickets.length === 0 ? (
            <div className="flex flex-col items-center px-6 py-12 text-center">
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-slate-100 text-slate-500">
                <TicketIcon size={20} />
              </span>
              <h3 className="mt-3 text-[13px] font-bold text-[#253754]">
                {activeTickets.length === 0 ? 'Belum ada tiket aktif' : 'Tiket tidak ditemukan'}
              </h3>
              <p className="mt-1 max-w-sm text-[11px] leading-5 text-slate-500">
                {activeTickets.length === 0
                  ? 'Tiket yang masih membutuhkan penanganan akan muncul di sini.'
                  : 'Coba ubah kata pencarian atau filter status Anda.'}
              </p>
              {hasFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="mt-3 rounded-md px-3 py-2 text-[11px] font-semibold text-[#0b69d1] hover:bg-blue-50"
                >
                  Hapus pencarian dan filter
                </button>
              )}
            </div>
          ) : (
            <footer className="flex flex-col gap-3 border-t border-[#edf1f6] px-4 py-3 text-[10px] text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-5">
              <span>
                Menampilkan {firstItem}-{lastItem} dari {filteredTickets.length} tiket
              </span>
              <nav aria-label="Pagination tiket" className="flex items-center gap-1">
                <button
                  type="button"
                  aria-label="Halaman sebelumnya"
                  disabled={currentPage === 1}
                  onClick={() => setPage(currentPage - 1)}
                  className="flex h-7 w-7 items-center justify-center rounded-md border border-[#dce5ef] text-slate-500 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ChevronLeft size={14} />
                </button>
                {Array.from({ length: pageCount }, (_, index) => index + 1).map((pageNumber) => (
                  <button
                    key={pageNumber}
                    type="button"
                    aria-label={`Halaman ${pageNumber}`}
                    aria-current={pageNumber === currentPage ? 'page' : undefined}
                    onClick={() => setPage(pageNumber)}
                    className={`h-7 min-w-7 rounded-md px-2 text-[10px] font-semibold ${
                      pageNumber === currentPage
                        ? 'bg-[#0b69d1] text-white'
                        : 'text-slate-500 hover:bg-slate-50'
                    }`}
                  >
                    {pageNumber}
                  </button>
                ))}
                <button
                  type="button"
                  aria-label="Halaman berikutnya"
                  disabled={currentPage === pageCount}
                  onClick={() => setPage(currentPage + 1)}
                  className="flex h-7 w-7 items-center justify-center rounded-md border border-[#dce5ef] text-slate-500 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ChevronRight size={14} />
                </button>
              </nav>
            </footer>
          )}
        </section>
      </div>
    </AppShell>
  );
}

