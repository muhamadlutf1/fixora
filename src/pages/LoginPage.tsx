import { ArrowRight, CheckCircle2, Eye, EyeOff, KeyRound, Mail, ShieldCheck, Sparkles } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import type { FormEvent } from 'react';
import { BrandLogo } from '../components/BrandLogo';
import { useAuth } from '../contexts/AuthContext';

export function LoginPage() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await login(identifier, password, rememberMe);
      navigate('/dashboard');
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Login gagal.');
    } finally {
      setSubmitting(false);
    }
  };
  return (
    <div className="min-h-screen bg-white lg:grid lg:grid-cols-[45%_55%]">
      <section className="relative hidden min-h-screen overflow-hidden bg-[#082343] px-10 py-12 text-white lg:flex lg:flex-col xl:px-14">
        <div className="absolute inset-0 opacity-[0.09]" style={{ backgroundImage: 'linear-gradient(#8bb9e7 1px, transparent 1px), linear-gradient(90deg, #8bb9e7 1px, transparent 1px)', backgroundSize: '36px 36px' }} />
        <div className="relative"><BrandLogo light /><p className="mt-2 pl-[52px] text-[10px] text-blue-200/70">INTERNAL OPERATIONS HUB</p></div>
        <div className="relative my-auto max-w-[470px] py-12">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-blue-300/20 bg-white/10 px-3 py-1.5 text-[10px] font-semibold text-blue-100"><span className="h-1.5 w-1.5 rounded-full bg-emerald-400" /> SISTEM OPERASIONAL AKTIF</div>
          <h1 className="text-[38px] font-bold leading-[1.12] tracking-[-0.04em]">Satu Portal Operasional Kantor</h1>
          <p className="mt-5 max-w-[440px] text-[14px] leading-6 text-blue-100/70">Kelola pelaporan kendala fasilitas kantor, pengajuan aset kerja, dan layanan IT dalam satu sistem terintegrasi.</p>
          <div className="mt-9 space-y-3">
            {[['Respons terukur', 'Pantau progres setiap permintaan secara transparan.', CheckCircle2], ['Tracking real-time', 'Dapatkan pembaruan status tiket secara langsung.', Sparkles], ['Kolaborasi cepat', 'Terhubung dengan tim operasional dalam satu tempat.', ShieldCheck]].map(([title, description, Icon]) => (
              <div key={title as string} className="flex gap-4 rounded-xl border border-white/10 bg-white/[0.06] p-4"><div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-400/15 text-blue-200"><Icon size={16} /></div><div><div className="text-[13px] font-bold">{title as string}</div><div className="mt-1 text-[11px] leading-4 text-blue-100/60">{description as string}</div></div></div>
            ))}
          </div>
        </div>
        <div className="relative flex items-center justify-between text-[10px] text-blue-100/50"><span>● Semua layanan beroperasi normal</span><span>Fixora v1.0 · © 2026</span></div>
      </section>
      <section className="flex min-h-screen items-center justify-center px-5 py-10 sm:px-10">
        <div className="w-full max-w-[460px]">
          <div className="mb-10 flex items-center justify-between"><div className="lg:hidden"><BrandLogo /></div><div className="ml-auto flex items-center gap-2 rounded-full border border-[#dce7f3] px-3 py-1 text-[10px] font-semibold text-slate-500"><ShieldCheck size={13} className="text-[#0b69d1]" /> SECURE ACCESS</div></div>
          <h2 className="text-[28px] font-bold tracking-[-0.035em] text-[#12233f] sm:text-[32px]">Selamat Datang di Fixora</h2>
          <p className="mt-2 text-[13px] text-slate-500">Portal layanan operasional kantor dalam satu tempat.</p>
          <form onSubmit={submit} className="mt-9 space-y-5">
            <label className="block"><span className="text-[13px] font-semibold text-[#253754]">Email Kantor atau NIK Karyawan</span><div className="relative mt-2"><Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#6e8aa7]" size={15} /><input required value={identifier} onChange={(event) => setIdentifier(event.target.value)} autoComplete="username" placeholder="nama@perusahaan.co.id atau EMP-2026-001" className="h-12 w-full rounded-lg border border-[#d6e0ec] pl-10 pr-3 text-[13px] outline-none focus:border-[#2d8be5] focus:ring-2 focus:ring-[#2d8be5]/10" /></div><span className="mt-1.5 block text-[11px] text-slate-400">Gunakan email atau nomor induk karyawan yang terdaftar.</span></label>
            <label className="block"><div className="flex justify-between"><span className="text-[13px] font-semibold text-[#253754]">Kata Sandi</span></div><div className="relative mt-2"><KeyRound className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#6e8aa7]" size={15} /><input required value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="current-password" type={showPassword ? 'text' : 'password'} placeholder="Masukkan kata sandi" className="h-12 w-full rounded-lg border border-[#d6e0ec] pl-10 pr-11 text-[13px] outline-none focus:border-[#2d8be5] focus:ring-2 focus:ring-[#2d8be5]/10" /><button type="button" onClick={() => setShowPassword((value) => !value)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400">{showPassword ? <EyeOff size={16} /> : <Eye size={16} />}</button></div></label>
            <label className="flex items-center gap-2 text-[12px] text-slate-500"><input type="checkbox" checked={rememberMe} onChange={(event) => setRememberMe(event.target.checked)} className="h-4 w-4 accent-[#0b69d1]" /> Ingat saya di perangkat ini</label>
            {error && <p role="alert" className="text-[12px] text-red-600">{error}</p>}
            <button disabled={submitting} className="flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-[#0b69d1] text-[13px] font-bold text-white shadow-[0_8px_16px_rgba(11,105,209,0.2)] hover:bg-[#095cad] disabled:cursor-not-allowed disabled:opacity-60">{submitting ? 'Memproses...' : 'Masuk ke Portal'} {!submitting && <ArrowRight size={15} />}</button>
          </form>
          <p className="mt-8 text-center text-[12px] text-slate-500">Belum punya akun? <Link to="/register" className="font-bold text-[#0b69d1]">Daftar sekarang →</Link></p>
        </div>
      </section>
    </div>
  );
}
