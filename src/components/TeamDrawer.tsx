import { X } from 'lucide-react';
import { formatRecord, isPlayoffWeek } from '../lib/evaluator';
import type { LeagueAnalysis, TeamIceSummary } from '../types/sleeper';
import { Avatar } from './Avatar';
import { IceFeed } from './IceFeed';
import { useEscapeKey } from './ui';

interface TeamDrawerProps {
  summary: TeamIceSummary | null;
  analysis: LeagueAnalysis;
  onClose: () => void;
}

export function TeamDrawer({ summary, analysis, onClose }: TeamDrawerProps) {
  useEscapeKey(summary !== null, onClose);
  if (!summary) return null;

  const countsByWeek = new Map<number, { starter: number; bench: number }>();
  for (const e of analysis.events) {
    if (e.rosterId !== summary.team.rosterId) continue;
    let bucket = countsByWeek.get(e.week);
    if (!bucket) {
      bucket = { starter: 0, bench: 0 };
      countsByWeek.set(e.week, bucket);
    }
    if (e.kind === 'starter') bucket.starter += 1;
    else bucket.bench += 1;
  }

  const weekCounts = analysis.scoredWeeks.map((week) => {
    const bucket = countsByWeek.get(week) ?? { starter: 0, bench: 0 };
    return {
      week,
      starter: bucket.starter,
      bench: bucket.bench,
      total: bucket.starter + bucket.bench,
      isPlayoff: isPlayoffWeek(week, analysis.playoffWeekStart),
    };
  });

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-labelledby="team-drawer-title"
    >
      <div
        className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />

      <aside className="relative z-10 flex h-full w-full max-w-3xl flex-col overflow-hidden border-l border-slate-800 bg-[#0b1324] shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-slate-800 px-6 py-5">
          <div className="flex min-w-0 items-center gap-3.5">
            <Avatar src={summary.team.avatarUrl} name={summary.team.teamName} size="lg" />
            <div className="min-w-0">
              <h2 id="team-drawer-title" className="truncate text-xl font-bold text-white">
                {summary.team.teamName}
              </h2>
              <p className="text-sm text-slate-400">
                @{summary.team.managerName}
                <span className="mx-1.5 text-slate-600">•</span>
                <span className="tabular-nums">{formatRecord(summary.team)}</span>
                <span className="mx-1.5 text-slate-600">•</span>
                <span className="tabular-nums">{summary.team.pointsFor.toFixed(2)} PF</span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close team details"
            className="rounded-lg border border-slate-700/80 bg-slate-900 p-2 text-slate-400 transition hover:bg-slate-800 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3">
              <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                Total
              </p>
              <p className="tabular-nums mt-1 text-2xl font-bold text-white">{summary.totalIces}</p>
            </div>
            <div className="rounded-xl border border-amber-500/20 bg-slate-900/70 p-3">
              <p className="text-[11px] font-medium uppercase tracking-wider text-amber-300/80">
                Starters
              </p>
              <p className="tabular-nums mt-1 text-2xl font-bold text-amber-300">
                {summary.starterIces}
              </p>
            </div>
            <div className="rounded-xl border border-sky-500/20 bg-slate-900/70 p-3">
              <p className="text-[11px] font-medium uppercase tracking-wider text-sky-300/80">
                Bench
              </p>
              <p className="tabular-nums mt-1 text-2xl font-bold text-sky-300">
                {summary.benchIces}
              </p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3">
              <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                Reg / PO
              </p>
              <p className="tabular-nums mt-1 text-lg font-bold text-slate-200">
                {summary.regularTotal} <span className="text-slate-600">/</span>{' '}
                {summary.playoffTotal}
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
            <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
              Week-by-Week Activity (All Scored Weeks)
            </h3>
            <div className="flex flex-wrap gap-2">
              {weekCounts.map((wc) => (
                <div
                  key={wc.week}
                  className={`flex min-w-[44px] flex-col items-center rounded-lg border px-2 py-1.5 text-center ${
                    wc.total > 0
                      ? wc.isPlayoff
                        ? 'border-purple-500/40 bg-purple-500/15'
                        : 'border-sky-500/35 bg-sky-500/10'
                      : 'border-slate-800 bg-slate-950/50 opacity-70'
                  }`}
                  title={`Week ${wc.week}: ${wc.starter} starter, ${wc.bench} bench`}
                >
                  <span className="tabular-nums text-[10px] font-medium text-slate-400">
                    W{wc.week}
                  </span>
                  <span
                    className={`tabular-nums text-sm font-bold ${
                      wc.total > 0 ? 'text-white' : 'text-slate-600'
                    }`}
                  >
                    {wc.total}
                  </span>
                  <div className="mt-0.5 flex gap-0.5">
                    {Array.from({ length: Math.min(wc.starter, 4) }).map((_, i) => (
                      <span key={`s-${i}`} className="h-1.5 w-1.5 rounded-full bg-amber-400" />
                    ))}
                    {Array.from({ length: Math.min(wc.bench, 4) }).map((_, i) => (
                      <span key={`b-${i}`} className="h-1.5 w-1.5 rounded-full bg-sky-400" />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <IceFeed events={summary.events} title="Team Ice Events (Current Filter)" />
        </div>
      </aside>
    </div>
  );
}
