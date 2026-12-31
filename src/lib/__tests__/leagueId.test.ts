import { describe, expect, it } from 'vitest';
import { DEFAULT_LEAGUE_ID, parseLeagueId } from '../leagueId';

describe('parseLeagueId', () => {
  it('accepts a raw numeric league ID', () => {
    expect(parseLeagueId('1374445004717576192')).toBe('1374445004717576192');
    expect(parseLeagueId('  1374445004717576192  ')).toBe('1374445004717576192');
  });

  it('extracts league ID from Sleeper URLs', () => {
    expect(parseLeagueId('https://sleeper.com/leagues/1374445004717576192/matchup')).toBe(
      DEFAULT_LEAGUE_ID
    );
    expect(parseLeagueId('https://www.sleeper.com/leagues/1374445004717576192')).toBe(
      DEFAULT_LEAGUE_ID
    );
    expect(parseLeagueId('https://sleeper.app/leagues/987654321098/team?week=4')).toBe(
      '987654321098'
    );
    expect(parseLeagueId('sleeper.com/leagues/1234567890')).toBe('1234567890');
  });

  it('rejects empty, invalid, and non-Sleeper URLs', () => {
    expect(parseLeagueId('')).toBeNull();
    expect(parseLeagueId('   ')).toBeNull();
    expect(parseLeagueId('abc123')).toBeNull();
    expect(parseLeagueId('https://example.com/foo/bar')).toBeNull();
    expect(parseLeagueId('https://evil.com/leagues/1374445004717576192')).toBeNull();
    expect(parseLeagueId('https://not-sleeper.com/leagues/1374445004717576192')).toBeNull();
    expect(parseLeagueId('123')).toBeNull();
  });
});
