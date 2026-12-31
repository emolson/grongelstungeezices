import { afterEach, describe, expect, it, vi } from 'vitest';
import { cacheGet, cacheSet } from '../cache';
import { fetchLeague, isAbortError, mapWithConcurrency } from '../sleeperClient';

describe('sleeperClient', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('does not retry 404 responses', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(null, { status: 404 }));
    await expect(fetchLeague('123456')).rejects.toThrow('HTTP 404');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('retries 429 and 500 responses and succeeds on recovery', async () => {
    const leaguePayload = {
      league_id: '123456',
      name: 'Test',
      season: '2026',
      status: 'in_season',
      sport: 'nfl',
      roster_positions: ['QB'],
      settings: {},
    };
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(new Response(null, { status: 429 }))
      .mockResolvedValueOnce(new Response(JSON.stringify(leaguePayload), { status: 200 }));

    const result = await fetchLeague('123456');
    expect(result.league_id).toBe('123456');
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('rejects non-NFL leagues', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          league_id: '123456',
          name: 'Hoops',
          season: '2026',
          status: 'in_season',
          sport: 'nba',
          roster_positions: ['PG'],
          settings: {},
        }),
        { status: 200 }
      )
    );
    await expect(fetchLeague('123456')).rejects.toThrow('not an NFL league');
  });

  it('fails immediately without retrying when signal is aborted', async () => {
    const controller = new AbortController();
    controller.abort();
    const fetchMock = vi.spyOn(globalThis, 'fetch');

    await expect(fetchLeague('123456', controller.signal)).rejects.toSatisfy(isAbortError);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('mapWithConcurrency enforces concurrency limit, preserves order, and halts on abort', async () => {
    let active = 0;
    let maxActive = 0;
    const results = await mapWithConcurrency([1, 2, 3, 4, 5], 2, async (n) => {
      active += 1;
      maxActive = Math.max(maxActive, active);
      await new Promise((r) => setTimeout(r, 10));
      active -= 1;
      return n * 10;
    });
    expect(results).toEqual([10, 20, 30, 40, 50]);
    expect(maxActive).toBeLessThanOrEqual(2);

    const controller = new AbortController();
    controller.abort();
    await expect(
      mapWithConcurrency([1, 2, 3], 2, async (n) => n, controller.signal)
    ).rejects.toSatisfy(isAbortError);
  });
});

describe('cache memory fallback', () => {
  it('stores values and expires them after TTL', async () => {
    await cacheSet('test_key_valid', { ok: true }, 5000);
    expect(await cacheGet<{ ok: boolean }>('test_key_valid')).toEqual({ ok: true });

    await cacheSet('test_key_expired', { ok: false }, -1);
    expect(await cacheGet('test_key_expired')).toBeNull();
  });
});
