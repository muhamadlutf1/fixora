import { Eye, EyeOff, LockKeyhole } from 'lucide-react';
import { useState } from 'react';

type Props = {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  required?: boolean;
  autoComplete?: string;
};

export function PasswordInput({ value, onChange, placeholder, required, autoComplete }: Props) {
  const [visible, setVisible] = useState(false);
  return (
    <>
      <LockKeyhole className="pointer-events-none absolute left-3.5 top-1/2 z-10 -translate-y-1/2 text-[#6e8aa7]" size={15} strokeWidth={1.8} />
      <input
        type={visible ? 'text' : 'password'}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        required={required}
        autoComplete={autoComplete}
        className="h-11 w-full rounded-lg border border-[#d6e0ec] bg-white pl-10 pr-11 text-[13px] text-[#253754] outline-none transition placeholder:text-slate-400 focus:border-[#2d8be5] focus:ring-2 focus:ring-[#2d8be5]/10"
      />
      <button type="button" aria-label={visible ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'} onClick={() => setVisible((current) => !current)} className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1.5 text-slate-400 hover:text-[#0b69d1]">
        {visible ? <EyeOff size={16} /> : <Eye size={16} />}
      </button>
    </>
  );
}
