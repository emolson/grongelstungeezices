import {
  buildTeams,
  collectCandidateStatPlayerIds,
  determineCandidateWeeks,
  evaluateLeagueIces,
  isWeekScored,
} from './evaluator';
import {
  fetchLeague,
  fetchMatchups,
  fetchNflSchedule,
  fetchPlayerWeeklyStats,
  fetchRosters,
  fetchSlimPlayersMap,
  fetchUsers,
  isAbortError,
  mapWithConcurrency,
} from './sleeperClient';
import type {
  LeagueAnalysis,
  SleeperPlayerWeeklyStatsMap,
  SlimPlayersMap,
} from '../types/sleeper';

export interface AnalyzeLeagueOptions {
  forceRefresh?: boolean;
  signal?: AbortSignal;
  onProgress?: (step: string, pct: number) => void;
}

export async function analyzeLeague(
  leagueId: string,
  options?: AnalyzeLeagueOptions
): Promise<LeagueAnalysis> {
  const forceRefresh = options?.forceRefresh ?? false;
  const signal = options?.signal;
  const report = (step: string, pct: number) => {
    if (!signal?.aborted) options?.onProgress?.(step, pct);
  };

  report('Loading league, managers & rosters…', 10);

  // Start loading the player directory in parallel without blocking league metadata
  const playersMapPromise: Promise<SlimPlayersMap> = fetchSlimPlayersMap(
    forceRefresh,
    signal
  ).catch((err) => {
    if (signal?.aborted || isAbortError(err)) throw err;
    return {};
  });

  const [league, users, rosters] = await Promise.all([
    fetchLeague(leagueId, signal),
    fetchUsers(leagueId, signal),
    fetchRosters(leagueId, signal),
  ]);

  const teams = buildTeams(users, rosters);
  const { candidateWeeks, unscoredCurrentLeg } = determineCandidateWeeks(league);
  const isPastSeason = league.status === 'complete';
  const playoffWeekStart = Number(league.settings?.playoff_week_start ?? 0) || 0;

  // Fetch season NFL schedule in parallel so we can tell Bye Week apart from DNP / Inactive
  const nflSchedulePromise = fetchNflSchedule(league.season, {
    forceRefresh,
    isPastSeason,
    signal,
  }).catch((err) => {
    if (signal?.aborted || isAbortError(err)) throw err;
    return [];
  });

  report(`Fetching matchups for ${candidateWeeks.length} weeks…`, 30);

  let completedWeeks = 0;
  const weeklyResults = await mapWithConcurrency(
    candidateWeeks,
    6,
    async (week) => {
      const matchups = await fetchMatchups(leagueId, week, signal);
      completedWeeks += 1;
      const pct = 30 + Math.round((completedWeeks / Math.max(1, candidateWeeks.length)) * 20);
      report(`Fetched matchups (${completedWeeks}/${candidateWeeks.length} weeks)…`, pct);
      return { week, matchups };
    },
    signal
  );

  const scoredWeekMatchups = weeklyResults.filter(({ matchups }) => isWeekScored(matchups));
  const candidatePlayerIds = collectCandidateStatPlayerIds(scoredWeekMatchups, playoffWeekStart);

  const playerStatsById: Record<string, SleeperPlayerWeeklyStatsMap> = {};
  if (candidatePlayerIds.length > 0) {
    report(`Checking snaps for ${candidatePlayerIds.length} 0-point players…`, 52);
    let completedPlayers = 0;

    await mapWithConcurrency(
      candidatePlayerIds,
      8,
      async (playerId) => {
        playerStatsById[playerId] = await fetchPlayerWeeklyStats(playerId, league.season, {
          forceRefresh,
          isPastSeason,
          signal,
        });
        completedPlayers += 1;
        const pct = 52 + Math.round((completedPlayers / candidatePlayerIds.length) * 40);
        report(`Checking snaps (${completedPlayers}/${candidatePlayerIds.length} players)…`, pct);
      },
      signal
    );
  }

  report('Loading player names & calculating Ices…', 95);
  const [playersMap, nflSchedule] = await Promise.all([playersMapPromise, nflSchedulePromise]);

  const analysis = evaluateLeagueIces({
    league,
    teams,
    scoredWeekMatchups,
    unscoredCurrentLeg,
    playersMap,
    playerStatsById,
    nflSchedule,
    fetchedAt: Date.now(),
  });

  report('Done', 100);
  return analysis;
}
