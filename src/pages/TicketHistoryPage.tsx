import { ChevronLeft, ChevronRight, Search, Ticket as TicketIcon, X } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useTickets } from '../contexts/TicketContext';
import { TICKET_STATUS_PRESENTATION } from '../data/ticketPresentation';
import { AppShell } from '../layouts/AppShell';
import type { Ticket, TicketStatus } from '../types/tickets';

const ARCHIVE_STATUSES = ['RESOLVED', 'CLOSED', 'REJECTED'] as const;
const PAGE_SIZE = 5;

type ArchiveStatus = (typeof ARCHIVE_STATUSES)[number];

function isArchiveStatus(status: TicketStatus): status is ArchiveStatus {
  return ARCHIVE_STATUSES.some((archiveStatus) => archiveStatus === status);
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Jakarta',
  }).format(new Date(value));
}

function getDateKey(value: string) {
  const dateParts = new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    timeZone: 'Asia/Jakarta',
  }).formatToParts(new Date(value));
  const day = dateParts.find((part) => part.type === 'day')?.value;
  const month = dateParts.find((part) => part.type === 'month')?.value;
  const year = dateParts.find((part) => part.type === 'year')?.value;

  if (!day || !month || !year) {
    throw new Error('Tanggal pengajuan tiket tidak dapat dibaca.');
  }

  return `${year}-${month}-${day}`;
}

function getFinalStatusDate(ticket: Ticket) {
  return [...ticket.timeline]
    .sort((left, right) => right.createdAt.localeCompare(left.createdAt))
    .find((event) => event.status === ticket.status)?.createdAt;
}

function formatDateFilter(value: string) {
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${value}T00:00:00.000Z`));
}

function HistoryTicketRow({ ticket }: { ticket: Ticket }) {
  const status = TICKET_STATUS_PRESENTATION[ticket.status];
  const detailPath = `/tickets/${ticket.id}`;
  const finalStatusDate = getFinalStatusDate(ticket);

  return (
    <tr className="border-t border-[#edf1f6] text-[11px] text-slate-500">
      <td className="px-4 py-3.5">
        <Link to={detailPath} className="font-bold text-[#0b69d1] hover:underline">
          {ticket.ticketNumber}
        </Link>
      </td>
      <td className="max-w-[280px] px-4 py-3.5">
        <Link to={detailPath} className="font-semibold text-[#253754] hover:text-[#0b69d1]">
          {ticket.subject}
        </Link>
      </td>
      <td className="px-4 py-3.5">
        <span className="rounded-full bg-blue-50 px-2 py-1 text-[10px] font-semibold text-blue-700">
          {ticket.category}
        </span>
      </td>
      <td className="whitespace-nowrap px-4 py-3.5">{formatDate(ticket.submittedAt)}</td>
      <td className="whitespace-nowrap px-4 py-3.5">
        {finalStatusDate ? formatDate(finalStatusDate) : '—'}
      </td>
      <td className="px-4 py-3.5">
        <span className={`rounded-full px-2 py-1 text-[10px] font-semibold ${status.className}`}>
          {status.label}
        </span>
      </td>
      <td className="px-4 py-3.5">
        <Link to={detailPath} className="font-semibold text-[#0b69d1] hover:underline">
          Lihat Detail
        </Link>
      </td>
    </tr>
  );
}

export function TicketHistoryPage() {
  const { getTicketHistory } = useTickets();
  const { user } = useAuth();
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<ArchiveStatus | 'ALL'>('ALL');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [page, setPage] = useState(1);

  const archivedTickets = getTicketHistory().filter((ticket) =>
    isArchiveStatus(ticket.status),
  );
  const categories = [...new Set(archivedTickets.map((ticket) => ticket.category))].sort((a, b) =>
    a.localeCompare(b, 'id-ID'),
  );
  const normalizedQuery = query.trim().toLocaleLowerCase('id-ID');
  const invalidDateRange = Boolean(startDate && endDate && startDate > endDate);
  const filteredTickets = invalidDateRange
    ? []
    : archivedTickets.filter((ticket) => {
        const submittedDate = getDateKey(ticket.submittedAt);
        const matchesQuery =
          ticket.ticketNumber.toLocaleLowerCase('id-ID').includes(normalizedQuery) ||
          ticket.subject.toLocaleLowerCase('id-ID').includes(normalizedQuery);
        const matchesStatus = statusFilter === 'ALL' || ticket.status === statusFilter;
        const matchesCategory =
          categoryFilter === 'ALL' || ticket.category === categoryFilter;
        const matchesStartDate = !startDate || submittedDate >= startDate;
        const matchesEndDate = !endDate || submittedDate <= endDate;

        return (
          matchesQuery &&
          matchesStatus &&
          matchesCategory &&
          matchesStartDate &&
          matchesEndDate
        );
      });

  const pageCount = Math.max(1, Math.ceil(filteredTickets.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const pageStart = (currentPage - 1) * PAGE_SIZE;
  const visibleTickets = filteredTickets.slice(pageStart, pageStart + PAGE_SIZE);
  const firstItem = filteredTickets.length === 0 ? 0 : pageStart + 1;
  const lastItem = Math.min(pageStart + PAGE_SIZE, filteredTickets.length);
  const hasActiveFilters = Boolean(
    query.trim() || statusFilter !== 'ALL' || categoryFilter !== 'ALL' || startDate || endDate,
  );
  const isEmployee = user?.role === 'EMPLOYEE';
  const pageTitle = isEmployee
    ? 'Riwayat Tiket'
    : user?.role === 'IT_GA'
      ? 'Riwayat Penanganan'
      : 'Riwayat Semua Tiket';

  const resetFilters = () => {
    setQuery('');
    setStatusFilter('ALL');
    setCategoryFilter('ALL');
    setStartDate('');
    setEndDate('');
    setPage(1);
  };

  const activeFilters: { key: string; label: string; clear: () => void }[] = [];
  if (query.trim()) {
    activeFilters.push({
      key: 'query',
      label: `Pencarian: ${query.trim()}`,
      clear: () => {
        setQuery('');
        setPage(1);
      },
    });
  }
  if (startDate || endDate) {
    activeFilters.push({
      key: 'date',
      label: `${startDate ? formatDateFilter(startDate) : 'Awal'} - ${
        endDate ? formatDateFilter(endDate) : 'Sekarang'
      }`,
      clear: () => {
        setStartDate('');
        setEndDate('');
        setPage(1);
      },
    });
  }
  if (categoryFilter !== 'ALL') {
    activeFilters.push({
      key: 'category',
      label: `Kategori: ${categoryFilter}`,
      clear: () => {
        setCategoryFilter('ALL');
        setPage(1);
      },
    });
  }
  if (statusFilter !== 'ALL') {
    activeFilters.push({
      key: 'status',
      label: `Status: ${TICKET_STATUS_PRESENTATION[statusFilter].label}`,
      clear: () => {
        setStatusFilter('ALL');
        setPage(1);
      },
    });
  }

  return (
    <AppShell>
      <div className="mx-auto max-w-[1100px] px-4 py-7 sm:px-8 sm:py-8">
        <header className="mb-6">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-[22px] font-bold tracking-[-0.03em] text-[#12233f] sm:text-[25px]">
              {pageTitle}
            </h1>
            <span className="rounded-full bg-[#eaf3ff] px-2.5 py-1 text-[10px] font-bold text-[#0b69d1]">
              {archivedTickets.length} Arsip
            </span>
          </div>
          <p className="mt-2 text-[12px] leading-5 text-slate-500">
            {isEmployee
              ? 'Riwayat tiket Anda yang sudah selesai, ditutup, atau ditolak.'
              : 'Tiket yang sudah selesai, ditutup, atau ditolak dalam akses peran Anda.'}
          </p>
        </header>

        <section className="overflow-hidden rounded-xl border border-[#e3eaf3] bg-white">
          <div className="space-y-3 border-b border-[#edf1f6] p-4 sm:p-5">
            <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-[minmax(190px,1.15fr)_minmax(250px,1.25fr)_minmax(150px,0.8fr)_minmax(150px,0.8fr)]">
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
                  placeholder="Cari riwayat tiket..."
                  className="h-9 w-full rounded-md border border-[#dce5ef] pl-9 pr-3 text-[11px] text-[#253754] outline-none placeholder:text-slate-400 focus:border-blue-400"
                />
              </label>

              <fieldset className="flex min-w-0 items-center gap-2 rounded-md border border-[#dce5ef] px-2">
                <legend className="sr-only">Filter rentang tanggal pengajuan</legend>
                <input
                  type="date"
                  value={startDate}
                  max={endDate || undefined}
                  onChange={(event) => {
                    setStartDate(event.target.value);
                    setPage(1);
                  }}
                  aria-label="Tanggal mulai pengajuan"
                  className="h-8 min-w-0 flex-1 bg-transparent text-[10px] text-[#253754] outline-none"
                />
                <span aria-hidden="true" className="text-[10px] text-slate-400">-</span>
                <input
                  type="date"
                  value={endDate}
                  min={startDate || undefined}
                  onChange={(event) => {
                    setEndDate(event.target.value);
                    setPage(1);
                  }}
                  aria-label="Tanggal akhir pengajuan"
                  className="h-8 min-w-0 flex-1 bg-transparent text-[10px] text-[#253754] outline-none"
                />
              </fieldset>

              <label>
                <span className="sr-only">Filter berdasarkan kategori</span>
                <select
                  value={categoryFilter}
                  onChange={(event) => {
                    setCategoryFilter(event.target.value);
                    setPage(1);
                  }}
                  aria-label="Filter berdasarkan kategori"
                  className="h-9 w-full rounded-md border border-[#dce5ef] bg-white px-3 text-[11px] text-[#253754] outline-none focus:border-blue-400"
                >
                  <option value="ALL">Semua Kategori</option>
                  {categories.map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                <span className="sr-only">Filter berdasarkan status akhir</span>
                <select
                  value={statusFilter}
                  onChange={(event) => {
                    const selectedStatus = event.target.value;
                    setStatusFilter(
                      ARCHIVE_STATUSES.find((status) => status === selectedStatus) ?? 'ALL',
                    );
                    setPage(1);
                  }}
                  aria-label="Filter berdasarkan status akhir"
                  className="h-9 w-full rounded-md border border-[#dce5ef] bg-white px-3 text-[11px] text-[#253754] outline-none focus:border-blue-400"
                >
                  <option value="ALL">Semua Status</option>
                  {ARCHIVE_STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {TICKET_STATUS_PRESENTATION[status].label}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                {activeFilters.length > 0 && (
                  <span className="mr-1 text-[9px] font-medium text-slate-500">Filter Aktif:</span>
                )}
                {activeFilters.map((filter) => (
                  <button
                    key={filter.key}
                    type="button"
                    onClick={filter.clear}
                    className="inline-flex max-w-full items-center gap-1 rounded-full bg-[#eaf3ff] px-2 py-1 text-[9px] font-semibold text-[#0b69d1] hover:bg-blue-100"
                    aria-label={`Hapus filter ${filter.label}`}
                  >
                    <span className="truncate">{filter.label}</span>
                    <X aria-hidden="true" size={11} className="shrink-0" />
                  </button>
                ))}
              </div>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="text-[10px] font-semibold text-[#0b69d1] hover:underline"
                >
                  Reset Filter
                </button>
              )}
            </div>
          </div>

          {filteredTickets.length === 0 ? (
            <div className="flex flex-col items-center px-6 py-12 text-center">
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-slate-100 text-slate-500">
                <TicketIcon size={20} />
              </span>
              <h2 className="mt-3 text-[13px] font-bold text-[#253754]">
                {archivedTickets.length === 0
                  ? 'Belum ada tiket dalam riwayat'
                  : 'Tidak ada tiket yang cocok'}
              </h2>
              <p className="mt-1 max-w-sm text-[11px] leading-5 text-slate-500">
                {invalidDateRange
                  ? 'Tanggal mulai harus sama dengan atau lebih awal dari tanggal akhir.'
                  : archivedTickets.length === 0
                    ? 'Tiket selesai, ditutup, atau ditolak akan muncul di sini.'
                    : 'Coba periksa kata kunci pencarian atau ubah filter yang dipilih.'}
              </p>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="mt-3 rounded-md bg-[#0b69d1] px-3 py-2 text-[10px] font-semibold text-white hover:bg-[#095cad]"
                >
                  Bersihkan Semua Filter
                </button>
              )}
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[900px] text-left">
                  <thead className="bg-[#fafcff] text-[9px] uppercase tracking-wide text-slate-400">
                    <tr>
                      <th scope="col" className="px-4 py-3 font-semibold">Ticket ID</th>
                      <th scope="col" className="px-4 py-3 font-semibold">Subjek</th>
                      <th scope="col" className="px-4 py-3 font-semibold">Kategori</th>
                      <th scope="col" className="px-4 py-3 font-semibold">Tanggal Pengajuan</th>
                      <th scope="col" className="px-4 py-3 font-semibold">Tanggal Status Akhir</th>
                      <th scope="col" className="px-4 py-3 font-semibold">Status Akhir</th>
                      <th scope="col" className="px-4 py-3 font-semibold">Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibleTickets.map((ticket) => (
                      <HistoryTicketRow key={ticket.id} ticket={ticket} />
                    ))}
                  </tbody>
                </table>
              </div>

              <footer className="flex flex-col gap-3 border-t border-[#edf1f6] px-4 py-3 text-[10px] text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-5">
                <span>
                  Menampilkan {firstItem}-{lastItem} dari {filteredTickets.length} riwayat tiket
                </span>
                <nav aria-label="Pagination riwayat tiket" className="flex items-center gap-1">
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
            </>
          )}
        </section>
      </div>
    </AppShell>
  );
}
