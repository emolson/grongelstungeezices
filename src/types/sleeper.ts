export interface SleeperLeagueSettings {
  start_week?: number;
  last_scored_leg?: number;
  leg?: number;
  playoff_week_start?: number;
  [key: string]: unknown;
}

export interface SleeperLeague {
  league_id: string;
  name: string;
  season: string;
  status: string;
  sport?: string;
  previous_league_id?: string | null;
  roster_positions: string[];
  settings: SleeperLeagueSettings;
}

export interface SleeperUser {
  user_id: string;
  display_name: string;
  avatar: string | null;
  metadata?: {
    team_name?: string;
    avatar?: string;
    [key: string]: unknown;
  } | null;
}

export interface SleeperRoster {
  roster_id: number;
  owner_id: string | null;
  players: string[] | null;
  starters: string[] | null;
  settings?: {
    wins?: number;
    losses?: number;
    ties?: number;
    fpts?: number;
    fpts_decimal?: number;
    [key: string]: unknown;
  } | null;
}

export interface SleeperMatchup {
  roster_id: number;
  matchup_id: number | null;
  points: number | null;
  starters: string[] | null;
  starters_points?: number[] | null;
  players: string[] | null;
  players_points: Record<string, number> | null;
}

export interface SleeperPlayerStatsFields {
  gp?: number;
  gs?: number;
  gms_active?: number;
  off_snp?: number;
  def_snp?: number;
  st_snp?: number;
  [key: string]: number | undefined;
}

export interface SleeperPlayerStatEntry {
  opponent?: string | null;
  team?: string | null;
  stats?: SleeperPlayerStatsFields | null;
}

export interface SleeperScheduleGame {
  week: number;
  home: string | null;
  away: string | null;
}

export type SleeperPlayerWeeklyStatsMap = Record<string, SleeperPlayerStatEntry | null>;

export interface RawSleeperPlayer {
  full_name?: string;
  first_name?: string;
  last_name?: string;
  position?: string;
  team?: string | null;
}

export interface SlimPlayer {
  n: string;
  p: string;
  t: string | null;
}

export type SlimPlayersMap = Record<string, SlimPlayer>;

export type SeasonPhase = 'regular' | 'playoffs';
export type PhaseFilter = 'all' | SeasonPhase;
export type IceKind = 'starter' | 'bench';
export type KindFilter = 'all' | IceKind;

export interface IceFilters {
  phase: PhaseFilter;
  kind: KindFilter;
  teamId: number | 'all';
  week: number | 'all';
}

export type IceReason =
  | 'empty_slot'
  | 'negative_points'
  | 'played_zero'
  | 'dnp_inactive'
  | 'bye_week'
  | 'bye_or_no_game';

export interface SnapInfo {
  gp: number;
  gs: number;
  offSnaps: number;
  defSnaps: number;
  stSnaps: number;
  totalSnaps: number;
  opponent: string | null;
  nflTeam: string | null;
}

export interface IceEvent {
  id: string;
  week: number;
  phase: SeasonPhase;
  rosterId: number;
  teamName: string;
  managerName: string;
  kind: IceKind;
  lineupSlot: string;
  playerId: string;
  playerName: string;
  position: string;
  nflTeam: string | null;
  points: number;
  reason: IceReason;
  snapInfo: SnapInfo | null;
}

export interface TeamInfo {
  rosterId: number;
  teamName: string;
  managerName: string;
  avatarUrl: string | null;
  wins: number;
  losses: number;
  ties: number;
  pointsFor: number;
}

export interface TeamIceSummary {
  team: TeamInfo;
  totalIces: number;
  starterIces: number;
  benchIces: number;
  regularTotal: number;
  playoffTotal: number;
  events: IceEvent[];
}

export interface LeagueAnalysis {
  leagueId: string;
  leagueName: string;
  season: string;
  status: string;
  playoffWeekStart: number;
  scoredWeeks: number[];
  unscoredCurrentLeg: number | null;
  previousLeagueId: string | null;
  teams: TeamInfo[];
  events: IceEvent[];
  fetchedAt: number;
}
