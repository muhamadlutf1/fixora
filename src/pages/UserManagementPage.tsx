import { CheckCircle2, LoaderCircle, UserPlus, UsersRound } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { apiRequest } from '../services/api';
import { ROLE_PRESENTATION } from '../data/rolePresentation';
import { useAuth } from '../contexts/AuthContext';
import { AppShell } from '../layouts/AppShell';
import { USER_ROLES } from '../types/auth';
import type { UserRole } from '../types/auth';

interface ManagedUser {
  id: string;
  employeeId: string;
  email: string;
  name: string;
  department: string;
  jobTitle: string;
  phone: string;
  role: UserRole;
  createdAt: string;
}

interface UserForm {
  fullName: string;
  employeeId: string;
  email: string;
  department: string;
  jobTitle: string;
  phone: string;
  role: UserRole;
  password: string;
  passwordConfirmation: string;
  acceptedTerms: boolean;
}

function emptyForm(): UserForm {
  return {
    fullName: '',
    employeeId: '',
    email: '',
    department: '',
    jobTitle: '',
    phone: '',
    role: 'EMPLOYEE',
    password: '',
    passwordConfirmation: '',
    acceptedTerms: false,
  };
}

function formatCreatedAt(value: string): string {
  return new Intl.DateTimeFormat('id-ID', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Asia/Jakarta',
  }).format(new Date(value));
}

function inputClassName() {
  return 'mt-1.5 h-10 w-full rounded-lg border border-[#d6e0ec] bg-white px-3 text-[12px] text-[#253754] outline-none focus:border-[#2d8be5] focus:ring-2 focus:ring-[#2d8be5]/10';
}

export function UserManagementPage() {
  const { user } = useAuth();
  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [form, setForm] = useState<UserForm>(emptyForm);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [listError, setListError] = useState('');
  const [formError, setFormError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const roleOptions = USER_ROLES.filter(
    (role) => user?.role === 'SUPER_ADMIN' || role !== 'SUPER_ADMIN',
  );

  useEffect(() => {
    let active = true;
    apiRequest<{ users: ManagedUser[] }>('/api/users')
      .then(({ users: loadedUsers }) => {
        if (active) setUsers(loadedUsers);
      })
      .catch((error: unknown) => {
        if (active) {
          setListError(error instanceof Error ? error.message : 'Daftar pengguna gagal dimuat.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const updateField = <K extends keyof UserForm,>(key: K, value: UserForm[K]) => {
    setForm((current) => ({ ...current, [key]: value }));
    setFormError('');
    setSuccessMessage('');
  };

  const submitForm = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError('');
    setSuccessMessage('');
    if (form.password !== form.passwordConfirmation) {
      setFormError('Password dan konfirmasi password tidak sama.');
      return;
    }
    if (form.password.length < 8 || form.password.length > 128) {
      setFormError('Password harus memiliki 8 sampai 128 karakter.');
      return;
    }
    if (!form.acceptedTerms) {
      setFormError('Konfirmasi persetujuan syarat penggunaan wajib dicentang.');
      return;
    }

    setSubmitting(true);
    try {
      const { user: createdUser } = await apiRequest<{ user: ManagedUser }>('/api/users', {
        method: 'POST',
        body: JSON.stringify(form),
      });
      setUsers((current) => [createdUser, ...current]);
      setForm(emptyForm());
      setSuccessMessage(
        `Akun ${createdUser.name} berhasil dibuat. Sampaikan password awal melalui kanal terpisah.`,
      );
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'Akun baru gagal dibuat.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppShell>
      <div className="mx-auto max-w-[1100px] px-5 py-7 sm:px-8 sm:py-8">
        <header className="mb-6">
          <div className="flex items-center gap-2">
            <UsersRound size={20} className="text-[#0b69d1]" />
            <h1 className="text-[22px] font-bold tracking-[-0.03em] text-[#12233f] sm:text-[25px]">
              Manajemen Pengguna
            </h1>
          </div>
          <p className="mt-2 text-[12px] leading-5 text-slate-500">
            Buat akun dan tentukan role pengguna Fixora.
          </p>
        </header>

        <section className="rounded-xl border border-[#e3eaf3] bg-white p-5 sm:p-6">
          <div className="mb-5 flex items-center gap-2">
            <UserPlus size={17} className="text-[#0b69d1]" />
            <h2 className="text-[14px] font-bold text-[#12233f]">Buat Pengguna Baru</h2>
          </div>

          <form onSubmit={submitForm} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <label className="text-[11px] font-semibold text-[#253754]">
                Nama lengkap
                <input required maxLength={160} value={form.fullName} onChange={(event) => updateField('fullName', event.target.value)} className={inputClassName()} autoComplete="name" />
              </label>
              <label className="text-[11px] font-semibold text-[#253754]">
                NIK karyawan
                <input required maxLength={80} value={form.employeeId} onChange={(event) => updateField('employeeId', event.target.value)} className={inputClassName()} />
              </label>
              <label className="text-[11px] font-semibold text-[#253754]">
                Email kantor
                <input required type="email" maxLength={254} value={form.email} onChange={(event) => updateField('email', event.target.value)} className={inputClassName()} autoComplete="email" />
              </label>
              <label className="text-[11px] font-semibold text-[#253754]">
                Departemen
                <input required maxLength={120} value={form.department} onChange={(event) => updateField('department', event.target.value)} className={inputClassName()} />
              </label>
              <label className="text-[11px] font-semibold text-[#253754]">
                Jabatan
                <input required maxLength={120} value={form.jobTitle} onChange={(event) => updateField('jobTitle', event.target.value)} className={inputClassName()} />
              </label>
              <label className="text-[11px] font-semibold text-[#253754]">
                Nomor telepon
                <input required type="tel" maxLength={40} value={form.phone} onChange={(event) => updateField('phone', event.target.value)} className={inputClassName()} autoComplete="tel" />
              </label>
              <label className="text-[11px] font-semibold text-[#253754]">
                Role
                <select
                  value={form.role}
                  onChange={(event) => updateField(
                    'role',
                    USER_ROLES.find((role) => role === event.currentTarget.value) ?? 'EMPLOYEE',
                  )}
                  className={inputClassName()}
                >
                  {roleOptions.map((role) => (
                    <option key={role} value={role}>{ROLE_PRESENTATION[role].label}</option>
                  ))}
                </select>
              </label>
              <label className="text-[11px] font-semibold text-[#253754]">
                Password awal
                <input required type="password" minLength={8} maxLength={128} value={form.password} onChange={(event) => updateField('password', event.target.value)} className={inputClassName()} autoComplete="new-password" />
              </label>
              <label className="text-[11px] font-semibold text-[#253754]">
                Konfirmasi password
                <input required type="password" minLength={8} maxLength={128} value={form.passwordConfirmation} onChange={(event) => updateField('passwordConfirmation', event.target.value)} className={inputClassName()} autoComplete="new-password" />
              </label>
            </div>

            <p className="rounded-lg bg-amber-50 px-3 py-2.5 text-[10px] leading-5 text-amber-800">
              Password awal tidak dikirim otomatis. Sampaikan kepada pengguna melalui kanal terpisah; fitur ganti password belum tersedia.
            </p>

            <label className="flex items-start gap-2 text-[11px] leading-5 text-slate-600">
              <input
                type="checkbox"
                checked={form.acceptedTerms}
                onChange={(event) => updateField('acceptedTerms', event.target.checked)}
                className="mt-0.5 h-4 w-4 shrink-0 accent-[#0b69d1]"
              />
              Saya memastikan pengguna ini telah menyetujui syarat penggunaan Fixora.
            </label>

            {formError && <p role="alert" className="text-[11px] text-red-600">{formError}</p>}
            {successMessage && (
              <p role="status" className="flex items-start gap-2 text-[11px] text-emerald-700">
                <CheckCircle2 size={15} className="mt-0.5 shrink-0" /> {successMessage}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-[#0b69d1] px-4 text-[11px] font-bold text-white hover:bg-[#095cad] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? <LoaderCircle size={15} className="animate-spin" /> : <UserPlus size={15} />}
              {submitting ? 'Membuat akun...' : 'Buat Akun'}
            </button>
          </form>
        </section>

        <section className="mt-6 overflow-hidden rounded-xl border border-[#e3eaf3] bg-white">
          <div className="border-b border-[#edf1f6] px-5 py-4">
            <h2 className="text-[14px] font-bold text-[#12233f]">Pengguna Terdaftar</h2>
            <p className="mt-1 text-[10px] text-slate-400">
              {loading ? 'Memuat daftar pengguna...' : `${users.length} pengguna`}
            </p>
          </div>
          {listError ? (
            <p role="alert" className="px-5 py-6 text-[11px] text-red-600">{listError}</p>
          ) : users.length === 0 && !loading ? (
            <p className="px-5 py-8 text-center text-[11px] text-slate-400">Belum ada pengguna terdaftar.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[800px] text-left">
                <thead className="bg-[#fafcff] text-[9px] uppercase tracking-wide text-slate-400">
                  <tr>
                    <th className="px-5 py-3 font-semibold">Nama / Email</th>
                    <th className="px-4 py-3 font-semibold">NIK</th>
                    <th className="px-4 py-3 font-semibold">Departemen</th>
                    <th className="px-4 py-3 font-semibold">Role</th>
                    <th className="px-5 py-3 font-semibold">Dibuat</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#edf1f6]">
                  {users.map((managedUser) => (
                    <tr key={managedUser.id} className="text-[10px] text-slate-500">
                      <td className="px-5 py-3">
                        <p className="font-semibold text-[#253754]">{managedUser.name}</p>
                        <p className="mt-0.5">{managedUser.email}</p>
                      </td>
                      <td className="px-4 py-3">{managedUser.employeeId}</td>
                      <td className="px-4 py-3">{managedUser.department}</td>
                      <td className="px-4 py-3">
                        <span className="rounded-full bg-blue-50 px-2 py-1 font-semibold text-[#0b69d1]">
                          {ROLE_PRESENTATION[managedUser.role].label}
                        </span>
                      </td>
                      <td className="px-5 py-3 whitespace-nowrap">{formatCreatedAt(managedUser.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </AppShell>
  );
}
