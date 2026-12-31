import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ErrorBanner } from './components/ErrorBanner';
import { FilterBar } from './components/FilterBar';
import { Header } from './components/Header';
import { IceFeed } from './components/IceFeed';
import { LeaderboardTable } from './components/LeaderboardTable';
import { LoadingProgress } from './components/LoadingProgress';
import { RulesModal } from './components/RulesModal';
import { SummaryStrip } from './components/SummaryStrip';
import { TeamDrawer } from './components/TeamDrawer';
import { analyzeLeague } from './lib/analyzeLeague';
import {
  filterEvents,
  formatChatSummary,
  formatEventsCsv,
  isPlayoffWeek,
  summarizeTeams,
} from './lib/evaluator';
import { DEFAULT_LEAGUE_ID, parseLeagueId } from './lib/leagueId';
import { isAbortError } from './lib/sleeperClient';
import type { IceFilters, LeagueAnalysis, PhaseFilter } from './types/sleeper';

const DEFAULT_FILTERS: IceFilters = {
  phase: 'all',
  kind: 'all',
  teamId: 'all',
  week: 'all',
};

function getInitialLeagueId(): string {
  const param = new URLSearchParams(window.location.search).get('league');
  return (param && parseLeagueId(param)) || DEFAULT_LEAGUE_ID;
}

function getInitialPhase(): PhaseFilter {
  const phase = new URLSearchParams(window.location.search).get('phase');
  return phase === 'regular' || phase === 'playoffs' || phase === 'all' ? phase : 'all';
}

export default function App() {
  const initialLeagueId = useMemo(() => getInitialLeagueId(), []);
  const [leagueInput, setLeagueInput] = useState(initialLeagueId);
  const [activeLeagueId, setActiveLeagueId] = useState(initialLeagueId);
  const [analysis, setAnalysis] = useState<LeagueAnalysis | null>(null);
  const [loading, setLoading] = useState(true);
  const [progress, setProgress] = useState({ step: 'Starting up…', pct: 5 });
  const [error, setError] = useState<string | null>(null);

  const [filters, setFilters] = useState<IceFilters>(() => ({
    ...DEFAULT_FILTERS,
    phase: getInitialPhase(),
  }));

  const [selectedRosterId, setSelectedRosterId] = useState<number | null>(null);
  const [rulesOpen, setRulesOpen] = useState(false);

  const abortRef = useRef<AbortController | null>(null);
  const requestedLeagueRef = useRef(initialLeagueId);

  const runAnalysis = useCallback(async (leagueId: string, forceRefresh = false) => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    requestedLeagueRef.current = leagueId;

    setLoading(true);
    setError(null);
    setProgress({ step: 'Connecting to Sleeper…', pct: 5 });
    setSelectedRosterId(null);

    try {
      const result = await analyzeLeague(leagueId, {
        forceRefresh,
        signal: controller.signal,
        onProgress: (step, pct) => setProgress({ step, pct }),
      });
      if (controller.signal.aborted) return;

      const hasPlayoffs = result.scoredWeeks.some((w) =>
        isPlayoffWeek(w, result.playoffWeekStart)
      );
      setAnalysis(result);
      setActiveLeagueId(leagueId);
      setLeagueInput(leagueId);
      if (!hasPlayoffs) {
        setFilters((prev) => (prev.phase === 'playoffs' ? { ...prev, phase: 'all' } : prev));
      }
    } catch (err) {
      if (controller.signal.aborted || isAbortError(err)) return;
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to load league data from Sleeper. Please double-check the league ID.'
      );
    } finally {
      if (abortRef.current === controller) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    void runAnalysis(initialLeagueId, false);
    return () => {
      abortRef.current?.abort();
    };
  }, [initialLeagueId, runAnalysis]);

  useEffect(() => {
    const url = new URL(window.location.href);
    url.searchParams.set('league', activeLeagueId);
    url.searchParams.set('phase', filters.phase);
    window.history.replaceState({}, '', url.toString());
  }, [activeLeagueId, filters.phase]);

  const updateFilters = useCallback(
    (patch: Partial<IceFilters>) => {
      setFilters((prev) => {
        const next = { ...prev, ...patch };
        if (
          patch.phase &&
          next.week !== 'all' &&
          analysis &&
          analysis.playoffWeekStart > 0
        ) {
          const isPO = isPlayoffWeek(next.week, analysis.playoffWeekStart);
          if ((next.phase === 'regular' && isPO) || (next.phase === 'playoffs' && !isPO)) {
            next.week = 'all';
          }
        }
        return next;
      });
    },
    [analysis]
  );

  const handleSubmitLeague = () => {
    const parsed = parseLeagueId(leagueInput);
    if (!parsed) {
      setError(
        'Please enter a valid Sleeper League ID (numbers) or paste a sleeper.com/leagues/<id> URL.'
      );
      return;
    }
    if (parsed !== activeLeagueId) setFilters(DEFAULT_FILTERS);
    void runAnalysis(parsed, false);
  };

  const handleLoadPreviousSeason = (previousLeagueId: string) => {
    setFilters(DEFAULT_FILTERS);
    void runAnalysis(previousLeagueId, false);
  };

  const summaries = useMemo(
    () => (analysis ? summarizeTeams(analysis.teams, analysis.events, filters) : []),
    [analysis, filters]
  );

  const hasPlayoffs = useMemo(
    () =>
      analysis ? analysis.scoredWeeks.some((w) => isPlayoffWeek(w, analysis.playoffWeekStart)) : false,
    [analysis]
  );

  const filteredEvents = useMemo(
    () => (analysis ? filterEvents(analysis.events, filters) : []),
    [analysis, filters]
  );

  const selectedSummary = useMemo(
    () =>
      selectedRosterId === null
        ? null
        : summaries.find((s) => s.team.rosterId === selectedRosterId) ?? null,
    [summaries, selectedRosterId]
  );

  const handleCopySummary = async (): Promise<boolean> => {
    if (!analysis) return false;
    const text = formatChatSummary(analysis, summaries, filters.phase);
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      try {
        const textarea = document.createElement('textarea');
        textarea.value = text;
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        const ok = document.execCommand('copy');
        document.body.removeChild(textarea);
        return ok;
      } catch {
        return false;
      }
    }
  };

  const handleExportCsv = () => {
    if (!analysis) return;
    const blob = new Blob([formatEventsCsv(filteredEvents)], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const safeName = analysis.leagueName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    link.href = url;
    link.download = `${safeName || analysis.leagueId}-ice-tracker-${analysis.season}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div className="min-h-screen pb-16">
      <Header
        leagueInput={leagueInput}
        onLeagueInputChange={setLeagueInput}
        onSubmitLeague={handleSubmitLeague}
        analysis={analysis}
        phaseFilter={filters.phase}
        loading={loading}
        onRefresh={() => void runAnalysis(activeLeagueId, true)}
        onCopySummary={handleCopySummary}
        onExportCsv={handleExportCsv}
        onOpenRules={() => setRulesOpen(true)}
        onLoadPreviousSeason={handleLoadPreviousSeason}
      />

      <main className="mx-auto max-w-7xl space-y-6 px-4 pt-6 sm:px-6 lg:px-8">
        {error && (
          <ErrorBanner
            message={error}
            onRetry={() => void runAnalysis(requestedLeagueRef.current, false)}
          />
        )}

        {loading ? (
          <LoadingProgress step={progress.step} pct={progress.pct} />
        ) : analysis ? (
          <>
            <SummaryStrip summaries={summaries} onSelectTeam={setSelectedRosterId} />

            <FilterBar
              analysis={analysis}
              filters={filters}
              onChange={updateFilters}
              onReset={() => setFilters(DEFAULT_FILTERS)}
            />

            <LeaderboardTable
              summaries={summaries}
              hasPlayoffs={hasPlayoffs}
              selectedRosterId={selectedRosterId}
              onSelectTeam={setSelectedRosterId}
            />

            <IceFeed events={filteredEvents} onSelectTeam={setSelectedRosterId} />

            <footer className="pt-2 text-center text-xs text-slate-500">
              Powered by Sleeper public API • Data cached locally in your browser • Last updated{' '}
              {new Date(analysis.fetchedAt).toLocaleTimeString()}
            </footer>
          </>
        ) : null}
      </main>

      {analysis && (
        <TeamDrawer
          summary={selectedSummary}
          analysis={analysis}
          onClose={() => setSelectedRosterId(null)}
        />
      )}

      <RulesModal open={rulesOpen} onClose={() => setRulesOpen(false)} />
    </div>
  );
}
