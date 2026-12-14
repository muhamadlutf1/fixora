import {
  BarChart3,
  ChevronDown,
  ClipboardList,
  FileClock,
  HelpCircle,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  Settings,
  Ticket,
  X,
} from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import type { ReactNode } from 'react';
import { BrandLogo } from '../components/BrandLogo';
import { useAuth } from '../contexts/AuthContext';
import { useTickets } from '../contexts/TicketContext';

const navigation = [
  { label: 'Dashboard', icon: LayoutDashboard, path: '/dashboard' },
  { label: 'Buat Tiket Baru', icon: Plus, path: '/tickets/create' },
  { label: 'Tiket Saya', icon: Ticket, path: '/tickets/status' },
  { label: 'Riwayat Tiket', icon: FileClock, path: '/tickets/history' },
  { label: 'Laporan', icon: BarChart3, path: '/dashboard' },
];

export function AppShell({ children }: { children: ReactNode }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [logoutError, setLogoutError] = useState('');
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { loading: ticketsLoading, error: ticketsError } = useTickets();
  const breadcrumb =
    location.pathname === '/tickets/history'
      ? 'Riwayat Tiket'
      : location.pathname === '/tickets/status' ||
          (location.pathname.startsWith('/tickets/') &&
            location.pathname !== '/tickets/create' &&
            location.pathname !== '/tickets/history')
        ? 'Status Tiket'
        : 'Dashboard';

  return (
    <div className="min-h-screen bg-[#f7f9fd] text-[#12233f]">
      <aside className={`fixed inset-y-0 left-0 z-40 w-64 border-r border-[#e4ebf4] bg-white px-4 py-5 transition-transform lg:translate-x-0 ${mobileOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="mb-9 flex items-center justify-between px-2">
          <BrandLogo />
          <button onClick={() => setMobileOpen(false)} className="rounded-lg p-2 text-slate-400 lg:hidden" aria-label="Tutup menu"><X size={18} /></button>
        </div>
        <div className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">Menu utama</div>
        <nav className="space-y-1">
          {navigation.map(({ label, icon: Icon, path }) => {
            const active =
              (label === 'Dashboard' && location.pathname === path) ||
              (label === 'Buat Tiket Baru' && location.pathname === path) ||
              (label === 'Tiket Saya' && location.pathname === path) ||
              (label === 'Riwayat Tiket' && location.pathname === path);
            return (
              <Link key={label} to={path} className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-[13px] font-semibold transition ${active ? 'bg-[#eaf3ff] text-[#0b69d1]' : 'text-slate-500 hover:bg-slate-50 hover:text-[#0b69d1]'}`}>
                <Icon size={16} strokeWidth={active ? 2.2 : 1.8} />{label}
              </Link>
            );
          })}
        </nav>
        <div className="mt-8 mb-3 px-3 text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">Pengaturan</div>
        <Link to="/dashboard" className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-[13px] font-semibold text-slate-500 hover:bg-slate-50 hover:text-[#0b69d1]"><Settings size={16} /> Pengaturan</Link>
        <div className="absolute bottom-5 left-4 right-4 border-t border-[#edf1f6] pt-4">
          <button
            type="button"
            onClick={async () => {
              setLogoutError('');
              try {
                await logout();
                navigate('/login');
              } catch (error) {
                setLogoutError(error instanceof Error ? error.message : 'Tidak dapat keluar.');
              }
            }}
            className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-[13px] font-semibold text-slate-500 hover:bg-red-50 hover:text-red-500"
          ><LogOut size={16} /> Keluar</button>
        </div>
      </aside>
      {mobileOpen && <button className="fixed inset-0 z-30 bg-[#12233f]/30 lg:hidden" onClick={() => setMobileOpen(false)} aria-label="Tutup sidebar" />}
      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex h-[79px] items-center justify-between border-b border-[#e4ebf4] bg-white/95 px-5 backdrop-blur sm:px-8">
          <div className="flex items-center gap-3">
            <button onClick={() => setMobileOpen(true)} className="rounded-lg p-2 text-slate-500 lg:hidden" aria-label="Buka menu"><Menu size={20} /></button>
            <div className="hidden items-center gap-2 text-[12px] text-slate-400 sm:flex"><span>Workspace</span><span>/</span><span className="font-semibold text-[#253754]">{breadcrumb}</span></div>
          </div>
          <div className="flex items-center gap-3">
            <button className="hidden rounded-lg p-2 text-slate-400 hover:bg-slate-50 sm:block" aria-label="Bantuan"><HelpCircle size={18} /></button>
            <div className="flex items-center gap-2 border-l border-[#e9eef5] pl-3">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#dbeafe] text-[11px] font-bold text-[#0b69d1]">{user?.name.slice(0, 2).toUpperCase()}</div>
              <div className="hidden text-right sm:block"><div className="text-[12px] font-bold text-[#253754]">{user?.name}</div><div className="text-[10px] text-slate-400">{user?.employeeId}</div></div>
              <ChevronDown size={14} className="text-slate-400" />
            </div>
          </div>
        </header>
        <main>
          {logoutError && <p role="alert" className="bg-red-50 px-5 py-3 text-sm text-red-700">{logoutError}</p>}
          {ticketsLoading && <p className="bg-blue-50 px-5 py-3 text-sm text-blue-700">Memuat tiket...</p>}
          {ticketsError && <p role="alert" className="bg-red-50 px-5 py-3 text-sm text-red-700">Tiket gagal dimuat: {ticketsError}</p>}
          {children}
        </main>
      </div>
    </div>
  );
}
