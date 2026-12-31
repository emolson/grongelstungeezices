import { useEffect, useState, type FormEvent } from 'react';
import { Check, Copy, Download, History, Info, RefreshCw, Search } from 'lucide-react';
import { formatPhaseRange } from '../lib/evaluator';
import type { LeagueAnalysis, PhaseFilter } from '../types/sleeper';
import { HotTubLogo } from './HotTubLogo';

const ACTION_BTN =
  'inline-flex items-center gap-1.5 rounded-lg border border-slate-700/80 bg-slate-900/80 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-sky-500/50 hover:bg-slate-800 hover:text-white disabled:cursor-not-allowed disabled:opacity-50';

interface HeaderProps {
  leagueInput: string;
  onLeagueInputChange: (value: string) => void;
  onSubmitLeague: () => void;
  analysis: LeagueAnalysis | null;
  phaseFilter: PhaseFilter;
  loading: boolean;
  onRefresh: () => void;
  onCopySummary: () => Promise<boolean>;
  onExportCsv: () => void;
  onOpenRules: () => void;
  onLoadPreviousSeason: (previousLeagueId: string) => void;
}

export function Header({
  leagueInput,
  onLeagueInputChange,
  onSubmitLeague,
  analysis,
  phaseFilter,
  loading,
  onRefresh,
  onCopySummary,
  onExportCsv,
  onOpenRules,
  onLoadPreviousSeason,
}: HeaderProps) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 2000);
    return () => window.clearTimeout(timer);
  }, [copied]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onSubmitLeague();
  };

  const handleCopy = async () => {
    if (await onCopySummary()) setCopied(true);
  };

  const statusLabel = analysis
    ? analysis.status.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
    : null;

  return (
    <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-[#070d19]/90 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-3 sm:items-center">
            <div className="flex h-12 w-24 shrink-0 items-center justify-center rounded-xl border border-sky-400/30 bg-sky-500/15 px-1 shadow-lg shadow-sky-950/50">
              <HotTubLogo className="h-11 w-full text-sky-400" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-bold tracking-tight text-white">Grongel Stungeez Ice Tracker</h1>
                {analysis && (
                  <span className="inline-flex items-center rounded-full border border-sky-500/30 bg-sky-500/10 px-2.5 py-0.5 text-xs font-medium text-sky-300">
                    {analysis.season}
                  </span>
                )}
                {statusLabel && (
                  <span className="inline-flex items-center rounded-full border border-slate-700 bg-slate-800/80 px-2.5 py-0.5 text-xs font-medium text-slate-300">
                    {statusLabel}
                  </span>
                )}
              </div>
              {analysis ? (
                <p className="mt-0.5 truncate text-sm text-slate-400">
                  <span className="font-medium text-slate-200">{analysis.leagueName}</span>
                  <span className="mx-1.5 text-slate-600">•</span>
                  <span>{formatPhaseRange(analysis, phaseFilter)} scored</span>
                  {analysis.unscoredCurrentLeg && (
                    <span className="ml-1.5 text-xs text-slate-500">
                      (Week {analysis.unscoredCurrentLeg} not yet finalized)
                    </span>
                  )}
                </p>
              ) : (
                <p className="mt-0.5 text-sm text-slate-400">
                  Track 0-point starters &amp; active bench goose-eggs for any Sleeper NFL league
                </p>
              )}
            </div>
          </div>

          <form onSubmit={handleSubmit} className="flex w-full gap-2 lg:w-auto lg:min-w-[360px]">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <input
                type="text"
                value={leagueInput}
                onChange={(e) => onLeagueInputChange(e.target.value)}
                placeholder="League ID or Sleeper URL"
                aria-label="Sleeper League ID or URL"
                className="w-full rounded-lg border border-slate-700/80 bg-slate-900/90 py-2 pl-9 pr-3 text-sm text-slate-100 placeholder-slate-500 transition focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/25"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="inline-flex shrink-0 items-center justify-center rounded-lg bg-sky-500 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-sky-400 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Load
            </button>
          </form>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {analysis && (
            <>
              <button type="button" onClick={handleCopy} className={ACTION_BTN}>
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                    <span className="text-emerald-300">Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5 text-sky-400" />
                    Copy Chat Summary
                  </>
                )}
              </button>

              <button type="button" onClick={onExportCsv} className={ACTION_BTN}>
                <Download className="h-3.5 w-3.5 text-slate-400" />
                Export CSV
              </button>

              <button type="button" onClick={onRefresh} disabled={loading} className={ACTION_BTN}>
                <RefreshCw className={`h-3.5 w-3.5 text-slate-400 ${loading ? 'animate-spin' : ''}`} />
                Refresh
              </button>

              {analysis.previousLeagueId && (
                <button
                  type="button"
                  onClick={() => onLoadPreviousSeason(analysis.previousLeagueId!)}
                  disabled={loading}
                  className={ACTION_BTN}
                >
                  <History className="h-3.5 w-3.5 text-slate-400" />
                  Previous Season
                </button>
              )}
            </>
          )}

          <button
            type="button"
            onClick={onOpenRules}
            className="ml-auto inline-flex items-center gap-1.5 rounded-lg border border-slate-700/70 bg-slate-900/50 px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:border-slate-600 hover:bg-slate-800 hover:text-white"
          >
            <Info className="h-3.5 w-3.5 text-sky-400" />
            Rules
          </button>
        </div>
      </div>
    </header>
  );
}
