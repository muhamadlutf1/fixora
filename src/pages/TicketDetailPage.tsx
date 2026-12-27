import {
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  Circle,
  FileText,
  MapPin,
  MessageCircle,
  Paperclip,
  Send,
  UserRound,
} from 'lucide-react';
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useTickets } from '../contexts/TicketContext';
import { TICKET_PRIORITY_PRESENTATION, TICKET_STATUS_PRESENTATION } from '../data/ticketPresentation';
import { AppShell } from '../layouts/AppShell';
import type { Ticket, TicketComment } from '../types/tickets';

function formatDateTime(value: string) {
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Asia/Jakarta',
  }).format(new Date(value));
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    timeZone: 'Asia/Jakarta',
  }).format(new Date(value));
}

function formatFileSize(fileSize: number) {
  if (fileSize < 1024) {
    return `${fileSize} B`;
  }
  if (fileSize < 1024 * 1024) {
    return `${Math.round(fileSize / 1024)} KB`;
  }
  return `${(fileSize / (1024 * 1024)).toFixed(1)} MB`;
}

function getTicketTypeLabel(ticket: Ticket) {
  return ticket.type === 'IT_SUPPORT' ? 'IT Support' : 'General Affairs';
}

function getInitials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toLocaleUpperCase('id-ID'))
    .join('');
}

function DetailItem({
  label,
  value,
  icon: Icon,
}: {
  label: string;
  value: string;
  icon?: typeof CalendarDays;
}) {
  return (
    <div className="min-w-0">
      <dt className="flex items-center gap-1.5 text-[10px] font-medium text-slate-400">
        {Icon && <Icon aria-hidden="true" size={12} />}
        {label}
      </dt>
      <dd className="mt-1 break-words text-[11px] font-semibold leading-5 text-[#253754]">
        {value}
      </dd>
    </div>
  );
}

function CommentItem({ comment }: { comment: TicketComment }) {
  const isEmployee = comment.senderRole === 'EMPLOYEE';
  const senderRoleLabel =
    comment.senderRole === 'SUPER_ADMIN'
      ? 'Super Admin'
      : comment.senderRole === 'ADMIN'
      ? 'Admin'
      : comment.senderRole === 'IT_GA' || comment.senderRole === 'SUPPORT'
        ? 'IT/GA'
        : 'Karyawan';

  return (
    <li className={`flex gap-2.5 ${isEmployee ? 'flex-row-reverse' : ''}`}>
      <span
        aria-hidden="true"
        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[9px] font-bold ${
          isEmployee ? 'bg-[#dbeafe] text-[#0b69d1]' : 'bg-emerald-50 text-emerald-700'
        }`}
      >
        {getInitials(comment.sender)}
      </span>
      <div className={`min-w-0 max-w-[90%] ${isEmployee ? 'text-right' : ''}`}>
        <div className={`mb-1 flex flex-wrap items-center gap-2 ${isEmployee ? 'justify-end' : ''}`}>
          <span className="text-[10px] font-bold text-[#253754]">{comment.sender}</span>
          <span className="text-[9px] text-slate-400">
            {senderRoleLabel} · {formatDateTime(comment.createdAt)}
          </span>
        </div>
        <p
          className={`whitespace-pre-wrap break-words rounded-xl px-3 py-2.5 text-left text-[11px] leading-5 ${
            isEmployee
              ? 'rounded-tr-sm bg-[#eaf3ff] text-[#253754]'
              : 'rounded-tl-sm border border-[#edf1f6] bg-white text-slate-600'
          }`}
        >
          {comment.message}
        </p>
      </div>
    </li>
  );
}

export function TicketDetailPage() {
  const { ticketId } = useParams();
  const { getTicketById, addTicketComment } = useTickets();
  const ticket = ticketId ? getTicketById(ticketId) : undefined;
  const [message, setMessage] = useState('');
  const [commentError, setCommentError] = useState('');
  const [commentSubmitting, setCommentSubmitting] = useState(false);

  if (!ticket) {
    return (
      <AppShell>
        <div className="mx-auto max-w-[760px] px-5 py-8 sm:px-8">
          <Link
            to="/tickets/status"
            className="inline-flex items-center gap-2 text-[11px] font-semibold text-[#0b69d1] hover:underline"
          >
            <ArrowLeft size={14} />
            Kembali ke Status Tiket
          </Link>
          <section className="mt-5 rounded-xl border border-[#e3eaf3] bg-white px-6 py-12 text-center">
            <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-slate-100 text-slate-500">
              <FileText size={20} />
            </span>
            <h1 className="mt-3 text-[16px] font-bold text-[#12233f]">Tiket tidak ditemukan</h1>
            <p className="mx-auto mt-1 max-w-sm text-[11px] leading-5 text-slate-500">
              Tiket ini tidak tersedia pada data lokal. Periksa kembali tautan atau pilih tiket
              dari daftar Status Tiket.
            </p>
          </section>
        </div>
      </AppShell>
    );
  }

  const status = TICKET_STATUS_PRESENTATION[ticket.status];
  const priority = TICKET_PRIORITY_PRESENTATION[ticket.priority];
  const timeline = [...ticket.timeline].sort((left, right) =>
    left.createdAt.localeCompare(right.createdAt),
  );
  const comments = [...ticket.comments].sort((left, right) =>
    left.createdAt.localeCompare(right.createdAt),
  );
  const requestDetails = ticket.requestDetails;
  const detailItems = [
    { label: 'Jenis permintaan', value: getTicketTypeLabel(ticket), icon: FileText },
    { label: 'Kategori', value: ticket.category, icon: FileText },
    { label: 'Tanggal pengajuan', value: formatDateTime(ticket.submittedAt), icon: CalendarDays },
    { label: 'Pemohon', value: ticket.requester.name, icon: UserRound },
    { label: 'Email pemohon', value: ticket.requester.email },
    ...(requestDetails?.location
      ? [{ label: 'Lokasi', value: requestDetails.location, icon: MapPin }]
      : []),
    ...(requestDetails?.contactPhone
      ? [{ label: 'Nomor kontak', value: requestDetails.contactPhone }]
      : []),
    ...(requestDetails?.assetId
      ? [{ label: 'ID aset terkait', value: requestDetails.assetId }]
      : []),
    ...(requestDetails?.itemName
      ? [{ label: 'Barang yang diminta', value: requestDetails.itemName }]
      : []),
    ...(requestDetails?.quantity
      ? [{ label: 'Jumlah', value: String(requestDetails.quantity) }]
      : []),
    ...(requestDetails?.estimatedNeededAt
      ? [{ label: 'Tanggal dibutuhkan', value: formatDate(requestDetails.estimatedNeededAt) }]
      : []),
  ];

  const submitComment = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmedMessage = message.trim();
    if (!trimmedMessage) {
      setCommentError('Tulis pesan sebelum mengirim.');
      return;
    }

    setCommentSubmitting(true);
    try {
      await addTicketComment(ticket.id, trimmedMessage);
      setMessage('');
      setCommentError('');
    } catch (error) {
      setCommentError(
        error instanceof Error ? error.message : 'Pesan tidak dapat disimpan. Coba lagi.',
      );
    } finally {
      setCommentSubmitting(false);
    }
  };

  return (
    <AppShell>
      <div className="mx-auto max-w-[1000px] px-4 py-6 sm:px-8 sm:py-8">
        <Link
          to="/tickets/status"
          className="mb-4 inline-flex items-center gap-2 text-[11px] font-semibold text-[#0b69d1] hover:underline"
        >
          <ArrowLeft size={14} />
          Kembali ke Status Tiket
        </Link>

        <article className="overflow-hidden rounded-xl border border-[#e3eaf3] bg-white">
          <header className="border-b border-[#edf1f6] p-4 sm:p-6">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="mr-1 text-[13px] font-bold text-[#12233f] sm:text-[15px]">
                {ticket.ticketNumber}
              </h1>
              <span className={`rounded-full px-2.5 py-1 text-[9px] font-semibold ${status.className}`}>
                {status.label}
              </span>
              <span className={`rounded-full px-2.5 py-1 text-[9px] font-semibold ${priority.className}`}>
                Prioritas: {priority.label}
              </span>
            </div>
            <p className="mt-3 text-[10px] font-semibold text-[#0b69d1]">{ticket.category}</p>
            <h2 className="mt-1.5 break-words text-[17px] font-bold leading-6 tracking-[-0.02em] text-[#12233f] sm:text-[20px] sm:leading-7">
              {ticket.subject}
            </h2>
          </header>

          <div className="space-y-5 p-4 sm:space-y-6 sm:p-6">
            <section aria-labelledby="ticket-timeline-heading">
              <div className="mb-3 flex items-center gap-2">
                <CheckCircle2 aria-hidden="true" size={15} className="text-[#0b69d1]" />
                <h3 id="ticket-timeline-heading" className="text-[12px] font-bold text-[#253754]">
                  Timeline Progres Tiket
                </h3>
              </div>
              {timeline.length > 0 ? (
                <ol className="flex flex-col sm:flex-row sm:items-start">
                  {timeline.map((event, index) => {
                    const eventPresentation = TICKET_STATUS_PRESENTATION[event.status];
                    return (
                      <li
                        key={event.id}
                        className="relative flex gap-3 pb-4 last:pb-0 sm:flex-1 sm:flex-col sm:items-center sm:pb-0 sm:text-center"
                      >
                        {index < timeline.length - 1 && (
                          <span
                            aria-hidden="true"
                            className="absolute left-[7px] top-4 h-[calc(100%-8px)] w-px bg-[#dce8f6] sm:left-[calc(50%+8px)] sm:right-[calc(-50%+8px)] sm:top-[7px] sm:h-px sm:w-auto"
                          />
                        )}
                        <span
                          aria-hidden="true"
                          className={`relative z-10 mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full ${
                            index === timeline.length - 1
                              ? 'bg-[#0b69d1] text-white'
                              : 'bg-[#eaf3ff] text-[#0b69d1]'
                          }`}
                        >
                          {index === timeline.length - 1 ? (
                            <CheckCircle2 size={12} />
                          ) : (
                            <Circle size={6} fill="currentColor" />
                          )}
                        </span>
                        <div className="min-w-0 flex-1 sm:mt-2 sm:w-full sm:flex-none">
                          <div>
                            <p className="break-words text-[11px] font-semibold text-[#253754]">
                              {eventPresentation.label}
                            </p>
                            <p className="mt-0.5 break-words text-[10px] leading-4 text-slate-500">
                              {event.description}
                            </p>
                            <p className="mt-1 text-[9px] text-slate-400">
                              Oleh {event.createdBy}
                            </p>
                          </div>
                          <time
                            dateTime={event.createdAt}
                            className="mt-1 block shrink-0 text-[9px] text-slate-400 sm:mt-1 sm:text-center"
                          >
                            {formatDateTime(event.createdAt)}
                          </time>
                        </div>
                      </li>
                    );
                  })}
                </ol>
              ) : (
                <p className="rounded-lg bg-slate-50 px-3 py-2.5 text-[10px] text-slate-500">
                  Belum ada riwayat progres untuk tiket ini.
                </p>
              )}
            </section>

            <section
              aria-label="Status saat ini"
              className="flex gap-2.5 rounded-lg border border-[#dce9f7] bg-[#f3f8ff] p-3"
            >
              <span className="mt-0.5 h-2 w-2 shrink-0 rounded-full bg-[#0b69d1]" />
              <p className="break-words text-[10px] leading-5 text-[#38506e]">
                <span className="font-bold text-[#253754]">Status saat ini: </span>
                {timeline.at(-1)?.description ?? status.label}
              </p>
            </section>

            <section aria-labelledby="ticket-information-heading">
              <h3 id="ticket-information-heading" className="mb-3 text-[12px] font-bold text-[#253754]">
                Informasi Tiket
              </h3>
              <dl className="grid grid-cols-1 gap-x-5 gap-y-4 rounded-lg border border-[#edf1f6] bg-[#fafcff] p-3 sm:grid-cols-2 lg:grid-cols-3 sm:p-4">
                {detailItems.map((item) => (
                  <DetailItem key={item.label} {...item} />
                ))}
              </dl>
            </section>

            <section aria-labelledby="ticket-description-heading">
              <h3 id="ticket-description-heading" className="mb-2 text-[12px] font-bold text-[#253754]">
                Deskripsi
              </h3>
              <p className="whitespace-pre-wrap break-words rounded-lg border border-[#edf1f6] px-3 py-3 text-[11px] leading-5 text-slate-600">
                {ticket.description}
              </p>
              {requestDetails?.reason && (
                <p className="mt-2 text-[10px] leading-5 text-slate-500">
                  <span className="font-semibold text-[#253754]">Alasan permintaan: </span>
                  {requestDetails.reason}
                </p>
              )}
            </section>

            <section aria-labelledby="ticket-attachments-heading">
              <div className="mb-3 flex items-center gap-2">
                <Paperclip aria-hidden="true" size={14} className="text-slate-500" />
                <h3 id="ticket-attachments-heading" className="text-[12px] font-bold text-[#253754]">
                  Lampiran &amp; Bukti Diagnostik ({ticket.attachments.length} File)
                </h3>
              </div>
              {ticket.attachments.length > 0 ? (
                <ul className="grid gap-2 sm:grid-cols-2">
                  {ticket.attachments.map((attachment) => (
                    <li
                      key={attachment.id}
                      className="flex min-w-0 items-center gap-3 rounded-lg border border-[#e5ebf3] p-3"
                    >
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-blue-50 text-[#0b69d1]">
                        <FileText size={16} />
                      </span>
                      <div className="min-w-0">
                        {attachment.storageKey ? (
                          <a
                            href={`/api/tickets/${encodeURIComponent(ticket.id)}/attachments/${encodeURIComponent(attachment.id)}`}
                            className="break-words text-[10px] font-semibold text-[#0b69d1] hover:underline"
                          >
                            {attachment.fileName}
                          </a>
                        ) : (
                          <p className="break-words text-[10px] font-semibold text-[#253754]">
                            {attachment.fileName}
                          </p>
                        )}
                        <p className="mt-1 text-[9px] text-slate-400">
                          {formatFileSize(attachment.fileSize)} · {attachment.fileType || 'File'}
                          {!attachment.storageKey && ' · Berkas belum tersimpan'}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="rounded-lg border border-dashed border-[#dce5ef] px-3 py-3 text-[10px] text-slate-400">
                  Tidak ada lampiran pada tiket ini.
                </p>
              )}
            </section>

            <section aria-labelledby="ticket-comments-heading">
              <div className="mb-3 flex items-center gap-2">
                <MessageCircle aria-hidden="true" size={14} className="text-[#0b69d1]" />
                <h3 id="ticket-comments-heading" className="text-[12px] font-bold text-[#253754]">
                  Aktivitas &amp; Percakapan Teknis
                </h3>
              </div>
              {comments.length > 0 ? (
                <ol className="space-y-4">
                  {comments.map((comment) => (
                    <CommentItem key={comment.id} comment={comment} />
                  ))}
                </ol>
              ) : (
                <p className="rounded-lg border border-dashed border-[#dce5ef] px-3 py-3 text-[10px] leading-5 text-slate-400">
                  Belum ada percakapan pada tiket ini.
                </p>
              )}

              <form onSubmit={submitComment} className="mt-4">
                <label htmlFor="ticket-comment" className="sr-only">
                  Tulis balasan atau catatan tambahan
                </label>
                <textarea
                  id="ticket-comment"
                  value={message}
                  onChange={(event) => {
                    setMessage(event.target.value);
                    if (commentError) setCommentError('');
                  }}
                  rows={3}
                  placeholder="Tulis balasan atau catatan tambahan untuk teknisi..."
                  className="w-full resize-y rounded-lg border border-[#dce5ef] px-3 py-2.5 text-[11px] leading-5 text-[#253754] outline-none placeholder:text-slate-400 focus:border-blue-400"
                />
                <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <p aria-live="polite" className="text-[10px] text-red-600">
                    {commentError}
                  </p>
                  <button
                    type="submit"
                    disabled={!message.trim() || commentSubmitting}
                    className="inline-flex h-9 items-center justify-center gap-2 self-end rounded-md bg-[#0b69d1] px-3 text-[10px] font-bold text-white hover:bg-[#095cad] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {commentSubmitting ? 'Mengirim...' : 'Kirim Pesan'}
                    <Send aria-hidden="true" size={13} />
                  </button>
                </div>
              </form>
            </section>
          </div>
        </article>
      </div>
    </AppShell>
  );
}
