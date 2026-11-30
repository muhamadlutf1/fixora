import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

type Props = {
  label: string;
  hint: string;
  icon: LucideIcon;
  children: ReactNode;
};

export function FormField({ label, hint, icon: Icon, children }: Props) {
  return (
    <label className="block">
      <span className="text-[13px] font-semibold text-[#253754]">{label} <span className="text-[#0b69d1]">*</span></span>
      <div className="relative mt-2">
        <Icon className="pointer-events-none absolute left-3.5 top-1/2 z-10 -translate-y-1/2 text-[#6e8aa7]" size={15} strokeWidth={1.8} />
        {children}
      </div>
      <span className="mt-1.5 block text-[12px] leading-[18px] text-slate-400">{hint}</span>
    </label>
  );
}
