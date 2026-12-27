import { ArrowRight, Check, ShieldCheck, UserRound } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ROLE_PRESENTATION } from '../data/rolePresentation';
import { useAuth } from '../contexts/AuthContext';
import { AppShell } from '../layouts/AppShell';

export function SettingsPage() {
  const { user } = useAuth();
  if (!user) return null;
  const role = ROLE_PRESENTATION[user.role];

  return (
    <AppShell>
      <div className="mx-auto max-w-[900px] px-5 py-7 sm:px-8 sm:py-8">
        <header className="mb-6">
          <h1 className="text-[22px] font-bold tracking-[-0.03em] text-[#12233f] sm:text-[25px]">Pengaturan</h1>
          <p className="mt-2 text-[12px] leading-5 text-slate-500">Pengaturan akun dan akses sesuai peran Anda.</p>
        </header>

        <section className="rounded-xl border border-[#e3eaf3] bg-white p-5 sm:p-6">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-[#0b69d1]">
              <ShieldCheck size={18} />
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-[14px] font-bold text-[#12233f]">Akses {role.label}</h2>
                <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[9px] font-bold text-emerald-700">Aktif</span>
              </div>
              <p className="mt-1 text-[11px] leading-5 text-slate-500">{role.summary}</p>
            </div>
          </div>

          <ul className="mt-5 grid gap-2 border-t border-[#edf1f6] pt-4 sm:grid-cols-2">
            {role.access.map((access) => (
              <li key={access} className="flex items-start gap-2 text-[11px] leading-5 text-[#253754]">
                <Check size={14} className="mt-0.5 shrink-0 text-emerald-600" />
                {access}
              </li>
            ))}
          </ul>
          <p className="mt-4 rounded-lg bg-slate-50 px-3 py-2.5 text-[10px] leading-5 text-slate-500">
            Peran dan hak akses dikelola oleh administrator. Hubungi administrator jika akses Anda perlu diubah.
          </p>
        </section>

        <section className="mt-5 rounded-xl border border-[#e3eaf3] bg-white p-5 sm:p-6">
          <h2 className="text-[14px] font-bold text-[#12233f]">Akun</h2>
          <p className="mt-1 text-[11px] text-slate-500">Lihat informasi identitas yang digunakan di Fixora.</p>
          <Link
            to="/profile"
            className="mt-4 flex items-center justify-between rounded-lg border border-[#edf1f6] px-4 py-3 transition hover:border-blue-200 hover:bg-blue-50/50"
          >
            <span className="flex items-center gap-3">
              <UserRound size={16} className="text-[#0b69d1]" />
              <span>
                <span className="block text-[11px] font-bold text-[#253754]">Profil Saya</span>
                <span className="mt-0.5 block text-[10px] text-slate-400">{user.email}</span>
              </span>
            </span>
            <ArrowRight size={15} className="text-slate-400" />
          </Link>
        </section>
      </div>
    </AppShell>
  );
}
