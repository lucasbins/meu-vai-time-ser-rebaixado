import { useState } from 'react';

interface TeamCrestProps {
  logo: string;
  name: string;
  abbreviation: string;
  size?: 'sm' | 'md' | 'lg';
}

const SIZE_CLASSES: Record<NonNullable<TeamCrestProps['size']>, string> = {
  sm: 'h-6 w-6 text-[10px]',
  md: 'h-8 w-8 text-xs',
  lg: 'h-14 w-14 text-base',
};

export function TeamCrest({
  logo,
  name,
  abbreviation,
  size = 'sm',
}: TeamCrestProps) {
  const [failed, setFailed] = useState(false);

  if (!logo || failed) {
    return (
      <span
        title={name}
        className={`inline-flex shrink-0 items-center justify-center rounded-full border border-slate-700 bg-slate-800 font-bold tracking-tight text-slate-200 ${SIZE_CLASSES[size]}`}
      >
        {abbreviation.slice(0, 3)}
      </span>
    );
  }

  return (
    <img
      src={logo}
      alt={`Escudo ${name}`}
      loading="lazy"
      onError={() => setFailed(true)}
      className={`shrink-0 object-contain drop-shadow-sm ${SIZE_CLASSES[size]}`}
    />
  );
}
