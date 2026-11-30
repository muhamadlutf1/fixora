import type { InputHTMLAttributes } from 'react';

type Props = InputHTMLAttributes<HTMLInputElement>;

export function TextInput(props: Props) {
  return (
    <input
      {...props}
      className="h-11 w-full rounded-lg border border-[#d6e0ec] bg-white pl-10 pr-3 text-[13px] text-[#253754] outline-none transition placeholder:text-slate-400 focus:border-[#2d8be5] focus:ring-2 focus:ring-[#2d8be5]/10"
    />
  );
}
