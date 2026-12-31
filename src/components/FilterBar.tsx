import { RotateCcw } from 'lucide-react';
import { formatWeekRange, isPlayoffWeek } from '../lib/evaluator';
import type { IceFilters, KindFilter, LeagueAnalysis, PhaseFilter } from '../types/sleeper';

const KIND_OPTIONS: Array<{ value: KindFilter; label: string; activeClass: string; idleClass: string }> = [
  {
    value: 'all',
    label: 'All Types',
    activeClass: 'bg-slate-700 text-white',
    idleClass: 'text-slate-400 hover:text-white',
  },
  {
    value: 'starter',
    label: 'Starters',
    activeClass: 'bg-amber-500/25 text-amber-200 ring-1 ring-inset ring-amber-400/40',
    idleClass: 'text-slate-400 hover:text-amber-200',
  },
  {
    value: 'bench',
    label: 'Bench',
    activeClass: 'bg-sky-500/25 text-sky-200 ring-1 ring-inset ring-sky-400/40',
    idleClass: 'text-slate-400 hover:text-sky-200',
  },
];

interface FilterBarProps {
  analysis: LeagueAnalysis;
  filters: IceFilters;
  onChange: (patch: Partial<IceFilters>) => void;
  onReset: () => void;
}

export function FilterBar({ analysis, filters, onChange, onReset }: FilterBarProps) {
  const playoffWeeks = analysis.scoredWeeks.filter((w) => isPlayoffWeek(w, analysis.playoffWeekStart));
  const regularWeeks = analysis.scoredWeeks.filter((w) => !isPlayoffWeek(w, analysis.playoffWeekStart));

  const phaseOptions: Array<{ value: PhaseFilter; label: string }> = [
    { value: 'all', label: 'All Weeks' },
    {
      value: 'regular',
      label: `Regular Season${regularWeeks.length > 0 ? ` (${formatWeekRange(regularWeeks, true)})` : ''}`,
    },
    ...(playoffWeeks.length > 0
      ? [{ value: 'playoffs' as const, label: `Playoffs (${formatWeekRange(playoffWeeks, true)})` }]
      : []),
  ];

  const hasActiveFilter =
    filters.phase !== 'all' ||
    filters.kind !== 'all' ||
    filters.teamId !== 'all' ||
    filters.week !== 'all';

  const visibleWeeks =
    filters.phase === 'regular'
      ? regularWeeks
      : filters.phase === 'playoffs'
        ? playoffWeeks
        : analysis.scoredWeeks;

  return (
    <section className="flex flex-col gap-3 rounded-2xl border border-slate-800/90 bg-slate-900/65 p-4 backdrop-blur">
      <div className="flex flex-wrap items-center gap-3">
        <div
          className="inline-flex rounded-xl border border-slate-700/80 bg-slate-950/70 p-1"
          role="group"
          aria-label="Season phase filter"
        >
          {phaseOptions.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => onChange({ phase: opt.value })}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                filters.phase === opt.value
                  ? 'bg-sky-500 text-slate-950 shadow'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div
          className="inline-flex rounded-xl border border-slate-700/80 bg-slate-950/70 p-1"
          role="group"
          aria-label="Ice type filter"
        >
          {KIND_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => onChange({ kind: opt.value })}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                filters.kind === opt.value ? opt.activeClass : opt.idleClass
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {hasActiveFilter && (
          <button
            type="button"
            onClick={onReset}
            className="ml-auto inline-flex items-center gap-1.5 rounded-lg border border-slate-700/80 bg-slate-800/70 px-2.5 py-1.5 text-xs font-medium text-slate-300 transition hover:bg-slate-700 hover:text-white"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset filters
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        <label className="flex flex-col gap-1 text-[11px] font-medium uppercase tracking-wider text-slate-500">
          Team
          <select
            value={filters.teamId === 'all' ? 'all' : String(filters.teamId)}
            onChange={(e) =>
              onChange({ teamId: e.target.value === 'all' ? 'all' : Number(e.target.value) })
            }
            className="rounded-lg border border-slate-700/80 bg-slate-950/80 px-3 py-2 text-sm font-normal normal-case tracking-normal text-slate-100 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/25"
          >
            <option value="all">All Teams</option>
            {analysis.teams
              .slice()
              .sort((a, b) => a.teamName.localeCompare(b.teamName))
              .map((team) => (
                <option key={team.rosterId} value={team.rosterId}>
                  {team.teamName}
                </option>
              ))}
          </select>
        </label>

        <label className="flex flex-col gap-1 text-[11px] font-medium uppercase tracking-wider text-slate-500">
          Week
          <select
            value={filters.week === 'all' ? 'all' : String(filters.week)}
            onChange={(e) =>
              onChange({ week: e.target.value === 'all' ? 'all' : Number(e.target.value) })
            }
            className="rounded-lg border border-slate-700/80 bg-slate-950/80 px-3 py-2 text-sm font-normal normal-case tracking-normal text-slate-100 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/25"
          >
            <option value="all">All Weeks</option>
            {visibleWeeks.map((week) => (
              <option key={week} value={week}>
                Week {week}
                {isPlayoffWeek(week, analysis.playoffWeekStart) ? ' (Playoffs)' : ''}
              </option>
            ))}
          </select>
        </label>
      </div>
    </section>
  );
}
