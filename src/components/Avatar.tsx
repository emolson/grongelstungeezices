import { useState } from 'react';

interface AvatarProps {
  src: string | null;
  name: string;
  size?: 'sm' | 'md' | 'lg';
}

const SIZE_CLASSES = {
  sm: 'h-7 w-7 text-[11px]',
  md: 'h-9 w-9 text-xs',
  lg: 'h-12 w-12 text-sm',
} as const;

export function Avatar({ src, name, size = 'md' }: AvatarProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  if (!src || failedSrc === src) {
    const initials = name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? '')
      .join('');

    return (
      <div
        className={`${SIZE_CLASSES[size]} flex shrink-0 items-center justify-center rounded-full border border-sky-500/30 bg-sky-500/15 font-semibold text-sky-200`}
        aria-hidden="true"
      >
        {initials || '?'}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={name}
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => setFailedSrc(src)}
      className={`${SIZE_CLASSES[size]} shrink-0 rounded-full border border-slate-700/80 bg-slate-800 object-cover`}
    />
  );
}
