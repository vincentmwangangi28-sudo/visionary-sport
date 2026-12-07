import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import {
  computeStatisticalMatchProbabilities,
  sanitizeGoalScore,
  slugifyEntity,
  toValidIsoDate,
  validateCanonicalStandingRow,
  validateMatchStatus,
} from '@/lib/footballEngineTypes';
import {
  ENGINE_COMPETITIONS,
  getCompetitions,
  getEngineStatus,
  handleEngineRequest,
  resolveCompetition,
} from '@/server/footballDataEngine';
import { handleFootballRequest } from '@/server/footballHandler';
import { loadTelemetryProviders, probeSingleApiProvider } from '@/services/apiTelemetryService';

describe('Central Football Data Engine (Phase B)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    if (typeof localStorage !== 'undefined') localStorage.clear();
    if (typeof sessionStorage !== 'undefined') sessionStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('registers Kenyan Premier League (ken.1) and major global competitions canonically', () => {
    const res = getCompetitions();
    expect(res.success).toBe(true);
    expect(res.data.length).toBe(ENGINE_COMPETITIONS.length);

    const kpl = res.data.find((c) => c.id === 'ken.1');
    expect(kpl).toBeDefined();
    expect(kpl?.name).toBe('Kenyan Premier League');
    expect(kpl?.country).toBe('Kenya');
    expect(kpl?.isKenyanCompetition).toBe(true);

    expect(resolveCompetition('kpl').id).toBe('ken.1');
    expect(resolveCompetition('epl').id).toBe('eng.1');
    expect(resolveCompetition('39').id).toBe('eng.1');
    expect(resolveCompetition('276').id).toBe('ken.1');
  });

  it('validates canonical standing rows, match statuses, scores, and slugs safely', () => {
    const row = validateCanonicalStandingRow(
      {
        position: 1,
        team: 'Gor Mahia',
        logo: 'https://a.espncdn.com/i/teamlogos/soccer/500/ken.png',
        played: 20,
        won: 14,
        drawn: 4,
        lost: 2,
        gf: 34,
        ga: 12,
        points: 46,
        form: 'WWDWWxyz',
      },
      0
    );

    expect(row).not.toBeNull();
    expect(row?.teamId).toBe('gor-mahia');
    expect(row?.gd).toBe(22);
    expect(row?.pointsPerGame).toBe(2.3);
    expect(row?.goalsPerGame).toBe(1.7);
    expect(row?.concededPerGame).toBe(0.6);
    expect(row?.form).toBe('WWDWW');

    expect(validateCanonicalStandingRow({}, 0)).toBeNull();
    expect(validateMatchStatus('HT')).toBe('halftime');
    expect(validateMatchStatus('1H')).toBe('live');
    expect(validateMatchStatus('FT')).toBe('finished');
    expect(validateMatchStatus('NS')).toBe('upcoming');
    expect(sanitizeGoalScore(3)).toBe(3);
    expect(sanitizeGoalScore(-1)).toBeNull();
    expect(sanitizeGoalScore(99)).toBeNull();
    expect(toValidIsoDate('not-a-date')).toBeNull();
    expect(slugifyEntity('São Paulo FC')).toBe('sao-paulo-fc');
  });

  it('computes non-gambling bivariate Poisson outcome probabilities summing to 100%', () => {
    const probs = computeStatisticalMatchProbabilities({
      homeTeam: 'Arsenal',
      awayTeam: 'Everton',
      homeStanding: {
        position: 1,
        teamId: 'arsenal',
        team: 'Arsenal',
        logo: null,
        played: 20,
        won: 15,
        drawn: 3,
        lost: 2,
        gf: 44,
        ga: 14,
        gd: 30,
        points: 48,
        pointsPerGame: 2.4,
        goalsPerGame: 2.2,
        concededPerGame: 0.7,
        form: 'WWWDW',
      },
      awayStanding: {
        position: 16,
        teamId: 'everton',
        team: 'Everton',
        logo: null,
        played: 20,
        won: 4,
        drawn: 6,
        lost: 10,
        gf: 18,
        ga: 32,
        gd: -14,
        points: 18,
        pointsPerGame: 0.9,
        goalsPerGame: 0.9,
        concededPerGame: 1.6,
        form: 'LLDLL',
      },
    });

    expect(probs.homeWinPct + probs.drawPct + probs.awayWinPct).toBe(100);
    expect(probs.homeWinPct).toBeGreaterThan(probs.awayWinPct);
    expect(probs.projectedOutcome).toBe('Home Win');
    expect(probs.modelVersion).toBe('poisson-baseline-v1');
    expect(probs.inputsUsed[0]).toContain('Verified league standings');
  });

  it('serves Kenyan Premier League standings & average goal aggregates via handleEngineRequest', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = typeof input === 'string' ? input : input.toString();
      if (url.includes('/soccer/ken.1/standings')) {
        return new Response(
          JSON.stringify({
            children: [
              {
                standings: {
                  entries: [
                    {
                      team: { displayName: 'Gor Mahia', logos: [{ href: 'https://example.com/gor.png' }] },
                      form: 'WWWDW',
                      stats: [
                        { name: 'gamesPlayed', value: 10 },
                        { name: 'wins', value: 7 },
                        { name: 'ties', value: 2 },
                        { name: 'losses', value: 1 },
                        { name: 'pointsFor', value: 18 },
                        { name: 'pointsAgainst', value: 6 },
                        { name: 'points', value: 23 },
                        { name: 'pointDifferential', value: 12 },
                      ],
                    },
                    {
                      team: { displayName: 'Tusker FC' },
                      form: 'WDLWW',
                      stats: [
                        { name: 'gamesPlayed', value: 10 },
                        { name: 'wins', value: 6 },
                        { name: 'ties', value: 2 },
                        { name: 'losses', value: 2 },
                        { name: 'pointsFor', value: 14 },
                        { name: 'pointsAgainst', value: 8 },
                        { name: 'points', value: 20 },
                        { name: 'pointDifferential', value: 6 },
                      ],
                    },
                  ],
                },
              },
            ],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      return new Response('{}', { status: 404 });
    });

    const res: any = await handleEngineRequest({ action: 'standings', league: 'ken.1' });
    expect(res.success).toBe(true);
    expect(res.data.competition.id).toBe('ken.1');
    expect(res.data.rows).toHaveLength(2);
    expect(res.data.rows[0].team).toBe('Gor Mahia');
    expect(res.data.totalGoalsScored).toBe(32);
    expect(res.data.avgGoalsPerMatch).toBe(3.2);
  });

  it('returns honest engine status and zero fabricated leaders/referees when providers lack data', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('Network disabled in test'));

    const status = getEngineStatus();
    expect(status.engineVersion).toBe('2.0.0-intelligence');
    const espn = status.providers.find((p) => p.id === 'espn_scoreboard');
    expect(espn?.configured).toBe(true);
    const af = status.providers.find((p) => p.id === 'api_football');
    expect(af?.requiredEnvVars).toContain('API_FOOTBALL_KEY');

    const refRes: any = await handleFootballRequest({ type: 'referees', league: 'EPL' });
    expect(refRes.success).toBe(true);
    expect(refRes.referees).toEqual([]);

    const leaderRes: any = await handleFootballRequest({ type: 'leaders', league: 'EPL' });
    expect(leaderRes.success).toBe(true);
    expect(leaderRes.leaders).toEqual([]);
  });

  it('never fakes HTTP 200 or 100% integrity in apiTelemetryService when provider keys are unconfigured', async () => {
    const providers = loadTelemetryProviders();
    const sm = providers.find((p) => p.id === 'sportmonks');
    const fd = providers.find((p) => p.id === 'football_data');
    expect(sm?.status).toBe('fallback_active');
    expect(sm?.httpStatus).toBe(0);
    expect(sm?.integrity.integrityScore).toBe(0);
    expect(fd?.status).toBe('fallback_active');
    expect(fd?.httpStatus).toBe(0);

    if (sm) {
      const probed = await probeSingleApiProvider(sm);
      expect(probed.updated.status).toBe('fallback_active');
      expect(probed.updated.httpStatus).toBe(0);
      expect(probed.updated.integrity.integrityScore).toBe(0);
    }
  });
});
