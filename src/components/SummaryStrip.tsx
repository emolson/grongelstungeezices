import type { TeamIceSummary } from '../types/sleeper';
import { Avatar } from './Avatar';

interface SummaryStripProps {
  summaries: TeamIceSummary[];
  onSelectTeam: (rosterId: number) => void;
}

export function SummaryStrip({ summaries, onSelectTeam }: SummaryStripProps) {
  let totalIces = 0;
  let starterIces = 0;
  let benchIces = 0;
  let topCount = 0;
  for (const s of summaries) {
    totalIces += s.totalIces;
    starterIces += s.starterIces;
    benchIces += s.benchIces;
    if (s.totalIces > topCount) topCount = s.totalIces;
  }

  const leaders = topCount > 0 ? summaries.filter((s) => s.totalIces === topCount) : [];

  return (
    <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <div className="rounded-2xl border border-slate-800/90 bg-slate-900/75 p-4 backdrop-blur">
        <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
          Total Ices
        </span>
        <p className="tabular-nums mt-2 text-3xl font-bold text-white">{totalIces}</p>
        <p className="mt-1 text-xs text-slate-500">
          Across {summaries.length} team{summaries.length === 1 ? '' : 's'}
        </p>
      </div>

      <div className="rounded-2xl border border-amber-500/20 bg-slate-900/75 p-4 backdrop-blur">
        <span className="text-xs font-medium uppercase tracking-wider text-amber-300/80">
          Starter Ices
        </span>
        <p className="tabular-nums mt-2 text-3xl font-bold text-amber-300">{starterIces}</p>
        <p className="mt-1 text-xs text-slate-500">
          {totalIces > 0 ? `${Math.round((starterIces / totalIces) * 100)}% of total` : 'Any 0 or negative'}
        </p>
      </div>

      <div className="rounded-2xl border border-sky-500/20 bg-slate-900/75 p-4 backdrop-blur">
        <span className="text-xs font-medium uppercase tracking-wider text-sky-300/80">
          Bench Ices
        </span>
        <p className="tabular-nums mt-2 text-3xl font-bold text-sky-300">{benchIces}</p>
        <p className="mt-1 text-xs text-slate-500">
          {totalIces > 0 ? `${Math.round((benchIces / totalIces) * 100)}% of total` : 'Played ≥1 snap, ≤0 pts'}
        </p>
      </div>

      <div className="rounded-2xl border border-slate-800/90 bg-slate-900/75 p-4 backdrop-blur">
        <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
          Most Iced
        </span>
        {leaders.length === 0 ? (
          <>
            <p className="mt-2 text-lg font-semibold text-slate-300">No Ices yet</p>
            <p className="mt-1 text-xs text-slate-500">Every lineup stayed clean</p>
          </>
        ) : leaders.length === 1 ? (
          <button
            type="button"
            onClick={() => onSelectTeam(leaders[0].team.rosterId)}
            className="mt-2 flex w-full items-center gap-2.5 text-left transition hover:opacity-85"
          >
            <Avatar src={leaders[0].team.avatarUrl} name={leaders[0].team.teamName} size="md" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-white">
                {leaders[0].team.teamName}
              </p>
              <p className="tabular-nums text-xs text-rose-300">
                {topCount} ice{topCount === 1 ? '' : 's'} (S: {leaders[0].starterIces}, B:{' '}
                {leaders[0].benchIces})
              </p>
            </div>
          </button>
        ) : (
          <>
            <p className="mt-2 truncate text-sm font-semibold text-white">
              {leaders.length}-way tie ({topCount})
            </p>
            <p className="mt-1 truncate text-xs text-slate-400">
              {leaders.map((l) => l.team.teamName).join(', ')}
            </p>
          </>
        )}
      </div>
    </section>
  );
}
