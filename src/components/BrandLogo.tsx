import { Hexagon } from 'lucide-react';

export function BrandLogo({ compact = false, light = false }: { compact?: boolean; light?: boolean }) {
  return (
    <div className="flex items-center gap-3">
      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0b4da2] text-white shadow-[0_5px_12px_rgba(11,77,162,0.2)]">
        <Hexagon size={18} strokeWidth={2.2} />
      </div>
      <div className="leading-none">
        <div className={`text-[20px] font-bold tracking-[-0.04em] ${light ? 'text-white' : 'text-[#12233f]'}`}>Fixora</div>
        {!compact && <div className={`mt-1 text-[10px] font-medium ${light ? 'text-blue-200/70' : 'text-slate-400'}`}>OPERATIONS HUB</div>}
      </div>
    </div>
  );
}
