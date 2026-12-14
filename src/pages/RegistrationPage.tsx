import { BriefcaseBusiness, Building2, Check, ChevronDown, Mail, Phone, UserRound } from 'lucide-react';
import { useState } from 'react';
import type { FormEvent } from 'react';
import { BrandLogo } from '../components/BrandLogo';
import { FormField } from '../components/forms/FormField';
import { PasswordInput } from '../components/forms/PasswordInput';
import { TextInput } from '../components/forms/TextInput';
import { RegistrationLayout } from '../layouts/RegistrationLayout';
import { useRegistrationForm } from '../hooks/useRegistrationForm';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';

export function RegistrationPage() {
  const { values, update } = useRegistrationForm();
  const { register } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    if (values.password.length < 8) {
      setError('Kata sandi harus memiliki minimal 8 karakter.');
      return;
    }
    if (values.password !== values.confirmation) {
      setError('Konfirmasi kata sandi tidak cocok.');
      return;
    }

    setSubmitting(true);
    try {
      await register({
        fullName: values.fullName,
        employeeId: values.employeeId,
        email: values.email,
        department: values.department,
        jobTitle: values.jobTitle,
        phone: values.phone,
        password: values.password,
        acceptedTerms: values.acceptedTerms,
      });
      navigate('/dashboard');
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Pendaftaran gagal.');
    } finally {
      setSubmitting(false);
    }
  };
  return (
    <RegistrationLayout>
      <main className="mx-auto max-w-[820px] px-5 py-10 sm:px-10 sm:py-12">
        <section className="text-center">
          <div className="mb-5 flex justify-center sm:hidden"><BrandLogo /></div>
          <h1 className="text-[28px] font-bold tracking-[-0.035em] text-[#12233f] sm:text-[32px]">Buat Akun Fixora</h1>
          <p className="mx-auto mt-3 max-w-[570px] text-[13px] leading-5 text-slate-500">Lengkapi data karyawan Anda untuk mendapatkan akses ke seluruh layanan operasional Fixora.</p>
        </section>

        <section className="mt-9 flex gap-4 rounded-xl border border-[#cfe0f4] bg-[#eef6ff] p-5 text-[#24527d]">
          <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#d7eaff] text-[#0b69d1]"><Check size={16} /></div>
          <div><h2 className="text-[13px] font-bold">Pendaftaran akun karyawan</h2><p className="mt-1 text-[12px] leading-5 text-[#5b7592]">Gunakan data sesuai kartu identitas korporat dan pastikan email menggunakan domain resmi instansi atau perusahaan.</p></div>
        </section>

        <form onSubmit={submit} className="mt-7 grid grid-cols-1 gap-x-5 gap-y-5 sm:grid-cols-2">
          <FormField label="Nama Lengkap" hint="Sesuai kartu identitas korporat resmi." icon={UserRound}><TextInput required autoComplete="name" value={values.fullName} onChange={(e) => update('fullName', e.target.value)} /></FormField>
          <FormField label="Nomor Induk Karyawan / NIK" hint="Contoh format: EMP-YYYY-XXX" icon={BriefcaseBusiness}><TextInput required value={values.employeeId} onChange={(e) => update('employeeId', e.target.value)} /></FormField>
          <FormField label="Email Kantor" hint="Gunakan domain resmi instansi / perusahaan." icon={Mail}><TextInput required autoComplete="email" type="email" value={values.email} onChange={(e) => update('email', e.target.value)} /></FormField>
          <FormField label="Pilihan Departemen" hint="Sesuai penempatan unit divisi Anda." icon={Building2}>
            <select required value={values.department} onChange={(e) => update('department', e.target.value)} className="h-11 w-full appearance-none rounded-lg border border-[#d6e0ec] bg-white pl-10 pr-10 text-[13px] text-[#253754] outline-none focus:border-[#2d8be5]">
              <option value="">Pilih Departemen Unit Kerja</option><option>Information Technology</option><option>Human Resources</option><option>Finance</option><option>Operations</option>
            </select><ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
          </FormField>
          <FormField label="Jabatan / Job Title" hint="Struktur peran resmi dalam divisi." icon={BriefcaseBusiness}><TextInput required value={values.jobTitle} onChange={(e) => update('jobTitle', e.target.value)} /></FormField>
          <FormField label="Nomor WhatsApp / Ext Kantor" hint="Untuk koordinasi penanganan tiket darurat." icon={Phone}><TextInput required type="tel" autoComplete="tel" value={values.phone} onChange={(e) => update('phone', e.target.value)} /></FormField>
          <FormField label="Kata Sandi" hint="Minimal 8 karakter kombinasi." icon={BriefcaseBusiness}><PasswordInput required autoComplete="new-password" value={values.password} onChange={(value) => update('password', value)} placeholder="Minimal 8 karakter kombinasi" /></FormField>
          <FormField label="Konfirmasi Kata Sandi" hint="Pastikan kedua kata sandi identik." icon={BriefcaseBusiness}><PasswordInput required autoComplete="new-password" value={values.confirmation} onChange={(value) => update('confirmation', value)} placeholder="Ulangi kata sandi Anda" /></FormField>

          <label className="col-span-full flex items-start gap-3 text-[12px] leading-5 text-slate-500">
            <input required type="checkbox" checked={values.acceptedTerms} onChange={(e) => update('acceptedTerms', e.target.checked)} className="mt-1 h-4 w-4 accent-[#0b69d1]" />
            <span>Saya menyetujui <a className="font-semibold text-[#0b69d1]" href="#terms">Syarat & Ketentuan</a> dan <a className="font-semibold text-[#0b69d1]" href="#privacy">Kebijakan Privasi</a> Fixora.</span>
          </label>
          {error && <p role="alert" className="col-span-full text-[12px] text-red-600">{error}</p>}
          <button disabled={submitting} type="submit" className="col-span-full h-11 rounded-lg bg-[#0b69d1] text-[13px] font-bold text-white shadow-[0_8px_16px_rgba(11,105,209,0.2)] transition hover:bg-[#095cad] disabled:cursor-not-allowed disabled:opacity-60">{submitting ? 'Mendaftarkan...' : 'Daftar Sekarang'} <span className="ml-2">→</span></button>
        </form>

        <p className="mt-7 text-center text-[13px] text-slate-500">Sudah punya akun? <a className="font-bold text-[#0b69d1]" href="/login">Masuk ke Fixora →</a></p>
      </main>
    </RegistrationLayout>
  );
}
