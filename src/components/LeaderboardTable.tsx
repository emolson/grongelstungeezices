import { useMemo } from 'react';
import { ChevronRight } from 'lucide-react';
import { formatRecord } from '../lib/evaluator';
import type { TeamIceSummary } from '../types/sleeper';
import { Avatar } from './Avatar';
import { SortIcon, useSort } from './ui';

type SortKey = 'total' | 'starter' | 'bench' | 'regular' | 'playoffs' | 'name';

const COLUMNS: Array<{
  key: SortKey;
  label: string;
  align?: 'right';
  hoverClass: string;
  playoffsOnly?: boolean;
}> = [
  { key: 'name', label: 'Team', hoverClass: 'hover:text-white' },
  { key: 'total', label: 'Total Ices', hoverClass: 'hover:text-white' },
  { key: 'starter', label: 'Starters', align: 'right', hoverClass: 'hover:text-amber-300' },
  { key: 'bench', label: 'Bench', align: 'right', hoverClass: 'hover:text-sky-300' },
  { key: 'regular', label: 'Reg', align: 'right', hoverClass: 'hover:text-white' },
  { key: 'playoffs', label: 'PO', align: 'right', hoverClass: 'hover:text-white', playoffsOnly: true },
];

interface LeaderboardTableProps {
  summaries: TeamIceSummary[];
  hasPlayoffs: boolean;
  selectedRosterId: number | null;
  onSelectTeam: (rosterId: number) => void;
}

export function LeaderboardTable({
  summaries,
  hasPlayoffs,
  selectedRosterId,
  onSelectTeam,
}: LeaderboardTableProps) {
  const { sortKey, sortDir, toggleSort } = useSort<SortKey>('total', 'desc', (key) =>
    key === 'name' ? 'asc' : 'desc'
  );

  const maxTotal = useMemo(
    () => Math.max(1, ...summaries.map((s) => s.totalIces)),
    [summaries]
  );

  const sorted = useMemo(() => {
    return [...summaries].sort((a, b) => {
      let cmp = 0;
      switch (sortKey) {
        case 'total':
          cmp = a.totalIces - b.totalIces || a.starterIces - b.starterIces;
          break;
        case 'starter':
          cmp = a.starterIces - b.starterIces || a.totalIces - b.totalIces;
          break;
        case 'bench':
          cmp = a.benchIces - b.benchIces || a.totalIces - b.totalIces;
          break;
        case 'regular':
          cmp = a.regularTotal - b.regularTotal;
          break;
        case 'playoffs':
          cmp = a.playoffTotal - b.playoffTotal;
          break;
        case 'name':
          cmp = a.team.teamName.localeCompare(b.team.teamName);
          break;
      }
      if (cmp !== 0) return sortDir === 'asc' ? cmp : -cmp;
      return a.team.teamName.localeCompare(b.team.teamName);
    });
  }, [summaries, sortKey, sortDir]);

  const visibleColumns = COLUMNS.filter((c) => !c.playoffsOnly || hasPlayoffs);

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-800/90 bg-slate-900/75 backdrop-blur">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 px-5 py-3.5">
        <div>
          <h2 className="text-base font-semibold text-white">Team Ice Leaderboard</h2>
          <p className="text-xs text-slate-400">Click any team for week-by-week details</p>
        </div>
        <div className="flex items-center gap-3 text-[11px] font-medium text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-amber-400" />
            Starter
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-sky-400" />
            Bench
          </span>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[680px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-slate-800/80 bg-slate-950/40 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              <th className="w-12 py-3 pl-5 pr-2">#</th>
              {visibleColumns.map((col) => (
                <th
                  key={col.key}
                  aria-sort={
                    sortKey === col.key
                      ? sortDir === 'asc'
                        ? 'ascending'
                        : 'descending'
                      : 'none'
                  }
                  className={`py-3 px-3 ${col.align === 'right' ? 'text-right' : ''}`}
                >
                  <button
                    type="button"
                    onClick={() => toggleSort(col.key)}
                    className={col.hoverClass}
                  >
                    {col.label}
                    <SortIcon active={sortKey === col.key} dir={sortDir} />
                  </button>
                </th>
              ))}
              <th className="w-10 py-3 pl-1 pr-4" />
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/60">
            {sorted.map((s, idx) => {
              const isSelected = selectedRosterId === s.team.rosterId;
              const starterPct = (s.starterIces / maxTotal) * 100;
              const benchPct = (s.benchIces / maxTotal) * 100;

              return (
                <tr
                  key={s.team.rosterId}
                  tabIndex={0}
                  onClick={() => onSelectTeam(s.team.rosterId)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelectTeam(s.team.rosterId);
                    }
                  }}
                  className={`group cursor-pointer transition focus:bg-sky-500/10 focus:outline-none ${
                    isSelected ? 'bg-sky-500/10' : 'hover:bg-slate-800/45'
                  }`}
                >
                  <td className="tabular-nums py-3.5 pl-5 pr-2 font-semibold text-slate-500">
                    {idx + 1}
                  </td>
                  <td className="py-3.5 px-3">
                    <div className="flex items-center gap-3">
                      <Avatar src={s.team.avatarUrl} name={s.team.teamName} size="md" />
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-slate-100 group-hover:text-white">
                          {s.team.teamName}
                        </p>
                        <p className="truncate text-xs text-slate-400">
                          @{s.team.managerName}
                          <span className="mx-1.5 text-slate-600">•</span>
                          <span className="tabular-nums">{formatRecord(s.team)}</span>
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="py-3.5 px-3">
                    <div className="flex items-center gap-3">
                      <span className="tabular-nums w-7 text-right text-base font-bold text-white">
                        {s.totalIces}
                      </span>
                      <div className="h-2.5 w-28 overflow-hidden rounded-full bg-slate-800 sm:w-36">
                        <div className="flex h-full w-full">
                          {s.starterIces > 0 && (
                            <div
                              className="h-full bg-amber-400 transition-all duration-300"
                              style={{ width: `${starterPct}%` }}
                            />
                          )}
                          {s.benchIces > 0 && (
                            <div
                              className="h-full bg-sky-400 transition-all duration-300"
                              style={{ width: `${benchPct}%` }}
                            />
                          )}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="tabular-nums py-3.5 px-3 text-right font-semibold text-amber-300">
                    {s.starterIces}
                  </td>
                  <td className="tabular-nums py-3.5 px-3 text-right font-semibold text-sky-300">
                    {s.benchIces}
                  </td>
                  <td className="tabular-nums py-3.5 px-3 text-right text-slate-300">
                    {s.regularTotal}
                  </td>
                  {hasPlayoffs && (
                    <td className="tabular-nums py-3.5 px-3 text-right text-slate-300">
                      {s.playoffTotal}
                    </td>
                  )}
                  <td className="py-3.5 pl-1 pr-4 text-right">
                    <ChevronRight className="inline h-4 w-4 text-slate-600 transition group-hover:translate-x-0.5 group-hover:text-sky-400" />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
