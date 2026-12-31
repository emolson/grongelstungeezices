import { describe, expect, it } from 'vitest';
import {
  buildTeamScheduleByWeek,
  buildTeams,
  classifyStarterReason,
  collectCandidateStatPlayerIds,
  determineCandidateWeeks,
  didTeamPlayInWeek,
  evaluateLeagueIces,
  filterEvents,
  formatChatSummary,
  formatEventsCsv,
  isTeamDefense,
  isWeekScored,
  qualifiesForBenchIce,
  reasonLabel,
  resolvePlayerNflTeamForWeek,
  summarizeTeams,
} from '../evaluator';
import type {
  IceEvent,
  SleeperLeague,
  SleeperMatchup,
  SleeperRoster,
  SleeperUser,
  SlimPlayersMap,
} from '../../types/sleeper';

const baseLeague: SleeperLeague = {
  league_id: '1374445004717576192',
  name: 'Grongel Stungeez ',
  season: '2026',
  status: 'post_season',
  roster_positions: ['QB', 'WR', 'K', 'DL', 'BN', 'BN'],
  settings: {
    start_week: 1,
    last_scored_leg: 16,
    leg: 17,
    playoff_week_start: 15,
  },
};

const users: SleeperUser[] = [
  {
    user_id: 'u1',
    display_name: 'Alice',
    avatar: 'abc123',
    metadata: { team_name: 'Ice Kings' },
  },
  {
    user_id: 'u2',
    display_name: 'Bob',
    avatar: null,
    metadata: {},
  },
];

const rosters: SleeperRoster[] = [
  {
    roster_id: 1,
    owner_id: 'u1',
    players: [],
    starters: [],
    settings: { wins: 10, losses: 4, ties: 0, fpts: 1500, fpts_decimal: 45 },
  },
  {
    roster_id: 2,
    owner_id: 'u2',
    players: [],
    starters: [],
    settings: { wins: 5, losses: 9, ties: 0, fpts: 1200, fpts_decimal: 10 },
  },
];

const playersMap: SlimPlayersMap = {
  p_qb: { n: 'Starter QB', p: 'QB', t: 'KC' },
  p_wr_played: { n: 'Zero WR', p: 'WR', t: 'DET' },
  p_wr_st: { n: 'ST WR', p: 'WR', t: 'NO' },
  p_wr_neg: { n: 'Fumble WR', p: 'WR', t: 'GB' },
  p_k: { n: 'Zero K', p: 'K', t: 'HOU' },
  p_dl_zero_snap: { n: 'Ghost DL', p: 'DL', t: 'NYG' },
  p_dl_active_only: { n: 'Inactive WR', p: 'WR', t: 'NO' },
  p_lb_def: { n: 'IDP LB', p: 'LB', t: 'TEN' },
  BUF: { n: 'Buffalo Bills', p: 'DEF', t: 'BUF' },
};

describe('buildTeams', () => {
  it('uses custom team name and falls back to display_name', () => {
    const teams = buildTeams(users, rosters);
    expect(teams).toHaveLength(2);
    expect(teams[0].teamName).toBe('Ice Kings');
    expect(teams[0].avatarUrl).toBe('https://sleepercdn.com/avatars/thumbs/abc123');
    expect(teams[0].pointsFor).toBeCloseTo(1500.45);
    expect(teams[1].teamName).toBe('Bob');
    expect(teams[1].avatarUrl).toBeNull();
  });

  it('allows only https metadata avatars and safe Sleeper CDN avatar hashes', () => {
    const testUsers: SleeperUser[] = [
      {
        user_id: 'https_ok',
        display_name: 'Safe',
        avatar: 'ignored',
        metadata: { avatar: 'https://cdn.example.com/pic.png' },
      },
      {
        user_id: 'http_bad',
        display_name: 'Http',
        avatar: 'valid_hash-1',
        metadata: { avatar: 'http://insecure.example.com/pic.png' },
      },
      {
        user_id: 'js_bad',
        display_name: 'Js',
        avatar: 'valid_hash-2',
        metadata: { avatar: 'javascript:alert(1)' },
      },
      {
        user_id: 'traversal_bad',
        display_name: 'Traversal',
        avatar: '../etc/passwd',
        metadata: {},
      },
    ];
    const testRosters: SleeperRoster[] = testUsers.map((u, idx) => ({
      roster_id: idx + 1,
      owner_id: u.user_id,
      players: [],
      starters: [],
    }));

    const teams = buildTeams(testUsers, testRosters);
    expect(teams[0].avatarUrl).toBe('https://cdn.example.com/pic.png');
    expect(teams[1].avatarUrl).toBe('https://sleepercdn.com/avatars/thumbs/valid_hash-1');
    expect(teams[2].avatarUrl).toBe('https://sleepercdn.com/avatars/thumbs/valid_hash-2');
    expect(teams[3].avatarUrl).toBeNull();
  });
});

describe('qualifiesForBenchIce', () => {
  it('requires <= 0 points, gp >= 1, and total snaps >= 1 for individual players', () => {
    expect(
      qualifiesForBenchIce(0.1, 'p_wr_played', playersMap.p_wr_played, {
        stats: { gp: 1, off_snp: 40 },
      })
    ).toBe(false);
    expect(
      qualifiesForBenchIce(0, 'p_wr_played', playersMap.p_wr_played, {
        stats: { gp: 1, off_snp: 12 },
      })
    ).toBe(true);
    expect(
      qualifiesForBenchIce(0, 'p_wr_st', playersMap.p_wr_st, {
        stats: { gp: 1, st_snp: 4 },
      })
    ).toBe(true);
    expect(
      qualifiesForBenchIce(0, 'p_lb_def', playersMap.p_lb_def, {
        stats: { gp: 1, def_snp: 25 },
      })
    ).toBe(true);
    expect(
      qualifiesForBenchIce(-1.4, 'p_wr_neg', playersMap.p_wr_neg, {
        stats: { gp: 1, off_snp: 8 },
      })
    ).toBe(true);
    expect(
      qualifiesForBenchIce(-1.0, 'p_wr_neg', playersMap.p_wr_neg, {
        stats: { gp: 0, off_snp: 0 },
      })
    ).toBe(false);
    expect(
      qualifiesForBenchIce(0, 'p_dl_zero_snap', playersMap.p_dl_zero_snap, {
        stats: { gp: 1, gms_active: 1 },
      })
    ).toBe(false);
    expect(
      qualifiesForBenchIce(0, 'p_dl_active_only', playersMap.p_dl_active_only, {
        stats: { gms_active: 1 },
      })
    ).toBe(false);
    expect(qualifiesForBenchIce(0, 'p_wr_played', playersMap.p_wr_played, null)).toBe(false);
  });

  it('uses gp >= 1 for Team DEF because Sleeper omits snap fields', () => {
    expect(isTeamDefense('BUF', playersMap.BUF)).toBe(true);
    expect(qualifiesForBenchIce(0, 'BUF', playersMap.BUF, { stats: { gp: 1 } })).toBe(true);
    expect(qualifiesForBenchIce(-2, 'BUF', playersMap.BUF, { stats: { gp: 1 } })).toBe(true);
    expect(qualifiesForBenchIce(0, 'BUF', playersMap.BUF, null)).toBe(false);
  });
});

describe('week detection', () => {
  it('detects unscored weeks where every team and player has 0 points', () => {
    const unscored: SleeperMatchup[] = [
      {
        roster_id: 1,
        matchup_id: 1,
        points: 0,
        starters: ['p_qb'],
        players: ['p_qb'],
        players_points: { p_qb: 0 },
      },
    ];
    expect(isWeekScored(unscored)).toBe(false);

    const scored: SleeperMatchup[] = [
      {
        roster_id: 1,
        matchup_id: 1,
        points: 12.5,
        starters: ['p_qb'],
        players: ['p_qb'],
        players_points: { p_qb: 12.5 },
      },
    ];
    expect(isWeekScored(scored)).toBe(true);
  });

  it('bounds candidate weeks by last_scored_leg and flags unscoredCurrentLeg', () => {
    const { candidateWeeks, unscoredCurrentLeg } = determineCandidateWeeks(baseLeague);
    expect(candidateWeeks).toEqual(Array.from({ length: 16 }, (_, i) => i + 1));
    expect(unscoredCurrentLeg).toBe(17);
  });
});

describe('classifyStarterReason', () => {
  it('classifies empty, negative, played_zero, dnp_inactive, bye_week, and bye_or_no_game', () => {
    expect(classifyStarterReason('0', 0, null, false)).toBe('empty_slot');
    expect(classifyStarterReason('p_qb', -2, null, false)).toBe('negative_points');
    expect(classifyStarterReason('p_qb', 0, null, false)).toBe('bye_or_no_game');
    expect(classifyStarterReason('p_qb', 0, null, false, null)).toBe('bye_or_no_game');
    expect(classifyStarterReason('p_qb', 0, null, false, true)).toBe('dnp_inactive');
    expect(classifyStarterReason('p_qb', 0, null, false, false)).toBe('bye_week');
    expect(reasonLabel('bye_week')).toBe('Bye Week');
    expect(reasonLabel('dnp_inactive')).toBe('DNP / Inactive');
    expect(reasonLabel('bye_or_no_game')).toBe('Bye / No Game');
    expect(
      classifyStarterReason(
        'p_qb',
        0,
        {
          gp: 1,
          gs: 1,
          offSnaps: 5,
          defSnaps: 0,
          stSnaps: 0,
          totalSnaps: 5,
          opponent: 'BUF',
          nflTeam: 'KC',
        },
        false
      )
    ).toBe('played_zero');
    expect(
      classifyStarterReason(
        'p_qb',
        0,
        {
          gp: 1,
          gs: 0,
          offSnaps: 0,
          defSnaps: 0,
          stSnaps: 0,
          totalSnaps: 0,
          opponent: 'BUF',
          nflTeam: 'KC',
        },
        false
      )
    ).toBe('dnp_inactive');
  });
});

describe('collectCandidateStatPlayerIds', () => {
  it('matches evaluateLeagueIces for regular null matchup_id, playoff byes, and starters_points fallback', () => {
    const ids = collectCandidateStatPlayerIds(
      [
        {
          week: 1,
          matchups: [
            {
              roster_id: 1,
              matchup_id: 1,
              points: 10,
              starters: ['p_pos_fallback', 'p_zero_fallback'],
              starters_points: [12.5, 0],
              players: ['p_pos_fallback', 'p_zero_fallback'],
              players_points: null,
            },
            {
              roster_id: 2,
              matchup_id: null, // regular season null matchup_id -> still included
              points: 0,
              starters: ['p_reg_null'],
              players: ['p_reg_null'],
              players_points: { p_reg_null: 0 },
            },
          ],
        },
        {
          week: 15,
          matchups: [
            {
              roster_id: 1,
              matchup_id: 1,
              points: 10,
              starters: ['p_po_active'],
              players: ['p_po_active'],
              players_points: { p_po_active: 0 },
            },
            {
              roster_id: 2,
              matchup_id: null, // playoff bye -> excluded
              points: 0,
              starters: ['p_po_bye'],
              players: ['p_po_bye'],
              players_points: { p_po_bye: 0 },
            },
          ],
        },
      ],
      15
    );

    expect(ids).toEqual(['p_po_active', 'p_reg_null', 'p_zero_fallback']);
  });
});

describe('evaluateLeagueIces, summarizeTeams & filterEvents', () => {
  it('counts starters, empty slots, qualified bench players, and skips playoff byes', () => {
    const teams = buildTeams(users, rosters);

    const scoredWeekMatchups: Array<{ week: number; matchups: SleeperMatchup[] }> = [
      {
        week: 1,
        matchups: [
          {
            roster_id: 1,
            matchup_id: 1,
            points: 20,
            starters: ['p_qb', '0', 'p_k', 'p_dl_zero_snap'],
            players: [
              'p_qb',
              'p_k',
              'p_dl_zero_snap',
              'p_wr_played',
              'p_wr_st',
              'p_dl_active_only',
              'p_wr_neg',
            ],
            players_points: {
              p_qb: 20,
              p_k: 0,
              p_dl_zero_snap: 0,
              p_wr_played: 0,
              p_wr_st: 0,
              p_dl_active_only: 0,
              p_wr_neg: -1.5,
            },
          },
          {
            roster_id: 2,
            matchup_id: 1,
            points: 0.1,
            starters: ['p_wr_played'],
            players: ['p_wr_played', 'BUF'],
            players_points: {
              p_wr_played: 0.1,
              BUF: 0,
            },
          },
        ],
      },
      {
        week: 15,
        matchups: [
          {
            roster_id: 1,
            matchup_id: 1,
            points: 10,
            starters: ['p_qb'],
            players: ['p_qb'],
            players_points: { p_qb: -2 },
          },
          {
            roster_id: 2,
            matchup_id: null,
            points: 0,
            starters: ['p_qb'],
            players: ['p_qb'],
            players_points: { p_qb: 0 },
          },
        ],
      },
    ];

    const analysis = evaluateLeagueIces({
      league: { ...baseLeague, previous_league_id: '0' },
      teams,
      scoredWeekMatchups,
      unscoredCurrentLeg: 17,
      playersMap,
      playerStatsById: {
        p_k: { '1': { stats: { gp: 1, st_snp: 3 }, opponent: 'IND', team: 'HOU' } },
        p_dl_zero_snap: { '1': { stats: { gp: 1, gms_active: 1 }, opponent: 'DAL', team: 'NYG' } },
        p_wr_played: { '1': { stats: { gp: 1, off_snp: 12 }, opponent: 'GB', team: 'DET' } },
        p_wr_st: { '1': { stats: { gp: 1, st_snp: 4 }, opponent: 'CAR', team: 'NO' } },
        p_dl_active_only: { '1': { stats: { gms_active: 1 }, opponent: 'CAR', team: 'NO' } },
        p_wr_neg: { '1': { stats: { gp: 1, off_snp: 8 }, opponent: 'MIN', team: 'GB' } },
        BUF: { '1': { stats: { gp: 1 }, opponent: 'MIA', team: 'BUF' } },
        p_qb: { '15': { stats: { gp: 1, gs: 1, off_snp: 50 }, opponent: 'LV', team: 'KC' } },
      },
      fetchedAt: 1700000000000,
    });

    expect(analysis.leagueName).toBe('Grongel Stungeez');
    expect(analysis.previousLeagueId).toBeNull();

    const validPrev = evaluateLeagueIces({
      league: { ...baseLeague, previous_league_id: '123456789012' },
      teams,
      scoredWeekMatchups: [],
      unscoredCurrentLeg: null,
      playersMap,
      playerStatsById: {},
      fetchedAt: 1700000000000,
    });
    expect(validPrev.previousLeagueId).toBe('123456789012');

    const allSummaries = summarizeTeams(teams, analysis.events);
    expect(allSummaries[0].team.teamName).toBe('Ice Kings');
    expect(allSummaries[0].totalIces).toBe(7);
    expect(allSummaries[0].starterIces).toBe(4);
    expect(allSummaries[0].benchIces).toBe(3);
    expect(allSummaries[0].regularTotal).toBe(6);
    expect(allSummaries[0].playoffTotal).toBe(1);

    expect(allSummaries[1].team.teamName).toBe('Bob');
    expect(allSummaries[1].totalIces).toBe(1);
    expect(allSummaries[1].benchIces).toBe(1);

    const playoffSummaries = summarizeTeams(teams, analysis.events, { phase: 'playoffs' });
    expect(playoffSummaries[0].totalIces).toBe(1);
    expect(playoffSummaries[1].totalIces).toBe(0);

    const starterOnly = summarizeTeams(teams, analysis.events, { kind: 'starter' });
    expect(starterOnly[0].totalIces).toBe(4);
    expect(starterOnly[0].benchIces).toBe(0);
    expect(starterOnly[1].totalIces).toBe(0);

    const benchOnly = summarizeTeams(teams, analysis.events, { kind: 'bench' });
    expect(benchOnly[0].totalIces).toBe(3);
    expect(benchOnly[0].starterIces).toBe(0);
    expect(benchOnly[1].totalIces).toBe(1);

    const bobOnly = summarizeTeams(teams, analysis.events, { teamId: 2 });
    expect(bobOnly).toHaveLength(1);
    expect(bobOnly[0].team.teamName).toBe('Bob');

    const week15Only = summarizeTeams(teams, analysis.events, { week: 15 });
    expect(week15Only[0].totalIces).toBe(1);
    expect(week15Only[0].regularTotal).toBe(0);
    expect(week15Only[0].playoffTotal).toBe(1);

    expect(
      filterEvents(analysis.events, { phase: 'regular', kind: 'bench', teamId: 2, week: 1 })
    ).toHaveLength(1);
    expect(
      filterEvents(analysis.events, { phase: 'playoffs', kind: 'all', teamId: 'all', week: 'all' })
    ).toHaveLength(1);

    const chat = formatChatSummary(analysis, allSummaries, 'all');
    expect(chat).toContain('Grongel Stungeez');
    expect(chat).toContain('Ice Kings');
    expect(chat).toContain('Reg: 6, PO: 1');

    const csv = formatEventsCsv(analysis.events);
    expect(csv.split('\n').length).toBe(analysis.events.length + 1);
    expect(csv).toContain('Empty Slot');
    expect(csv).toContain('Buffalo Bills');
  });

  it('neutralizes CSV formula injection while preserving negative numeric points', () => {
    const base: IceEvent = {
      id: '1',
      week: 1,
      phase: 'regular',
      rosterId: 1,
      teamName: '=1+1',
      managerName: '+cmd',
      kind: 'starter',
      lineupSlot: 'WR',
      playerId: 'p1',
      playerName: '@SUM(A1)',
      position: 'WR',
      nflTeam: ' -1+1',
      points: -1.5,
      reason: 'negative_points',
      snapInfo: {
        gp: 1,
        gs: 1,
        offSnaps: 10,
        defSnaps: 0,
        stSnaps: 0,
        totalSnaps: 10,
        opponent: '\t=1+1',
        nflTeam: 'KC',
      },
    };
    const csv = formatEventsCsv([base]);
    const row = csv.split('\n')[1];
    expect(row).toContain("'=1+1");
    expect(row).toContain("'+cmd");
    expect(row).toContain("'@SUM(A1)");
    expect(row).toContain("' -1+1");
    expect(row).toContain("'\t=1+1");
    expect(row).toContain(',-1.50,');
    expect(row).not.toContain("'-1.50");
  });

  it('distinguishes DNP / Inactive from Bye Week using the NFL schedule', () => {
    const teams = buildTeams(users, rosters);
    const localPlayers: SlimPlayersMap = {
      p_cin_rb: { n: 'Chase Brown', p: 'RB', t: 'CIN' },
      p_bye_wr: { n: 'Bye WR', p: 'WR', t: 'KC' },
      p_traded: { n: 'Traded RB', p: 'RB', t: 'BUF' },
      p_fa: { n: 'Free Agent', p: 'WR', t: null },
    };

    const nflSchedule = [
      { week: 16, home: 'CIN', away: 'CLE' },
      { week: 16, home: 'DET', away: 'GB' },
    ];

    const scheduleByWeek = buildTeamScheduleByWeek(nflSchedule);
    expect(didTeamPlayInWeek('CIN', 16, scheduleByWeek)).toBe(true);
    expect(didTeamPlayInWeek('KC', 16, scheduleByWeek)).toBe(false);
    expect(didTeamPlayInWeek('CIN', 17, scheduleByWeek)).toBeNull();
    expect(didTeamPlayInWeek(null, 16, scheduleByWeek)).toBeNull();

    expect(
      resolvePlayerNflTeamForWeek(
        'p_traded',
        16,
        localPlayers.p_traded,
        { '15': { team: 'CIN', stats: { gp: 1, off_snp: 30 } } },
        false
      )
    ).toBe('CIN');

    const analysis = evaluateLeagueIces({
      league: baseLeague,
      teams,
      scoredWeekMatchups: [
        {
          week: 16,
          matchups: [
            {
              roster_id: 1,
              matchup_id: 1,
              points: 10,
              starters: ['p_cin_rb', 'p_bye_wr', 'p_traded', 'p_fa'],
              players: ['p_cin_rb', 'p_bye_wr', 'p_traded', 'p_fa'],
              players_points: { p_cin_rb: 0, p_bye_wr: 0, p_traded: 0, p_fa: 0 },
            },
          ],
        },
      ],
      unscoredCurrentLeg: 17,
      playersMap: localPlayers,
      playerStatsById: {
        p_cin_rb: { '16': null },
        p_bye_wr: { '16': null },
        p_traded: {
          '15': { team: 'CIN', stats: { gp: 1, off_snp: 30 } },
          '16': null,
        },
        p_fa: {},
      },
      nflSchedule,
      fetchedAt: 1700000000000,
    });

    const byPlayer = new Map(analysis.events.map((e) => [e.playerId, e]));
    expect(byPlayer.get('p_cin_rb')?.reason).toBe('dnp_inactive');
    expect(byPlayer.get('p_bye_wr')?.reason).toBe('bye_week');
    expect(byPlayer.get('p_traded')?.nflTeam).toBe('CIN');
    expect(byPlayer.get('p_traded')?.reason).toBe('dnp_inactive');
    expect(byPlayer.get('p_fa')?.reason).toBe('bye_or_no_game');
  });
});
