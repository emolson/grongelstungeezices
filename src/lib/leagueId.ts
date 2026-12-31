export const DEFAULT_LEAGUE_ID = '1374445004717576192';

/**
 * Extracts a numeric Sleeper league ID from either a raw ID string
 * or a Sleeper league URL (e.g. https://sleeper.com/leagues/1374445004717576192/matchup).
 */
export function parseLeagueId(input: string): string | null {
  const trimmed = input.trim();
  if (/^\d{6,30}$/.test(trimmed)) return trimmed;
  return (
    trimmed.match(
      /^(?:https?:\/\/)?(?:[\w-]+\.)?sleeper\.(?:com|app)\/leagues\/(\d{6,30})(?:\/|$|\?|#)/i
    )?.[1] ?? null
  );
}
