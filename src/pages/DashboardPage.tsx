import { ArrowRight, BarChart3, CheckCircle2, Clock3, FilePlus2, ListFilter, Search, Ticket, TriangleAlert } from 'lucide-react';
import { TICKET_PRIORITY_PRESENTATION, TICKET_STATUS_PRESENTATION } from '../data/ticketPresentation';
import { useAuth } from '../contexts/AuthContext';
import { useTickets } from '../contexts/TicketContext';
import { AppShell } from '../layouts/AppShell';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';

export function DashboardPage() {
  const { tickets: allTickets } = useTickets();
  const { user } = useAuth();
  const canCreateTicket = user?.role === 'EMPLOYEE' || user?.role === 'SUPER_ADMIN';
  const roleLabel = user?.role === 'SUPER_ADMIN'
    ? 'Super Admin'
    : user?.role === 'IT_GA'
      ? 'IT/GA'
      : user?.role === 'ADMIN'
        ? 'Admin'
        : 'Karyawan';
  const tickets = [...allTickets]
    .sort((left, right) => right.submittedAt.localeCompare(left.submittedAt))
    .slice(0, 3);
  const stats = [
    ['Total Tiket', allTickets.length, user?.role === 'EMPLOYEE' ? 'Tiket Anda' : 'Tiket dalam akses Anda', Ticket, 'bg-blue-50 text-blue-600'],
    ['Menunggu', allTickets.filter((ticket) => ['SUBMITTED', 'UNDER_REVIEW', 'OPEN', 'WAITING_FOR_USER', 'APPROVED'].includes(ticket.status)).length, 'Perlu ditindaklanjuti', Clock3, 'bg-amber-50 text-amber-600'],
    ['Sedang Diproses', allTickets.filter((ticket) => ['FORWARDED_TO_IT_GA', 'IN_PROGRESS'].includes(ticket.status)).length, 'Dalam penanganan tim', BarChart3, 'bg-indigo-50 text-indigo-600'],
    ['Selesai', allTickets.filter((ticket) => ['RESOLVED', 'CLOSED'].includes(ticket.status)).length, 'Tiket telah selesai', CheckCircle2, 'bg-emerald-50 text-emerald-600'],
  ] as const;
  const dateLabel = new Intl.DateTimeFormat('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'Asia/Jakarta',
  }).format(new Date());

  return <AppShell><div className="mx-auto max-w-[1100px] px-5 py-7 sm:px-8 sm:py-8">
    <section className="flex flex-col justify-between gap-5 rounded-xl border border-[#dce9f7] bg-[#edf6ff] p-6 sm:flex-row sm:items-center sm:px-7">
      <div><p className="text-[12px] font-semibold text-[#0b69d1]">{dateLabel} · {roleLabel}</p><h1 className="mt-2 text-[23px] font-bold tracking-[-0.03em] text-[#12233f] sm:text-[26px]">Selamat datang, {user?.name}!</h1><p className="mt-1 text-[12px] text-slate-500">{canCreateTicket ? 'Pantau dan kelola kebutuhan operasional Anda di sini.' : 'Pantau dan tindak lanjuti tiket sesuai akses peran Anda.'}</p></div>
      {canCreateTicket && <Link to="/tickets/create" className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-[#0b69d1] px-4 text-[12px] font-bold text-white shadow-md shadow-blue-200 hover:bg-[#095cad]"><FilePlus2 size={15} /> Buat Tiket Baru</Link>}
    </section>
    <section className="mt-7 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">{stats.map(([label, value, caption, Icon, color]) => <div key={label} className="rounded-xl border border-[#e3eaf3] bg-white p-5"><div className="flex items-center justify-between"><span className="text-[12px] font-semibold text-slate-500">{label}</span><span className={`flex h-9 w-9 items-center justify-center rounded-lg ${color}`}><Icon size={17} /></span></div><div className="mt-5 flex items-end justify-between"><span className="text-[30px] font-bold tracking-[-0.04em] text-[#12233f]">{value}</span><span className="text-[10px] text-slate-400">{caption}</span></div></div>)}</section>
    {canCreateTicket && <section className="mt-7 grid gap-5 lg:grid-cols-2"><QuickAction icon={<TriangleAlert size={19} />} title="Laporkan Masalah" description="Laporkan kerusakan fasilitas, perangkat keras, jaringan kantor, atau kendala operasional harian." link="Laporkan Masalah" to="/tickets/create" /><QuickAction icon={<FilePlus2 size={19} />} title="Ajukan Permintaan" description="Ajukan kebutuhan barang baru, penggantian perlengkapan, lisensi software, atau aset workstation." link="Ajukan Permintaan" to="/tickets/create" /></section>}
    <section className="mt-7 overflow-hidden rounded-xl border border-[#e3eaf3] bg-white"><div className="flex flex-col justify-between gap-4 border-b border-[#edf1f6] p-5 sm:flex-row sm:items-center sm:px-6"><div><div className="flex items-center gap-2"><h2 className="text-[16px] font-bold text-[#12233f]">Tiket Terbaru</h2><span className="rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-blue-600">{tickets.length} tiket</span></div><p className="mt-1 text-[11px] text-slate-400">Daftar permintaan operasional terbaru Anda.</p></div><div className="flex gap-2"><label className="relative"><Search className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" size={14} /><input placeholder="Cari tiket..." className="h-8 w-36 rounded-md border border-[#dce5ef] pl-8 text-[11px] outline-none focus:border-blue-400" /></label><button className="flex h-8 items-center gap-1 rounded-md border border-[#dce5ef] px-2 text-[11px] text-slate-500"><ListFilter size={13} /> Filter</button></div></div><div className="overflow-x-auto"><table className="w-full min-w-[700px] text-left"><thead className="bg-[#fafcff] text-[10px] uppercase tracking-wide text-slate-400"><tr><th className="px-6 py-3 font-semibold">ID Tiket</th><th className="px-4 py-3 font-semibold">Ringkasan</th><th className="px-4 py-3 font-semibold">Tanggal</th><th className="px-4 py-3 font-semibold">Prioritas</th><th className="px-4 py-3 font-semibold">Status</th><th className="px-6 py-3 font-semibold">Aksi</th></tr></thead><tbody className="divide-y divide-[#edf1f6]">{tickets.map((ticket) => {
      const priority = TICKET_PRIORITY_PRESENTATION[ticket.priority];
      const status = TICKET_STATUS_PRESENTATION[ticket.status];
      return (
        <tr key={ticket.id} className="text-[11px] text-slate-500">
          <td className="px-6 py-4 font-bold text-[#0b69d1]">{ticket.ticketNumber}</td>
          <td className="max-w-[260px] px-4 py-4"><div className="font-semibold text-[#253754]">{ticket.subject}</div><div className="mt-1 text-[10px] text-slate-400">{ticket.category}</div></td>
          <td className="whitespace-nowrap px-4 py-4">{formatSubmittedDate(ticket.submittedAt)}</td>
          <td className="px-4 py-4"><span className={`rounded-full px-2 py-1 text-[10px] font-semibold ${priority.className}`}>{priority.label}</span></td>
          <td className="px-4 py-4"><span className={`rounded-full px-2 py-1 text-[10px] font-semibold ${status.className}`}>{status.label}</span></td>
          <td className="px-6 py-4"><Link to={`/tickets/${ticket.id}`} className="font-semibold text-[#0b69d1] hover:underline">Detail</Link></td>
        </tr>
      );
    })}</tbody></table></div></section>
  </div></AppShell>;
}

function formatSubmittedDate(value: string) {
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Jakarta',
  }).format(new Date(value));
}

function QuickAction({ icon, title, description, link, to }: { icon: ReactNode; title: string; description: string; link: string; to: string }) {
  return <div className="rounded-xl border border-[#e3eaf3] bg-white p-5 sm:p-6"><div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-[#0b69d1]">{icon}</div><h2 className="mt-4 text-[16px] font-bold text-[#12233f]">{title}</h2><p className="mt-2 max-w-[420px] text-[12px] leading-5 text-slate-500">{description}</p><div className="mt-5 flex items-center justify-between border-t border-[#edf1f6] pt-4"><span className="text-[10px] text-slate-400">Mulai dalam beberapa langkah</span><Link to={to} className="inline-flex items-center gap-1 text-[11px] font-bold text-[#0b69d1]">{link} <ArrowRight size={13} /></Link></div></div>;
}
