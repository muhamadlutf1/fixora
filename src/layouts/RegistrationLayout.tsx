import { CircleHelp, LogIn } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { ReactNode } from 'react';
import { BrandLogo } from '../components/BrandLogo';

export function RegistrationLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-[#f7faff] text-[#12233f]">
      <header className="flex h-[65px] items-center justify-between border-b border-[#e7edf5] bg-white px-6 sm:px-12">
        <BrandLogo compact />
        <nav className="flex items-center gap-4 text-[12px] font-medium text-slate-500 sm:gap-7 sm:text-[13px]">
          <Link className="inline-flex items-center gap-2 hover:text-[#0b69d1]" to="/register">
            <CircleHelp size={15} /> Bantuan
          </Link>
          <span className="h-4 w-px bg-[#dce5ef]" />
          <Link className="inline-flex items-center gap-2 hover:text-[#0b69d1]" to="/login">
            <LogIn size={14} /> Masuk
          </Link>
        </nav>
      </header>
      {children}
      <footer className="flex flex-col gap-2 border-t border-[#e7edf5] bg-white px-6 py-4 text-[11px] text-slate-400 sm:flex-row sm:items-center sm:justify-between sm:px-12">
        <span>© 2026 Fixora Corporation. All rights reserved.</span>
        <span className="flex gap-4"><a href="#privacy">Kebijakan Privasi</a><a href="#terms">Syarat & Ketentuan</a><a href="#security">Keamanan</a></span>
      </footer>
    </div>
  );
}
