import { Snowflake } from 'lucide-react';

interface LoadingProgressProps {
  step: string;
  pct: number;
}

export function LoadingProgress({ step, pct }: LoadingProgressProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="mx-auto my-12 max-w-md rounded-2xl border border-slate-800 bg-slate-900/80 p-8 text-center backdrop-blur"
    >
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-sky-500/30 bg-sky-500/15">
        <Snowflake className="h-6 w-6 animate-spin text-sky-400" style={{ animationDuration: '3s' }} />
      </div>
      <h2 className="mt-4 text-base font-semibold text-white">Analyzing Sleeper League</h2>
      <p className="mt-1 text-sm text-slate-400">{step}</p>
      <div className="mt-5 h-2 w-full overflow-hidden rounded-full bg-slate-800">
        <div
          className="h-full rounded-full bg-gradient-to-r from-sky-500 to-cyan-300 transition-all duration-300"
          style={{ width: `${Math.max(4, Math.min(100, pct))}%` }}
        />
      </div>
      <p className="tabular-nums mt-2 text-xs text-slate-500">{pct}%</p>
    </div>
  );
}
