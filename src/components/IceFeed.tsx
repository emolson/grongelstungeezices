import { useMemo } from 'react';
import { Snowflake } from 'lucide-react';
import { reasonLabel } from '../lib/evaluator';
import type { IceEvent, IceReason } from '../types/sleeper';
import { SortIcon, useSort } from './ui';

type FeedSortKey = 'week' | 'points';

const REASON_BADGE_CLASSES: Record<IceReason, string> = {
  negative_points: 'bg-rose-500/15 text-rose-300',
  played_zero: 'bg-sky-500/15 text-sky-300',
  empty_slot: 'bg-amber-500/20 text-amber-200',
  dnp_inactive: 'bg-slate-800 text-slate-300',
  bye_week: 'bg-slate-800 text-slate-300',
  bye_or_no_game: 'bg-slate-800 text-slate-300',
};

interface IceFeedProps {
  events: IceEvent[];
  onSelectTeam?: (rosterId: number) => void;
  title?: string;
}

export function IceFeed({ events, onSelectTeam, title = 'Ice Log' }: IceFeedProps) {
  const { sortKey, sortDir, toggleSort } = useSort<FeedSortKey>('week', 'desc', (key) =>
    key === 'points' ? 'asc' : 'desc'
  );

  const sorted = useMemo(() => {
    return [...events].sort((a, b) => {
      const cmp = sortKey === 'week' ? a.week - b.week : a.points - b.points;
      if (cmp !== 0) return sortDir === 'asc' ? cmp : -cmp;
      if (sortKey === 'points' && a.week !== b.week) return b.week - a.week;
      return a.teamName.localeCompare(b.teamName);
    });
  }, [events, sortKey, sortDir]);

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-800/90 bg-slate-900/75 backdrop-blur">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 px-5 py-3.5">
        <div className="flex items-center gap-2">
          <h2 className="text-base font-semibold text-white">{title}</h2>
          <span className="tabular-nums rounded-full border border-slate-700 bg-slate-800/80 px-2 py-0.5 text-xs font-medium text-slate-300">
            {events.length}
          </span>
        </div>
        <div className="flex items-center gap-2 text-xs text-slate-400">
          <span>Sort:</span>
          {(['week', 'points'] as const).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => toggleSort(key)}
              className={`rounded-md px-2 py-1 font-medium transition ${
                sortKey === key ? 'bg-slate-800 text-sky-300' : 'hover:text-white'
              }`}
            >
              {key === 'week' ? 'Week' : 'Pts'}
              <SortIcon active={sortKey === key} dir={sortDir} />
            </button>
          ))}
        </div>
      </div>

      {sorted.length === 0 ? (
        <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
          <Snowflake className="h-8 w-8 text-slate-700" />
          <p className="mt-3 text-sm font-medium text-slate-300">No Ices match these filters</p>
          <p className="mt-1 text-xs text-slate-500">
            Try switching the phase, type, team, or week filter above.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[600px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-800/80 bg-slate-950/40 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                <th className="py-2.5 pl-5 pr-2">Week</th>
                {onSelectTeam && <th className="py-2.5 px-3">Team</th>}
                <th className="py-2.5 px-3">Type</th>
                <th className="py-2.5 px-3">Player</th>
                <th className="py-2.5 pl-3 pr-5">Reason</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {sorted.map((event) => (
                <tr key={event.id} className="transition hover:bg-slate-800/35">
                  <td className="py-3 pl-5 pr-2 whitespace-nowrap">
                    <span className="tabular-nums font-semibold text-slate-200">
                      Wk {event.week}
                    </span>
                    <span
                      className={`ml-1.5 inline-flex rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase ${
                        event.phase === 'playoffs'
                          ? 'bg-purple-500/20 text-purple-300'
                          : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      {event.phase === 'playoffs' ? 'PO' : 'REG'}
                    </span>
                  </td>
                  {onSelectTeam && (
                    <td className="py-3 px-3 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onSelectTeam(event.rosterId)}
                        className="max-w-[160px] truncate text-left font-medium text-slate-200 hover:text-sky-300"
                      >
                        {event.teamName}
                      </button>
                    </td>
                  )}
                  <td className="py-3 px-3 whitespace-nowrap">
                    {event.kind === 'starter' ? (
                      <span className="inline-flex items-center rounded-full border border-amber-500/35 bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-amber-300">
                        STARTER
                      </span>
                    ) : (
                      <span className="inline-flex items-center rounded-full border border-sky-500/35 bg-sky-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-sky-300">
                        BENCH
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-3">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-semibold text-slate-100">{event.playerName}</span>
                      <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-semibold text-slate-300">
                        {event.position}
                      </span>
                      {event.nflTeam && (
                        <span className="text-xs text-slate-500">{event.nflTeam}</span>
                      )}
                    </div>
                  </td>
                  <td className="py-3 pl-3 pr-5 whitespace-nowrap">
                    <span
                      className={`inline-flex rounded-md px-2 py-0.5 text-[11px] font-medium ${REASON_BADGE_CLASSES[event.reason]}`}
                    >
                      {reasonLabel(event.reason, event.points)}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
