import { parseLeagueId } from './leagueId';
import type {
  IceEvent,
  IceFilters,
  IceReason,
  LeagueAnalysis,
  PhaseFilter,
  SeasonPhase,
  SleeperLeague,
  SleeperMatchup,
  SleeperPlayerStatEntry,
  SleeperPlayerWeeklyStatsMap,
  SleeperRoster,
  SleeperScheduleGame,
  SleeperUser,
  SlimPlayer,
  SlimPlayersMap,
  SnapInfo,
  TeamIceSummary,
  TeamInfo,
} from '../types/sleeper';

const REASON_LABELS: Record<IceReason, string> = {
  empty_slot: 'Empty Slot',
  negative_points: 'Negative Pts',
  played_zero: 'Played (0 pts)',
  dnp_inactive: 'DNP / Inactive',
  bye_week: 'Bye Week',
  bye_or_no_game: 'Bye / No Game',
};

function own<T>(obj: Record<string, T> | null | undefined, key: string): T | undefined {
  return obj && Object.hasOwn(obj, key) ? obj[key] : undefined;
}

function toSafeAvatarUrl(user?: SleeperUser): string | null {
  const metaAvatar = user?.metadata?.avatar;
  if (typeof metaAvatar === 'string') {
    try {
      const parsed = new URL(metaAvatar.trim());
      if (parsed.protocol === 'https:') return parsed.toString();
    } catch {
      // Ignore malformed URLs and fall back to Sleeper avatar hash.
    }
  }
  const avatarId = user?.avatar?.trim();
  if (avatarId && /^[\w-]+$/.test(avatarId)) {
    return `https://sleepercdn.com/avatars/thumbs/${avatarId}`;
  }
  return null;
}

function hasPlayedSnap(snapInfo: SnapInfo | null, isDef: boolean): boolean {
  if (!snapInfo) return false;
  return isDef ? snapInfo.gp >= 1 : snapInfo.gp >= 1 && snapInfo.totalSnaps >= 1;
}

function shouldSkipMatchup(
  matchup: SleeperMatchup,
  phase: SeasonPhase,
  hasAnyMatchupId: boolean
): boolean {
  return phase === 'playoffs' && hasAnyMatchupId && matchup.matchup_id == null;
}

function getPlayerPoints(m: SleeperMatchup, playerId: string, starterIndex?: number): number {
  const mapPts = own(m.players_points, playerId);
  const raw =
    typeof mapPts === 'number'
      ? mapPts
      : starterIndex !== undefined && typeof m.starters_points?.[starterIndex] === 'number'
        ? m.starters_points[starterIndex]
        : 0;
  return Number.isFinite(raw) ? raw : 0;
}

function resolvePlayerMeta(playerId: string, player: SlimPlayer | undefined, isDef: boolean) {
  return {
    playerName: player?.n ?? (isDef ? `${playerId} DEF` : `Player ${playerId}`),
    position: player?.p ?? (isDef ? 'DEF' : 'UNKNOWN'),
  };
}

export function isPlayoffWeek(week: number, playoffWeekStart: number): boolean {
  return playoffWeekStart > 0 && week >= playoffWeekStart;
}

export function formatWeekRange(weeks: number[], short = false): string {
  if (weeks.length === 0) return short ? '' : 'No scored weeks';
  const min = Math.min(...weeks);
  const max = Math.max(...weeks);
  if (short) return min === max ? `Wk ${min}` : `Wks ${min}–${max}`;
  return min === max ? `Week ${min}` : `Weeks ${min}–${max}`;
}

export function formatRecord(team: Pick<TeamInfo, 'wins' | 'losses' | 'ties'>): string {
  return team.ties > 0
    ? `${team.wins}-${team.losses}-${team.ties}`
    : `${team.wins}-${team.losses}`;
}

export function filterEvents(events: IceEvent[], filters: IceFilters): IceEvent[] {
  return events.filter((e) => {
    if (filters.phase !== 'all' && e.phase !== filters.phase) return false;
    if (filters.kind !== 'all' && e.kind !== filters.kind) return false;
    if (filters.teamId !== 'all' && e.rosterId !== filters.teamId) return false;
    if (filters.week !== 'all' && e.week !== filters.week) return false;
    return true;
  });
}

export function buildTeams(users: SleeperUser[], rosters: SleeperRoster[]): TeamInfo[] {
  const userById = new Map(users.map((u) => [u.user_id, u]));

  return rosters
    .map((roster): TeamInfo => {
      const user = roster.owner_id ? userById.get(roster.owner_id) : undefined;
      return {
        rosterId: roster.roster_id,
        teamName:
          user?.metadata?.team_name?.trim() || user?.display_name || `Team ${roster.roster_id}`,
        managerName: user?.display_name || 'Unknown Manager',
        avatarUrl: toSafeAvatarUrl(user),
        wins: roster.settings?.wins ?? 0,
        losses: roster.settings?.losses ?? 0,
        ties: roster.settings?.ties ?? 0,
        pointsFor: (roster.settings?.fpts ?? 0) + (roster.settings?.fpts_decimal ?? 0) / 100,
      };
    })
    .sort((a, b) => a.rosterId - b.rosterId);
}

export function isTeamDefense(playerId: string, player?: SlimPlayer): boolean {
  return player?.p === 'DEF' || /^[A-Z]{2,3}$/.test(playerId);
}

export function extractSnapInfo(entry: SleeperPlayerStatEntry | null | undefined): SnapInfo | null {
  const s = entry?.stats;
  if (!entry || !s) return null;
  const offSnaps = Number(s.off_snp ?? 0) || 0;
  const defSnaps = Number(s.def_snp ?? 0) || 0;
  const stSnaps = Number(s.st_snp ?? 0) || 0;

  return {
    gp: Number(s.gp ?? 0) || 0,
    gs: Number(s.gs ?? 0) || 0,
    offSnaps,
    defSnaps,
    stSnaps,
    totalSnaps: offSnaps + defSnaps + stSnaps,
    opponent: entry.opponent ?? null,
    nflTeam: entry.team ?? null,
  };
}

export function qualifiesForBenchIce(
  points: number,
  playerId: string,
  player: SlimPlayer | undefined,
  statEntry: SleeperPlayerStatEntry | null | undefined
): boolean {
  if (!Number.isFinite(points) || points > 0) return false;
  return hasPlayedSnap(extractSnapInfo(statEntry), isTeamDefense(playerId, player));
}

export function buildTeamScheduleByWeek(
  schedule?: SleeperScheduleGame[]
): Map<number, Set<string>> {
  const byWeek = new Map<number, Set<string>>();
  for (const game of schedule ?? []) {
    if (typeof game?.week !== 'number' || !Number.isFinite(game.week)) continue;
    let teams = byWeek.get(game.week);
    if (!teams) {
      teams = new Set<string>();
      byWeek.set(game.week, teams);
    }
    if (game.home) teams.add(game.home.trim().toUpperCase());
    if (game.away) teams.add(game.away.trim().toUpperCase());
  }
  return byWeek;
}

export function didTeamPlayInWeek(
  nflTeam: string | null,
  week: number,
  teamScheduleByWeek?: Map<number, Set<string>>
): boolean | null {
  if (!nflTeam || !teamScheduleByWeek) return null;
  const teamsInWeek = teamScheduleByWeek.get(week);
  if (!teamsInWeek || teamsInWeek.size === 0) return null;
  return teamsInWeek.has(nflTeam.trim().toUpperCase());
}

export function resolvePlayerNflTeamForWeek(
  playerId: string,
  week: number,
  player: SlimPlayer | undefined,
  weeklyStats: SleeperPlayerWeeklyStatsMap | undefined,
  isDef: boolean
): string | null {
  if (isDef) return playerId.trim().toUpperCase();

  const directTeam = own(weeklyStats, String(week))?.team?.trim();
  if (directTeam) return directTeam.toUpperCase();

  if (weeklyStats) {
    let bestTeam: string | null = null;
    let bestDist = Infinity;
    let bestWeek = -Infinity;

    for (const [wkStr, entry] of Object.entries(weeklyStats)) {
      const team = entry?.team?.trim();
      const wk = Number(wkStr);
      if (!team || !Number.isFinite(wk)) continue;
      const dist = Math.abs(wk - week);
      // Prefer closest week; on ties prefer the earlier week (pre-trade)
      if (dist < bestDist || (dist === bestDist && wk < bestWeek)) {
        bestDist = dist;
        bestWeek = wk;
        bestTeam = team.toUpperCase();
      }
    }
    if (bestTeam) return bestTeam;
  }

  const currentTeam = player?.t?.trim();
  return currentTeam ? currentTeam.toUpperCase() : null;
}

export function classifyStarterReason(
  playerId: string,
  points: number,
  snapInfo: SnapInfo | null,
  isDef: boolean,
  teamPlayedWeek?: boolean | null
): IceReason {
  if (!playerId || playerId === '0') return 'empty_slot';
  if (points < 0) return 'negative_points';
  if (!snapInfo) {
    if (teamPlayedWeek === true) return 'dnp_inactive';
    if (teamPlayedWeek === false) return 'bye_week';
    return 'bye_or_no_game';
  }
  return hasPlayedSnap(snapInfo, isDef) ? 'played_zero' : 'dnp_inactive';
}

export function isWeekScored(matchups: SleeperMatchup[]): boolean {
  for (const m of matchups) {
    if ((m.points ?? 0) !== 0) return true;
    if (m.players_points && Object.values(m.players_points).some((p) => typeof p === 'number' && p !== 0)) {
      return true;
    }
  }
  return false;
}

export function determineCandidateWeeks(league: SleeperLeague): {
  candidateWeeks: number[];
  unscoredCurrentLeg: number | null;
} {
  const startWeek = Math.max(1, Number(league.settings?.start_week ?? 1) || 1);
  const lastScored = Number(league.settings?.last_scored_leg ?? 0) || 0;
  const leg = Number(league.settings?.leg ?? 0) || 0;

  let endWeek: number;
  let unscoredCurrentLeg: number | null = null;

  if (lastScored >= startWeek) {
    endWeek = Math.min(18, lastScored);
    if (leg > lastScored) unscoredCurrentLeg = leg;
  } else if (league.status === 'complete') {
    endWeek = Math.min(18, Math.max(leg, 17));
  } else {
    endWeek = Math.min(18, Math.max(leg, startWeek));
  }

  return {
    candidateWeeks: Array.from({ length: Math.max(0, endWeek - startWeek + 1) }, (_, i) => startWeek + i),
    unscoredCurrentLeg,
  };
}

export function collectCandidateStatPlayerIds(
  scoredWeekMatchups: Array<{ week: number; matchups: SleeperMatchup[] }>,
  playoffWeekStart = 0
): string[] {
  const ids = new Set<string>();

  for (const { week, matchups } of scoredWeekMatchups) {
    const phase: SeasonPhase = isPlayoffWeek(week, playoffWeekStart) ? 'playoffs' : 'regular';
    const hasAnyMatchupId = matchups.some((m) => m.matchup_id != null);

    for (const m of matchups) {
      if (shouldSkipMatchup(m, phase, hasAnyMatchupId)) continue;

      const starterSet = new Set<string>();
      const starters = m.starters ?? [];
      for (let i = 0; i < starters.length; i++) {
        const id = starters[i];
        if (!id || id === '0') continue;
        starterSet.add(id);
        if (getPlayerPoints(m, id, i) <= 0) ids.add(id);
      }

      for (const id of m.players ?? []) {
        if (!id || id === '0' || starterSet.has(id)) continue;
        if (getPlayerPoints(m, id) <= 0) ids.add(id);
      }
    }
  }

  return Array.from(ids).sort();
}

export interface EvaluateLeagueParams {
  league: SleeperLeague;
  teams: TeamInfo[];
  scoredWeekMatchups: Array<{ week: number; matchups: SleeperMatchup[] }>;
  unscoredCurrentLeg: number | null;
  playersMap: SlimPlayersMap;
  playerStatsById: Record<string, SleeperPlayerWeeklyStatsMap>;
  nflSchedule?: SleeperScheduleGame[];
  fetchedAt?: number;
}

export function evaluateLeagueIces(params: EvaluateLeagueParams): LeagueAnalysis {
  const {
    league,
    teams,
    scoredWeekMatchups,
    unscoredCurrentLeg,
    playersMap,
    playerStatsById,
    nflSchedule,
    fetchedAt = Date.now(),
  } = params;

  const teamScheduleByWeek = buildTeamScheduleByWeek(nflSchedule);
  const teamById = new Map(teams.map((t) => [t.rosterId, t]));
  const playoffWeekStart = Number(league.settings?.playoff_week_start ?? 0) || 0;
  const rosterPositions = league.roster_positions ?? [];

  const events: IceEvent[] = [];
  const scoredWeeks: number[] = [];

  for (const { week, matchups } of [...scoredWeekMatchups].sort((a, b) => a.week - b.week)) {
    scoredWeeks.push(week);
    const phase: SeasonPhase = isPlayoffWeek(week, playoffWeekStart) ? 'playoffs' : 'regular';
    const hasAnyMatchupId = matchups.some((m) => m.matchup_id != null);

    for (const m of matchups) {
      if (shouldSkipMatchup(m, phase, hasAnyMatchupId)) continue;

      const team = teamById.get(m.roster_id);
      const teamName = team?.teamName ?? `Team ${m.roster_id}`;
      const managerName = team?.managerName ?? 'Unknown Manager';
      const baseEvent = { week, phase, rosterId: m.roster_id, teamName, managerName };

      const starterSet = new Set<string>();
      const starters = m.starters ?? [];

      // 1. Evaluate starters (any <= 0 counts for any reason)
      for (let i = 0; i < starters.length; i++) {
        const playerId = starters[i];
        const lineupSlot = rosterPositions[i] ?? 'START';

        if (!playerId || playerId === '0') {
          events.push({
            ...baseEvent,
            id: `${week}-${m.roster_id}-starter-empty-${i}`,
            kind: 'starter',
            lineupSlot,
            playerId: '0',
            playerName: 'Empty Slot',
            position: lineupSlot,
            nflTeam: null,
            points: 0,
            reason: 'empty_slot',
            snapInfo: null,
          });
          continue;
        }

        starterSet.add(playerId);
        const points = getPlayerPoints(m, playerId, i);
        if (points > 0) continue;

        const player = own(playersMap, playerId);
        const weeklyStats = own(playerStatsById, playerId);
        const snapInfo = extractSnapInfo(own(weeklyStats, String(week)));
        const isDef = isTeamDefense(playerId, player);
        const nflTeam = resolvePlayerNflTeamForWeek(playerId, week, player, weeklyStats, isDef);
        const teamPlayedWeek = didTeamPlayInWeek(nflTeam, week, teamScheduleByWeek);

        events.push({
          ...baseEvent,
          id: `${week}-${m.roster_id}-starter-${playerId}-${i}`,
          kind: 'starter',
          lineupSlot,
          playerId,
          ...resolvePlayerMeta(playerId, player, isDef),
          nflTeam,
          points,
          reason: classifyStarterReason(playerId, points, snapInfo, isDef, teamPlayedWeek),
          snapInfo,
        });
      }

      // 2. Evaluate bench (<= 0 AND gp >= 1 AND totalSnaps >= 1; DEF uses gp >= 1)
      const seenBench = new Set<string>();
      for (const playerId of m.players ?? []) {
        if (!playerId || playerId === '0' || starterSet.has(playerId) || seenBench.has(playerId)) {
          continue;
        }
        seenBench.add(playerId);

        const points = getPlayerPoints(m, playerId);
        if (points > 0) continue;

        const player = own(playersMap, playerId);
        const weeklyStats = own(playerStatsById, playerId);
        const statEntry = own(weeklyStats, String(week)) ?? null;
        if (!qualifiesForBenchIce(points, playerId, player, statEntry)) continue;

        const isDef = isTeamDefense(playerId, player);
        events.push({
          ...baseEvent,
          id: `${week}-${m.roster_id}-bench-${playerId}`,
          kind: 'bench',
          lineupSlot: 'BN',
          playerId,
          ...resolvePlayerMeta(playerId, player, isDef),
          nflTeam: resolvePlayerNflTeamForWeek(playerId, week, player, weeklyStats, isDef),
          points,
          reason: points < 0 ? 'negative_points' : 'played_zero',
          snapInfo: extractSnapInfo(statEntry),
        });
      }
    }
  }

  return {
    leagueId: league.league_id,
    leagueName: league.name.trim(),
    season: league.season,
    status: league.status,
    playoffWeekStart,
    scoredWeeks,
    unscoredCurrentLeg,
    previousLeagueId: parseLeagueId(league.previous_league_id ?? ''),
    teams,
    events,
    fetchedAt,
  };
}

export function summarizeTeams(
  teams: TeamInfo[],
  events: IceEvent[],
  filters: Partial<IceFilters> = {}
): TeamIceSummary[] {
  const { phase = 'all', kind = 'all', teamId = 'all', week = 'all' } = filters;
  const visibleTeams = teamId === 'all' ? teams : teams.filter((t) => t.rosterId === teamId);

  const byRoster = new Map<number, TeamIceSummary>(
    visibleTeams.map((team) => [
      team.rosterId,
      {
        team,
        totalIces: 0,
        starterIces: 0,
        benchIces: 0,
        regularTotal: 0,
        playoffTotal: 0,
        events: [],
      },
    ])
  );

  for (const event of events) {
    if (kind !== 'all' && event.kind !== kind) continue;
    if (teamId !== 'all' && event.rosterId !== teamId) continue;
    if (week !== 'all' && event.week !== week) continue;

    const summary = byRoster.get(event.rosterId);
    if (!summary) continue;

    if (event.phase === 'regular') summary.regularTotal += 1;
    else summary.playoffTotal += 1;

    if (phase === 'all' || event.phase === phase) {
      summary.totalIces += 1;
      if (event.kind === 'starter') summary.starterIces += 1;
      else summary.benchIces += 1;
      summary.events.push(event);
    }
  }

  return Array.from(byRoster.values()).sort(
    (a, b) =>
      b.totalIces - a.totalIces ||
      b.starterIces - a.starterIces ||
      b.benchIces - a.benchIces ||
      a.team.teamName.localeCompare(b.team.teamName)
  );
}

export function reasonLabel(reason: IceReason, points?: number): string {
  if (reason === 'negative_points' && points !== undefined) {
    return `Played (${Number(points.toFixed(2))} pts)`;
  }
  return REASON_LABELS[reason];
}

export function formatPhaseRange(analysis: LeagueAnalysis, phaseFilter: PhaseFilter): string {
  const weeks =
    phaseFilter === 'all'
      ? analysis.scoredWeeks
      : analysis.scoredWeeks.filter(
          (w) => isPlayoffWeek(w, analysis.playoffWeekStart) === (phaseFilter === 'playoffs')
        );
  return formatWeekRange(weeks);
}

export function formatChatSummary(
  analysis: LeagueAnalysis,
  summaries: TeamIceSummary[],
  phaseFilter: PhaseFilter
): string {
  const phaseLabel =
    phaseFilter === 'regular'
      ? 'Regular Season'
      : phaseFilter === 'playoffs'
        ? 'Playoffs'
        : 'All Scored Weeks';

  const lines = [
    `❄️ ${analysis.leagueName} — ${analysis.season} Ice Leaderboard`,
    `${phaseLabel} (${formatPhaseRange(analysis, phaseFilter)})`,
    '',
  ];

  summaries.forEach((s, idx) => {
    const split =
      phaseFilter === 'all' && analysis.playoffWeekStart > 0
        ? ` | Reg: ${s.regularTotal}, PO: ${s.playoffTotal}`
        : '';
    lines.push(
      `${idx + 1}. ${s.team.teamName} — ${s.totalIces} ice${s.totalIces === 1 ? '' : 's'} (S: ${s.starterIces}, B: ${s.benchIces}${split})`
    );
  });

  return lines.join('\n');
}

function escapeCsvCell(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return '';
  let str = String(value);
  if ((/^[\t\r]/.test(str) || /^\s*[=+\-@]/.test(str)) && !/^-?\d+(?:\.\d+)?$/.test(str)) {
    str = `'${str}`;
  }
  return /[",\n\r]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
}

export function formatEventsCsv(events: IceEvent[]): string {
  const headers = [
    'Week',
    'Phase',
    'Team',
    'Manager',
    'Type',
    'Slot',
    'Player',
    'Position',
    'NFL Team',
    'Opponent',
    'Points',
    'GP',
    'GS',
    'Off Snaps',
    'Def Snaps',
    'ST Snaps',
    'Total Snaps',
    'Reason',
  ];

  const rows = events.map((e) => [
    e.week,
    e.phase,
    e.teamName,
    e.managerName,
    e.kind,
    e.lineupSlot,
    e.playerName,
    e.position,
    e.nflTeam ?? '',
    e.snapInfo?.opponent ?? '',
    e.points.toFixed(2),
    e.snapInfo?.gp ?? 0,
    e.snapInfo?.gs ?? 0,
    e.snapInfo?.offSnaps ?? 0,
    e.snapInfo?.defSnaps ?? 0,
    e.snapInfo?.stSnaps ?? 0,
    e.snapInfo?.totalSnaps ?? 0,
    reasonLabel(e.reason),
  ]);

  return [headers, ...rows].map((row) => row.map(escapeCsvCell).join(',')).join('\n');
}
