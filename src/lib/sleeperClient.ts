import { cacheGet, cacheSet } from './cache';
import type {
  RawSleeperPlayer,
  SleeperLeague,
  SleeperMatchup,
  SleeperPlayerWeeklyStatsMap,
  SleeperRoster,
  SleeperScheduleGame,
  SleeperUser,
  SlimPlayersMap,
} from '../types/sleeper';

const SLEEPER_V1 = 'https://api.sleeper.app/v1';
const SLEEPER_STATS = 'https://api.sleeper.com/stats/nfl';
const SLEEPER_SCHEDULE = 'https://api.sleeper.com/schedule/nfl/regular';

const PLAYERS_CACHE_KEY = 'players_slim_v1';
const PLAYERS_CACHE_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours
const ACTIVE_SEASON_STATS_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours
const PAST_SEASON_STATS_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

export interface FetchOptions {
  forceRefresh?: boolean;
  isPastSeason?: boolean;
  signal?: AbortSignal;
}

class HttpError extends Error {
  constructor(
    public readonly status: number,
    url: string
  ) {
    super(`HTTP ${status} fetching ${url}`);
  }
}

export function isAbortError(err: unknown): boolean {
  return (
    typeof err === 'object' &&
    err !== null &&
    'name' in err &&
    (err as { name: unknown }).name === 'AbortError'
  );
}

function abortError(): DOMException {
  return new DOMException('Aborted', 'AbortError');
}

function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  if (signal?.aborted) return Promise.reject(abortError());
  return new Promise((resolve, reject) => {
    const onAbort = () => {
      clearTimeout(timer);
      reject(abortError());
    };
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

async function fetchJson<T>(
  url: string,
  options?: { retries?: number; signal?: AbortSignal }
): Promise<T> {
  const retries = options?.retries ?? 2;
  const signal = options?.signal;
  let lastError: unknown;

  for (let attempt = 0; attempt <= retries; attempt++) {
    if (signal?.aborted) throw abortError();
    try {
      const response = await fetch(url, { signal });
      if (!response.ok) {
        if ((response.status === 429 || response.status >= 500) && attempt < retries) {
          await sleep(400 * 2 ** attempt, signal);
          continue;
        }
        throw new HttpError(response.status, url);
      }
      return (await response.json()) as T;
    } catch (err) {
      if (signal?.aborted || isAbortError(err) || err instanceof HttpError) {
        throw err;
      }
      lastError = err;
      if (attempt < retries) {
        await sleep(300 * 2 ** attempt, signal);
      }
    }
  }
  throw lastError instanceof Error ? lastError : new Error(`Failed to fetch ${url}`);
}

export async function mapWithConcurrency<T, R>(
  items: T[],
  limit: number,
  fn: (item: T, index: number) => Promise<R>,
  signal?: AbortSignal
): Promise<R[]> {
  if (items.length === 0) return [];
  const results: R[] = new Array(items.length);
  let nextIndex = 0;

  async function worker() {
    while (nextIndex < items.length) {
      if (signal?.aborted) throw abortError();
      const current = nextIndex++;
      results[current] = await fn(items[current], current);
    }
  }

  const workerCount = Math.min(Math.max(1, limit), items.length);
  await Promise.all(Array.from({ length: workerCount }, () => worker()));
  return results;
}

export async function fetchLeague(
  leagueId: string,
  signal?: AbortSignal
): Promise<SleeperLeague> {
  const league = await fetchJson<SleeperLeague | null>(
    `${SLEEPER_V1}/league/${encodeURIComponent(leagueId)}`,
    { signal }
  );
  if (!league || !league.league_id) {
    throw new Error(`League "${leagueId}" was not found on Sleeper.`);
  }
  if (league.sport && league.sport !== 'nfl') {
    throw new Error(`League "${leagueId}" is not an NFL league (${league.sport}).`);
  }
  return league;
}

export async function fetchUsers(leagueId: string, signal?: AbortSignal): Promise<SleeperUser[]> {
  const users = await fetchJson<SleeperUser[] | null>(
    `${SLEEPER_V1}/league/${encodeURIComponent(leagueId)}/users`,
    { signal }
  );
  return Array.isArray(users) ? users : [];
}

export async function fetchRosters(
  leagueId: string,
  signal?: AbortSignal
): Promise<SleeperRoster[]> {
  const rosters = await fetchJson<SleeperRoster[] | null>(
    `${SLEEPER_V1}/league/${encodeURIComponent(leagueId)}/rosters`,
    { signal }
  );
  return Array.isArray(rosters) ? rosters : [];
}

export async function fetchMatchups(
  leagueId: string,
  week: number,
  signal?: AbortSignal
): Promise<SleeperMatchup[]> {
  const matchups = await fetchJson<SleeperMatchup[] | null>(
    `${SLEEPER_V1}/league/${encodeURIComponent(leagueId)}/matchups/${week}`,
    { signal }
  );
  return Array.isArray(matchups) ? matchups : [];
}

export async function fetchSlimPlayersMap(
  forceRefresh = false,
  signal?: AbortSignal
): Promise<SlimPlayersMap> {
  if (!forceRefresh) {
    const cached = await cacheGet<SlimPlayersMap>(PLAYERS_CACHE_KEY);
    if (cached && Object.keys(cached).length > 0) return cached;
  }

  const raw = await fetchJson<Record<string, RawSleeperPlayer> | null>(
    `${SLEEPER_V1}/players/nfl`,
    { signal }
  );
  if (!raw || typeof raw !== 'object') return {};

  const slim: SlimPlayersMap = {};
  for (const [id, player] of Object.entries(raw)) {
    if (!player) continue;
    const fallbackName = `${player.first_name ?? ''} ${player.last_name ?? ''}`.trim();
    slim[id] = {
      n: player.full_name?.trim() || fallbackName || id,
      p: player.position?.trim() || 'UNKNOWN',
      t: player.team ?? null,
    };
  }

  if (Object.keys(slim).length > 0) {
    await cacheSet(PLAYERS_CACHE_KEY, slim, PLAYERS_CACHE_TTL_MS);
  }
  return slim;
}

export async function fetchPlayerWeeklyStats(
  playerId: string,
  season: string,
  options?: FetchOptions
): Promise<SleeperPlayerWeeklyStatsMap> {
  const cacheKey = `pstats:${season}:${playerId}`;
  if (!options?.forceRefresh) {
    const cached = await cacheGet<SleeperPlayerWeeklyStatsMap>(cacheKey);
    if (cached !== null) return cached;
  }

  const url = `${SLEEPER_STATS}/player/${encodeURIComponent(playerId)}?season_type=regular&season=${encodeURIComponent(season)}&grouping=week`;
  try {
    const data = await fetchJson<SleeperPlayerWeeklyStatsMap | null>(url, {
      retries: 1,
      signal: options?.signal,
    });
    const normalized = data && typeof data === 'object' ? data : {};
    const ttl = options?.isPastSeason ? PAST_SEASON_STATS_TTL_MS : ACTIVE_SEASON_STATS_TTL_MS;
    await cacheSet(cacheKey, normalized, ttl);
    return normalized;
  } catch (err) {
    if (options?.signal?.aborted || isAbortError(err)) throw err;
    return {};
  }
}

export async function fetchNflSchedule(
  season: string,
  options?: FetchOptions
): Promise<SleeperScheduleGame[]> {
  const cacheKey = `nfl_schedule:${season}`;
  if (!options?.forceRefresh) {
    const cached = await cacheGet<SleeperScheduleGame[]>(cacheKey);
    if (cached !== null) return cached;
  }

  const url = `${SLEEPER_SCHEDULE}/${encodeURIComponent(season)}`;
  try {
    const data = await fetchJson<SleeperScheduleGame[] | null>(url, {
      retries: 1,
      signal: options?.signal,
    });
    const normalized = Array.isArray(data) ? data : [];
    const ttl = options?.isPastSeason ? PAST_SEASON_STATS_TTL_MS : ACTIVE_SEASON_STATS_TTL_MS;
    await cacheSet(cacheKey, normalized, ttl);
    return normalized;
  } catch (err) {
    if (options?.signal?.aborted || isAbortError(err)) throw err;
    return [];
  }
}
