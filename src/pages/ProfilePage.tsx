import { Mail, ShieldCheck, UserRound } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ROLE_PRESENTATION } from '../data/rolePresentation';
import { useAuth } from '../contexts/AuthContext';
import { AppShell } from '../layouts/AppShell';

function ProfileField({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-[#edf1f6] bg-white px-4 py-3">
      <dt className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">{label}</dt>
      <dd className="mt-1 break-words text-[12px] font-semibold text-[#253754]">{value || 'Belum diisi'}</dd>
    </div>
  );
}

export function ProfilePage() {
  const { user } = useAuth();
  if (!user) return null;
  const role = ROLE_PRESENTATION[user.role];
  const initials = user.name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toLocaleUpperCase('id-ID'))
    .join('');

  return (
    <AppShell>
      <div className="mx-auto max-w-[900px] px-5 py-7 sm:px-8 sm:py-8">
        <header className="mb-6">
          <h1 className="text-[22px] font-bold tracking-[-0.03em] text-[#12233f] sm:text-[25px]">Profil Saya</h1>
          <p className="mt-2 text-[12px] leading-5 text-slate-500">Informasi akun dan peran Anda di Fixora.</p>
        </header>

        <section className="rounded-xl border border-[#e3eaf3] bg-white p-5 sm:p-7">
          <div className="flex flex-col gap-4 border-b border-[#edf1f6] pb-6 sm:flex-row sm:items-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#eaf3ff] text-xl font-bold text-[#0b69d1]">
              {initials || <UserRound size={24} />}
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="break-words text-[18px] font-bold text-[#12233f]">{user.name}</h2>
              <p className="mt-1 break-all text-[12px] text-slate-500">{user.email}</p>
            </div>
            <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1.5 text-[10px] font-bold text-[#0b69d1]">
              <ShieldCheck size={13} /> {role.label}
            </span>
          </div>

          <dl className="mt-5 grid gap-3 sm:grid-cols-2">
            <ProfileField label="Nama lengkap" value={user.name} />
            <ProfileField label="Email kantor" value={user.email} />
            <ProfileField label="NIK karyawan" value={user.employeeId} />
            <ProfileField label="Departemen" value={user.department} />
            <ProfileField label="Jabatan" value={user.jobTitle} />
            <ProfileField label="Nomor telepon" value={user.phone} />
          </dl>
        </section>

        <section className="mt-5 rounded-xl border border-[#dce9f7] bg-[#edf6ff] p-5">
          <h2 className="text-[13px] font-bold text-[#12233f]">Peran dan akses</h2>
          <p className="mt-1 text-[11px] leading-5 text-slate-600">{role.summary}</p>
          <Link to="/settings" className="mt-3 inline-flex text-[11px] font-bold text-[#0b69d1] hover:underline">
            Lihat pengaturan akses
          </Link>
        </section>

        <p className="mt-4 flex items-center gap-2 text-[10px] text-slate-400">
          <Mail size={12} /> Untuk mengubah data profil, hubungi administrator Fixora.
        </p>
      </div>
    </AppShell>
  );
}
