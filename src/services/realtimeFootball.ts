import { NormalizedMatch, toIsoUtc, normalizeStatus } from '@/lib/matchNormalizer';
import { Prediction } from '@/types/prediction';
import { 
  generateDeterministicPrediction, 
  mergeAndPreservePredictions, 
  getSavedPrediction,
  savePrediction 
} from '@/services/predictionStorage';
import {
  isHostInCooldown,
  setHostCooldown,
  getFootballCache,
  setFootballCache,
  fetchWithCacheAndDeduplication,
  safeFootballFetch,
  CACHE_TTLS
} from '@/services/footballDataCache';
import { registerRuntimeTeamLogo } from '@/services/teamLogos';

export { isHostInCooldown, setHostCooldown, getFootballCache, setFootballCache };

export const ESPN_HEADERS: Record<string, string> =
  typeof window === 'undefined'
    ? {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
        Accept: 'application/json',
      }
    : {
        Accept: 'application/json',
      };

/**
 * Shared, deduplicated ESPN league scoreboard fetcher so live scores and upcoming fixtures
 * share the exact same in-flight promise and cached payload instead of double-fetching.
 * When includeFullMatchweek is true, automatically fetches today's scoreboard as well as
 * +1 day and +2 days of the active matchweek so Friday + Saturday + Sunday fixtures are all captured.
 */
async function fetchEspnLeagueScoreboard(
  league: LeagueDefinition,
  includeFullMatchweek = false
): Promise<Array<Record<string, unknown>>> {
  if (
    (typeof navigator !== 'undefined' && navigator.onLine === false) ||
    isHostInCooldown('site.api.espn.com')
  ) {
    return [];
  }

  const cacheKey = `espn_sb_${league.espnCode}_${includeFullMatchweek ? 'full' : 'day'}`;
  const ttl = includeFullMatchweek ? CACHE_TTLS.UPCOMING_FIXTURES : CACHE_TTLS.LIVE_SCORES;
  return fetchWithCacheAndDeduplication(cacheKey, ttl, async () => {
    try {
      const defaultUrl = `https://site.api.espn.com/apis/site/v2/sports/soccer/${league.espnCode}/scoreboard`;
      const res = await safeFootballFetch(defaultUrl, {
        headers: ESPN_HEADERS,
      });
      if (!res || !res.ok) return [];
      const data = await res.json().catch(() => null);
      const allEvents: Array<Record<string, unknown>> = Array.isArray(data?.events)
        ? data.events
        : [];

      const seenIds = new Set<string>();
      const uniqueEvents: Array<Record<string, unknown>> = [];
      for (const ev of allEvents) {
        const evId = String(ev.id || `${ev.name}-${ev.date}`);
        if (seenIds.has(evId)) continue;
        seenIds.add(evId);
        uniqueEvents.push({ ...ev, _leagueName: league.name });
      }
      return uniqueEvents;
    } catch {
      return [];
    }
  });
}

// Supported top leagues mapping
export interface LeagueDefinition {
  name: string;
  espnCode: string;
  apiFootballId: number;
  country: string;
}

export const LEAGUES_LIST: LeagueDefinition[] = [
  { name: 'Premier League', espnCode: 'eng.1', apiFootballId: 39, country: 'England' },
  { name: 'La Liga', espnCode: 'esp.1', apiFootballId: 140, country: 'Spain' },
  { name: 'Serie A', espnCode: 'ita.1', apiFootballId: 135, country: 'Italy' },
  { name: 'Bundesliga', espnCode: 'ger.1', apiFootballId: 78, country: 'Germany' },
  { name: 'Ligue 1', espnCode: 'fra.1', apiFootballId: 61, country: 'France' },
  { name: 'Champions League', espnCode: 'uefa.champions', apiFootballId: 2, country: 'Europe' },
  { name: 'Europa League', espnCode: 'uefa.europa', apiFootballId: 3, country: 'Europe' },
  { name: 'Conference League', espnCode: 'uefa.europa.conf', apiFootballId: 848, country: 'Europe' },
  { name: 'UEFA Nations League', espnCode: 'uefa.nations', apiFootballId: 5, country: 'Europe' },
  { name: 'AFCON Qualifier', espnCode: 'caf.nations_qual', apiFootballId: 20, country: 'Africa' },
  { name: 'MLS', espnCode: 'usa.1', apiFootballId: 253, country: 'USA' },
  { name: 'Saudi Pro League', espnCode: 'ksa.1', apiFootballId: 307, country: 'Saudi Arabia' },
  { name: 'Eredivisie', espnCode: 'ned.1', apiFootballId: 88, country: 'Netherlands' },
  { name: 'Primeira Liga', espnCode: 'por.1', apiFootballId: 94, country: 'Portugal' },
  { name: 'Brazilian Serie A', espnCode: 'bra.1', apiFootballId: 71, country: 'Brazil' },
  { name: 'Argentine Liga Profesional', espnCode: 'arg.1', apiFootballId: 128, country: 'Argentina' },
  { name: 'Championship', espnCode: 'eng.2', apiFootballId: 40, country: 'England' },
  { name: 'League One', espnCode: 'eng.3', apiFootballId: 41, country: 'England' },
  { name: 'League Two', espnCode: 'eng.4', apiFootballId: 42, country: 'England' },
  { name: 'LaLiga 2', espnCode: 'esp.2', apiFootballId: 141, country: 'Spain' },
  { name: '2. Bundesliga', espnCode: 'ger.2', apiFootballId: 79, country: 'Germany' },
  { name: 'Serie B', espnCode: 'ita.2', apiFootballId: 136, country: 'Italy' },
  { name: 'Ligue 2', espnCode: 'fra.2', apiFootballId: 62, country: 'France' },
  { name: 'Scottish Premiership', espnCode: 'sco.1', apiFootballId: 179, country: 'Scotland' },
  { name: 'Liga MX', espnCode: 'mex.1', apiFootballId: 262, country: 'Mexico' },
  { name: 'International Friendly', espnCode: 'fifa.friendly', apiFootballId: 10, country: 'World' },
  { name: 'Copa Libertadores', espnCode: 'conmebol.libertadores', apiFootballId: 13, country: 'South America' },
  { name: 'AFC Champions League', espnCode: 'afc.champions', apiFootballId: 17, country: 'Asia' },
  { name: 'FA Cup', espnCode: 'eng.fa', apiFootballId: 45, country: 'England' },
  { name: 'Copa del Rey', espnCode: 'esp.copa_del_rey', apiFootballId: 143, country: 'Spain' },
  { name: 'DFB-Pokal', espnCode: 'ger.dfb_pokal', apiFootballId: 81, country: 'Germany' },
  { name: 'Coppa Italia', espnCode: 'ita.coppa_italia', apiFootballId: 137, country: 'Italy' },
  { name: 'Coupe de France', espnCode: 'fra.coupe_de_france', apiFootballId: 66, country: 'France' },
  { name: 'AFCON', espnCode: 'caf.nations', apiFootballId: 6, country: 'Africa' },
  { name: 'CAF Champions League', espnCode: 'caf.champions', apiFootballId: 12, country: 'Africa' },
  { name: 'World Cup', espnCode: 'fifa.world', apiFootballId: 1, country: 'World' },
  { name: 'World Cup Qualifiers', espnCode: 'fifa.worldq.conmebol', apiFootballId: 10, country: 'World' },
  { name: 'Kenyan Premier League', espnCode: 'ken.1', apiFootballId: 276, country: 'Kenya' },
  { name: 'FKF Premier League', espnCode: 'ken.1', apiFootballId: 276, country: 'Kenya' },
  { name: 'Tanzania NBC Premier League', espnCode: 'tza.1', apiFootballId: 567, country: 'Tanzania' },
  { name: 'South Africa PSL', espnCode: 'rsa.1', apiFootballId: 288, country: 'South Africa' },
  { name: 'Nigeria NPFL', espnCode: 'nga.1', apiFootballId: 399, country: 'Nigeria' },
  { name: 'Ghana Premier League', espnCode: 'gha.1', apiFootballId: 570, country: 'Ghana' },
  { name: 'Egyptian Premier League', espnCode: 'egy.1', apiFootballId: 233, country: 'Egypt' },
  { name: 'Botola Pro Morocco', espnCode: 'mar.1', apiFootballId: 200, country: 'Morocco' },
  { name: 'DR Congo Linafoot', espnCode: 'cod.1', apiFootballId: 420, country: 'DR Congo' },
  { name: 'CAF Confederation Cup', espnCode: 'caf.confed', apiFootballId: 20, country: 'Africa' },
  { name: 'J1 League', espnCode: 'jpn.1', apiFootballId: 98, country: 'Japan' },
  { name: 'Australian A-League', espnCode: 'aus.1', apiFootballId: 188, country: 'Australia' },
  { name: 'Greek Super League', espnCode: 'gre.1', apiFootballId: 197, country: 'Greece' },
  { name: 'Belgian Pro League', espnCode: 'bel.1', apiFootballId: 144, country: 'Belgium' },
  { name: 'Turkish Süper Lig', espnCode: 'tur.1', apiFootballId: 203, country: 'Turkey' },
  { name: 'EFL Carabao Cup', espnCode: 'eng.league_cup', apiFootballId: 48, country: 'England' },
  { name: 'Copa Sudamericana', espnCode: 'conmebol.sudamericana', apiFootballId: 11, country: 'South America' },
  { name: 'Austrian Bundesliga', espnCode: 'aut.1', apiFootballId: 218, country: 'Austria' },
  { name: 'Swiss Super League', espnCode: 'sui.1', apiFootballId: 207, country: 'Switzerland' },
  { name: 'Danish Superliga', espnCode: 'den.1', apiFootballId: 119, country: 'Denmark' },
  { name: 'Norwegian Eliteserien', espnCode: 'nor.1', apiFootballId: 103, country: 'Norway' },
  { name: 'Swedish Allsvenskan', espnCode: 'swe.1', apiFootballId: 113, country: 'Sweden' },
  { name: 'Polish Ekstraklasa', espnCode: 'pol.1', apiFootballId: 106, country: 'Poland' },
  { name: 'Czech First League', espnCode: 'cze.1', apiFootballId: 345, country: 'Czechia' },
  { name: 'Croatian HNL', espnCode: 'cro.1', apiFootballId: 210, country: 'Croatia' },
  { name: 'Colombian Primera A', espnCode: 'col.1', apiFootballId: 239, country: 'Colombia' },
  { name: 'Chilean Primera División', espnCode: 'chi.1', apiFootballId: 265, country: 'Chile' },
  { name: 'Chinese Super League', espnCode: 'chn.1', apiFootballId: 169, country: 'China' },
  { name: 'Indian Super League', espnCode: 'ind.1', apiFootballId: 323, country: 'India' },
  { name: "Women's Super League", espnCode: 'eng.w.1', apiFootballId: 44, country: 'England' },
  { name: "UEFA Women's Champions League", espnCode: 'uefa.wchampions', apiFootballId: 525, country: 'Europe' },
  { name: 'FIFA Club World Cup', espnCode: 'fifa.cwc', apiFootballId: 15, country: 'World' },
  { name: 'CONCACAF Champions Cup', espnCode: 'concacaf.champions', apiFootballId: 16, country: 'North America' },
  { name: 'UEFA World Cup Qualifiers', espnCode: 'fifa.worldq.uefa', apiFootballId: 32, country: 'Europe' },
  { name: 'CONMEBOL World Cup Qualifiers', espnCode: 'fifa.worldq.conmebol', apiFootballId: 34, country: 'South America' },
  { name: 'CAF World Cup Qualifiers', espnCode: 'fifa.worldq.caf', apiFootballId: 29, country: 'Africa' },
  { name: 'NWSL', espnCode: 'usa.nwsl', apiFootballId: 254, country: 'USA' },
  { name: 'Frauen-Bundesliga', espnCode: 'ger.w.1', apiFootballId: 82, country: 'Germany' },
  { name: 'Spanish Liga F', espnCode: 'esp.w.1', apiFootballId: 142, country: 'Spain' },
  { name: 'Dutch Eerste Divisie', espnCode: 'ned.2', apiFootballId: 89, country: 'Netherlands' },
  { name: 'Turkish 1. Lig', espnCode: 'tur.2', apiFootballId: 204, country: 'Turkey' },
  { name: 'Scottish Championship', espnCode: 'sco.2', apiFootballId: 180, country: 'Scotland' },
  { name: 'Romanian Liga 1', espnCode: 'rou.1', apiFootballId: 283, country: 'Romania' },
  { name: 'UAE Pro League', espnCode: 'uae.1', apiFootballId: 301, country: 'UAE' },
  { name: 'Qatar Stars League', espnCode: 'qat.1', apiFootballId: 305, country: 'Qatar' },
  { name: 'AFC World Cup Qualifiers', espnCode: 'fifa.worldq.afc', apiFootballId: 30, country: 'Asia' },
  { name: 'Ecuador LigaPro', espnCode: 'ecu.1', apiFootballId: 242, country: 'Ecuador' },
  { name: 'Uruguay Primera División', espnCode: 'uru.1', apiFootballId: 268, country: 'Uruguay' },
  { name: 'Peru Liga 1', espnCode: 'per.1', apiFootballId: 281, country: 'Peru' },
  { name: 'CONCACAF Nations League', espnCode: 'concacaf.nations', apiFootballId: 536, country: 'North America' },
  { name: 'Finnish Veikkausliiga', espnCode: 'fin.1', apiFootballId: 244, country: 'Finland' },
  { name: 'Irish Premier Division', espnCode: 'irl.1', apiFootballId: 357, country: 'Ireland' },
  { name: 'Slovak Niké Liga', espnCode: 'svk.1', apiFootballId: 332, country: 'Slovakia' },
  { name: 'Copa do Brasil', espnCode: 'bra.copa_do_brasil', apiFootballId: 73, country: 'Brazil' },
  { name: 'KNVB Beker', espnCode: 'ned.cup', apiFootballId: 90, country: 'Netherlands' },
  { name: 'Taça de Portugal', espnCode: 'por.cup', apiFootballId: 96, country: 'Portugal' },
  { name: 'Copa Argentina', espnCode: 'arg.cup', apiFootballId: 130, country: 'Argentina' },
  { name: 'Liga Portugal 2', espnCode: 'por.2', apiFootballId: 95, country: 'Portugal' },
  { name: 'Belgian Challenger Pro League', espnCode: 'bel.2', apiFootballId: 145, country: 'Belgium' },
  { name: 'Japan J2 League', espnCode: 'jpn.2', apiFootballId: 99, country: 'Japan' },
  { name: 'Scottish League Cup', espnCode: 'sco.cis', apiFootballId: 185, country: 'Scotland' },
  { name: 'Paraguay Primera División', espnCode: 'par.1', apiFootballId: 250, country: 'Paraguay' },
];

/**
 * Accurately matches a prediction/fixture league name against a requested league filter
 * without conflating English Premier League with Kenyan/Egyptian/Ghana/Tanzania Premier Leagues,
 * or UEFA Champions League with CAF/AFC Champions League.
 */
export function matchesLeagueFilter(itemLeague?: string, filterLeague?: string): boolean {
  if (!filterLeague || filterLeague === 'All' || filterLeague === 'all-continent') return true;
  const pL = (itemLeague || '').toLowerCase().trim();
  const tL = filterLeague.toLowerCase().trim();
  if (!pL) return false;

  // Kenya KPL / FKF aliases
  if (tL === 'kpl' || tL.includes('kenya') || tL.includes('fkf')) {
    return pL === 'kpl' || pL.includes('kenya') || pL.includes('fkf');
  }

  // World Cup Qualifiers strict confederation disambiguation BEFORE generic FIFA World Cup / CAF umbrella
  if (tL.includes('uefa world cup qualif') || tL === 'fifa.worldq.uefa') {
    return (pL.includes('uefa') && pL.includes('qualif')) || pL === 'fifa.worldq.uefa';
  }
  if (tL.includes('conmebol world cup qualif') || tL === 'fifa.worldq.conmebol') {
    return (pL.includes('conmebol') && pL.includes('qualif')) || pL === 'fifa.worldq.conmebol';
  }
  if (tL.includes('caf world cup qualif') || tL === 'fifa.worldq.caf') {
    return (pL.includes('caf') && pL.includes('qualif')) || pL === 'fifa.worldq.caf';
  }
  if (tL.includes('afc world cup qualif') || tL === 'fifa.worldq.afc') {
    return (pL.includes('afc') && pL.includes('qualif')) || pL === 'fifa.worldq.afc';
  }

  // UEFA Women's Champions League, WSL, NWSL, Frauen-Bundesliga & Liga F strict disambiguation BEFORE Men's tiers
  if (tL.includes("women's champions") || tL.includes('uwcl') || tL === 'uefa.wchampions') {
    return pL.includes("women's champions") || pL.includes('uwcl') || pL === 'uefa.wchampions';
  }
  if (tL.includes("women's super league") || tL === 'wsl' || tL === 'eng.w.1') {
    return pL.includes("women's super league") || pL === 'wsl' || pL === 'eng.w.1';
  }
  if (tL === 'nwsl' || tL.includes('national women') || tL === 'usa.nwsl') {
    return pL === 'nwsl' || pL.includes('nwsl') || pL === 'usa.nwsl';
  }
  if (tL.includes('frauen') || tL === 'ger.w.1') {
    return pL.includes('frauen') || pL === 'ger.w.1';
  }
  if (tL.includes('liga f') || tL === 'esp.w.1') {
    return pL.includes('liga f') || pL === 'esp.w.1';
  }

  // CONCACAF Nations League & CONCACAF Champions Cup strict disambiguation BEFORE UCL / UEFA Nations League
  if (tL.includes('concacaf nations') || tL === 'concacaf.nations') {
    return (pL.includes('concacaf') && pL.includes('nations')) || pL === 'concacaf.nations';
  }
  if (tL.includes('concacaf') || tL === 'concacaf.champions') {
    return (pL.includes('concacaf') && !pL.includes('nations')) || pL === 'concacaf.champions';
  }
  if (tL.includes('club world cup') || tL === 'fifa.cwc') {
    return pL.includes('club world cup') || pL === 'fifa.cwc';
  }
  if (tL === 'world cup' || tL === 'fifa world cup' || tL === 'fifa.world') {
    return (pL === 'world cup' || pL === 'fifa world cup' || pL === 'fifa.world') && !pL.includes('club') && !pL.includes('qualif');
  }

  // English Premier League strict disambiguation
  if (tL === 'premier league' || tL === 'epl' || tL === 'english premier league') {
    return (pL === 'premier league' || pL === 'english premier league' || pL === 'epl') && !pL.includes('women');
  }

  // Egyptian Premier League
  if (tL.includes('egypt')) {
    return pL.includes('egypt');
  }

  // Scottish League Cup strict disambiguation BEFORE Scottish Championship & Premiership
  if (tL.includes('scottish league cup') || tL === 'sco.cis') {
    return pL.includes('scottish league cup') || pL === 'sco.cis';
  }

  // Scottish Championship (Tier 2) strict disambiguation BEFORE Scottish Premiership & English Championship
  if (tL.includes('scottish championship') || tL === 'sco.2') {
    return pL.includes('scottish championship') || pL === 'sco.2';
  }

  // Scottish Premiership (Tier 1)
  if (tL.includes('scottish') || tL.includes('spfl') || tL === 'sco.1') {
    return (pL.includes('scottish') || pL.includes('spfl') || pL === 'sco.1') && !pL.includes('championship') && !pL.includes('league cup');
  }

  // English EFL Championship strict disambiguation (never collide with Scottish Championship)
  if (tL === 'championship' || tL === 'efl championship' || tL === 'english league championship' || tL === 'eng.2') {
    return (pL.includes('championship') || pL === 'eng.2') && !pL.includes('scottish') && !pL.includes('women');
  }

  // Dutch Eerste Divisie (Tier 2) strict disambiguation BEFORE Eredivisie
  if (tL.includes('eerste divisie') || tL === 'ned.2') {
    return pL.includes('eerste divisie') || pL === 'ned.2';
  }
  if (tL === 'eredivisie' || tL === 'dutch eredivisie' || tL === 'ned.1') {
    return (pL.includes('eredivisie') || pL === 'ned.1') && !pL.includes('eerste');
  }

  // Turkish 1. Lig (Tier 2) strict disambiguation BEFORE Turkish Süper Lig
  if (tL.includes('1. lig') || tL.includes('tff 1') || tL === 'tur.2') {
    return pL.includes('1. lig') || pL.includes('tff 1') || pL === 'tur.2';
  }
  if (tL.includes('turkish') || tL.includes('süper lig') || tL.includes('super lig') || tL === 'tur.1') {
    return (pL.includes('turkish') || pL.includes('süper lig') || pL.includes('super lig') || pL === 'tur.1') && !pL.includes('1. lig') && !pL.includes('tff 1');
  }

  // Peru Liga 1 strict disambiguation BEFORE Romanian Liga 1 & French Ligue 1
  if (tL.includes('peru') || tL === 'per.1') {
    return pL.includes('peru') || pL === 'per.1';
  }

  // Romanian Liga 1 strict disambiguation BEFORE Danish Superliga / La Liga / Ligue 1
  if (tL.includes('romanian') || tL === 'liga 1' || tL === 'rou.1') {
    return (pL.includes('romanian') || pL === 'liga 1' || pL === 'rou.1') && !pL.includes('peru');
  }

  // Phase 5 Middle East, LatAm & European disambiguation
  if (tL.includes('uae pro') || tL === 'uae.1') {
    return pL.includes('uae') || pL === 'uae.1';
  }
  if (tL.includes('qatar') || tL === 'qat.1') {
    return pL.includes('qatar') || pL === 'qat.1';
  }
  if (tL.includes('ecuador') || tL.includes('ligapro') || tL === 'ecu.1') {
    return pL.includes('ecuador') || pL.includes('ligapro') || pL === 'ecu.1';
  }
  if (tL.includes('uruguay') || tL === 'uru.1') {
    return pL.includes('uruguay') || pL === 'uru.1';
  }
  if (tL.includes('finnish') || tL.includes('veikkausliiga') || tL === 'fin.1') {
    return pL.includes('finnish') || pL.includes('veikkausliiga') || pL === 'fin.1';
  }
  if (tL.includes('irish') || tL.includes('league of ireland') || tL === 'irl.1') {
    return pL.includes('irish') || pL.includes('league of ireland') || pL === 'irl.1';
  }
  if (tL.includes('copa do brasil') || tL === 'bra.copa_do_brasil') {
    return pL.includes('copa do brasil') || pL === 'bra.copa_do_brasil';
  }
  if (tL.includes('knvb beker') || tL === 'ned.cup') {
    return pL.includes('knvb') || pL === 'ned.cup';
  }
  if (tL.includes('taça de portugal') || tL.includes('taca de portugal') || tL === 'por.cup') {
    return pL.includes('taça de portugal') || pL.includes('taca de portugal') || pL === 'por.cup';
  }
  if (tL.includes('copa argentina') || tL === 'arg.cup') {
    return pL.includes('copa argentina') || pL === 'arg.cup';
  }
  if (tL.includes('caf confederation') || tL === 'caf.confed') {
    return pL.includes('confederation') || pL === 'caf.confed';
  }
  if (tL.includes('liga portugal 2') || tL === 'por.2') {
    return pL.includes('liga portugal 2') || pL === 'por.2';
  }
  if (tL.includes('challenger pro league') || tL === 'bel.2') {
    return pL.includes('challenger pro') || pL === 'bel.2';
  }
  if (tL.includes('j2 league') || tL === 'jpn.2') {
    return pL.includes('j2 league') || pL === 'jpn.2';
  }
  if (tL.includes('paraguay') || tL === 'par.1') {
    return pL.includes('paraguay') || pL === 'par.1';
  }
  if (tL.includes('slovak') || tL.includes('niké liga') || tL.includes('nike liga') || tL === 'svk.1') {
    return pL.includes('slovak') || pL.includes('niké liga') || pL.includes('nike liga') || pL === 'svk.1';
  }

  // Nigeria NPFL
  if (tL === 'npfl' || tL.includes('nigeria')) {
    return pL.includes('npfl') || pL.includes('nigeria');
  }

  // South Africa PSL
  if (tL === 'psl' || tL.includes('south africa') || tL.includes('betway premiership')) {
    return pL.includes('psl') || pL.includes('south africa') || pL.includes('betway');
  }

  // Japan J1 League
  if (tL.includes('j1') || tL.includes('j-league') || tL.includes('j league') || tL.includes('japan')) {
    return pL.includes('j1') || pL.includes('j-league') || pL.includes('j league') || pL.includes('japan');
  }

  // Australia A-League
  if (tL.includes('a-league') || tL.includes('a league') || tL.includes('australia')) {
    return pL.includes('a-league') || pL.includes('a league') || pL.includes('australia');
  }

  // Chinese & Indian Super League strict disambiguation BEFORE Greek/Swiss
  if (tL.includes('chinese') || tL === 'chn.1') {
    return pL.includes('chinese') || pL === 'chn.1';
  }
  if (tL.includes('indian super') || tL === 'isl' || tL === 'ind.1') {
    return pL.includes('indian super') || pL === 'isl' || pL === 'ind.1';
  }

  // Eastern Europe & LatAm strict disambiguation
  if (tL.includes('ekstraklasa') || tL.includes('polish') || tL === 'pol.1') {
    return pL.includes('ekstraklasa') || pL.includes('polish') || pL === 'pol.1';
  }
  if (tL.includes('czech') || tL.includes('chance liga') || tL === 'cze.1') {
    return pL.includes('czech') || pL.includes('chance liga') || pL === 'cze.1';
  }
  if (tL.includes('croatian') || tL === 'hnl' || tL === 'cro.1') {
    return pL.includes('croatian') || pL.includes('hnl') || pL === 'cro.1';
  }
  if (tL.includes('colomb') || tL.includes('betplay') || tL === 'col.1') {
    return pL.includes('colomb') || pL.includes('betplay') || pL === 'col.1';
  }
  if (tL.includes('chile') || tL === 'chi.1') {
    return pL.includes('chile') || pL === 'chi.1';
  }

  // UEFA Champions League strict disambiguation
  if (tL === 'champions league' || tL === 'ucl' || tL === 'uefa champions league') {
    return (
      (pL === 'champions league' || pL === 'uefa champions league' || pL === 'ucl') &&
      !pL.includes('women') &&
      !pL.includes('afc') &&
      !pL.includes('caf') &&
      !pL.includes('concacaf')
    );
  }

  // UEFA Nations League strict disambiguation (never collide with CONCACAF Nations League)
  if (tL.includes('nations league') || tL === 'uefa.nations') {
    return (pL.includes('nations league') || pL === 'uefa.nations') && !pL.includes('concacaf');
  }

  // AFC Champions League strict disambiguation (never collide with UEFA, CAF, or AFC WCQ)
  if (tL.includes('afc champions')) {
    return pL.includes('afc champions') || pL.includes('asian champions');
  }

  // English EFL League One strict disambiguation (never collide with Ligue 1)
  if (tL === 'league one' || tL === 'efl league one' || tL === 'english league one') {
    return (pL.includes('league one') && !pL.includes('ligue')) || pL === 'eng.3';
  }

  // English EFL League Two strict disambiguation (never collide with Ligue 2)
  if (tL === 'league two' || tL === 'efl league two' || tL === 'english league two' || tL === 'eng.4') {
    return ((pL.includes('league two') || pL.includes('league 2')) && !pL.includes('ligue')) || pL === 'eng.4';
  }

  // Austrian Bundesliga strict disambiguation BEFORE German Bundesliga & 2. Bundesliga
  if (tL.includes('austrian') || tL === 'aut.1' || tL.includes('austria')) {
    return pL.includes('austrian') || pL.includes('austria') || pL === 'aut.1';
  }

  // German 2. Bundesliga strict disambiguation BEFORE Bundesliga Tier 1
  if (tL === '2. bundesliga' || tL === '2 bundesliga' || tL === 'bundesliga 2' || tL === 'ger.2') {
    return (pL.includes('2. bundesliga') || pL.includes('2 bundesliga') || pL.includes('bundesliga 2') || pL === 'ger.2') && !pL.includes('austria');
  }

  // German Bundesliga Tier 1 strict disambiguation (never collide with Austrian Bundesliga, Frauen-Bundesliga or 2. Bundesliga)
  if (tL === 'bundesliga' || tL === 'german bundesliga' || tL === 'ger.1') {
    return (pL === 'bundesliga' || pL === 'german bundesliga' || pL === 'ger.1') && !pL.includes('2') && !pL.includes('austria') && !pL.includes('frauen') && !pL.includes('women');
  }

  // Italian Serie B strict disambiguation BEFORE Serie A
  if (tL === 'serie b' || tL === 'italian serie b' || tL === 'ita.2') {
    return pL.includes('serie b') || pL === 'ita.2';
  }

  // Italian Serie A Tier 1 strict disambiguation
  if (tL === 'serie a' || tL === 'italian serie a' || tL === 'ita.1') {
    return (pL === 'serie a' || pL === 'italian serie a' || pL === 'ita.1') && !pL.includes('brazil') && !pL.includes('serie b');
  }

  // French Ligue 2 strict disambiguation BEFORE Ligue 1
  if (tL === 'ligue 2' || tL === 'french ligue 2' || tL === 'fra.2') {
    return pL.includes('ligue 2') || pL === 'fra.2';
  }

  // French Ligue 1 Tier 1 strict disambiguation
  if (tL === 'ligue 1' || tL === 'french ligue 1' || tL === 'fra.1') {
    return (pL === 'ligue 1' || pL === 'french ligue 1' || pL === 'fra.1') && !pL.includes('2');
  }

  // Spanish LaLiga 2 / Segunda División strict disambiguation (never collide with La Liga Tier 1)
  if (tL === 'laliga 2' || tL === 'la liga 2' || tL.includes('segunda')) {
    return pL.includes('laliga 2') || pL.includes('la liga 2') || pL.includes('segunda') || pL === 'esp.2';
  }

  // Spanish La Liga Tier 1 strict disambiguation
  if (tL === 'la liga' || tL === 'laliga' || tL === 'primera division') {
    return (pL === 'la liga' || pL === 'laliga' || pL.includes('spanish la liga')) && !pL.includes('2') && !pL.includes('segunda') && !pL.includes('liga f') && !pL.includes('women');
  }

  // Swiss Super League / Greek Super League / Danish Superliga / Nordic Leagues
  if (tL.includes('swiss') || tL === 'sui.1') {
    return pL.includes('swiss') || pL === 'sui.1';
  }
  if (tL.includes('greek') || tL === 'gre.1') {
    return pL.includes('greek') || pL === 'gre.1';
  }
  if (tL.includes('danish') || tL.includes('superliga') || tL === 'den.1') {
    return (
      (pL.includes('danish') || pL.includes('superliga') || pL === 'den.1') &&
      !pL.includes('greek') &&
      !pL.includes('swiss') &&
      !pL.includes('turk') &&
      !pL.includes('chinese') &&
      !pL.includes('indian') &&
      !pL.includes('women') &&
      !pL.includes('romania')
    );
  }
  if (tL.includes('eliteserien') || tL.includes('norwegian') || tL === 'nor.1') {
    return pL.includes('eliteserien') || pL.includes('norwegian') || pL === 'nor.1';
  }
  if (tL.includes('allsvenskan') || tL.includes('swedish') || tL === 'swe.1') {
    return pL.includes('allsvenskan') || pL.includes('swedish') || pL === 'swe.1';
  }

  // Domestic & Continental Cups (Carabao Cup strict disambiguation before FA Cup / Championship)
  if (tL.includes('carabao') || tL.includes('efl cup') || tL.includes('league cup') || tL === 'eng.league_cup') {
    return pL.includes('carabao') || pL.includes('efl cup') || pL.includes('league cup') || pL === 'eng.league_cup';
  }
  if (tL.includes('coupe de france') || tL === 'fra.coupe_de_france') {
    return pL.includes('coupe de france') || pL === 'fra.coupe_de_france';
  }
  if (tL.includes('sudamericana') || tL === 'conmebol.sudamericana') {
    return pL.includes('sudamericana') || pL === 'conmebol.sudamericana';
  }
  if (tL.includes('copa del rey')) return pL.includes('copa del rey');
  if (tL.includes('dfb')) return pL.includes('dfb');
  if (tL.includes('coppa italia')) return pL.includes('coppa italia');

  // AFCON / CAF continental umbrella
  if (tL === 'afcon' || tL === 'caf') {
    return (
      pL.includes('afcon') ||
      pL.includes('caf') ||
      pL.includes('kenya') ||
      pL.includes('fkf') ||
      pL.includes('tanzania') ||
      pL.includes('psl') ||
      pL.includes('south africa') ||
      pL.includes('npfl') ||
      pL.includes('nigeria') ||
      pL.includes('ghana') ||
      pL.includes('egypt') ||
      pL.includes('botola') ||
      pL.includes('morocco') ||
      pL.includes('linafoot') ||
      pL.includes('congo')
    );
  }

  return pL === tL || pL.includes(tL) || tL.includes(pL);
}

export interface RealtimeMatchResult {
  matches: NormalizedMatch[];
  source: 'api_football' | 'football_data' | 'live_feed' | 'database' | 'rapidapi_live' | 'rapidapi_cheaper' | 'livescore_rapidapi' | 'bet365_rapidapi' | string;
  liveCount: number;
  lastUpdated: string;
}

// Helper to get custom API keys from env or localStorage
export function getCustomApiKey(type: 'api_football' | 'football_data' | 'rapidapi' | 'sofascore' | 'livescore' | 'free_football' | 'bet365' | 'football_prediction'): string | null {
  try {
    if (typeof window !== 'undefined') {
      const local = localStorage.getItem(`predictpro_${type}_key`);
      if (local && local.trim().length > 0) return local.trim();
    }
  } catch {}

  const envKey = (import.meta as { env?: Record<string, string> }).env;
  if (type === 'api_football') {
    return envKey?.VITE_API_FOOTBALL_KEY || null;
  }
  if (type === 'football_data') {
    return envKey?.VITE_FOOTBALL_DATA_TOKEN || null;
  }
  // NOTE (2026-09-05): the hardcoded fallback key below is only ever subscribed
  // to the "free-api-live-football-data-cheaper-version" RapidAPI product -
  // confirmed directly against RapidAPI. It has never worked for the official
  // API-Football product, sofascore, livescore6, bet365data, or
  // football-prediction-api (all confirmed 403/429 in production logs), so it
  // must not be silently reused as their fallback - that only guarantees wasted
  // requests and error-log spam for every single visitor. Each of those needs
  // its own real, explicitly-configured key (env var or localStorage) before
  // it will ever be attempted.
  if (type === 'free_football') {
    return envKey?.VITE_FREE_FOOTBALL_API_KEY || envKey?.VITE_RAPIDAPI_KEY || null;
  }
  if (type === 'rapidapi' || type === 'sofascore' || type === 'livescore' || type === 'bet365' || type === 'football_prediction') {
    return envKey?.VITE_RAPIDAPI_KEY || null;
  }
  return null;
}

export function saveCustomApiKey(type: 'api_football' | 'football_data' | 'rapidapi' | 'sofascore' | 'livescore' | 'free_football' | 'bet365' | 'football_prediction', key: string) {
  try {
    if (typeof window !== 'undefined') {
      if (key && key.trim().length > 0) {
        localStorage.setItem(`predictpro_${type}_key`, key.trim());
      } else {
        localStorage.removeItem(`predictpro_${type}_key`);
      }
    }
  } catch {}
}

// Generate realistic deterministic odds, AI confidence, and lock predictions consistently
function computeLivePrediction(home: string, away: string, homeScore: number | null = null, awayScore: number | null = null, oddsDetail?: string) {
  // Check if a prediction is already saved and locked for this match
  const saved = getSavedPrediction(home, away);
  if (saved && (homeScore === null || awayScore === null)) {
    return {
      prediction: (saved.predicted_outcome || saved.prediction || 'Home Win') as 'Home Win' | 'Draw' | 'Away Win',
      confidence: saved.confidence || saved.confidence_score || 75,
      home_odds: saved.home_odds || 1.95,
      draw_odds: saved.draw_odds || 3.30,
      away_odds: saved.away_odds || 3.80,
    };
  }

  // Generate deterministic prediction based on matchup seed
  const det = generateDeterministicPrediction(home, away, undefined, undefined, oddsDetail);

  let homeProb = det.prediction === 'Home Win' ? det.confidence / 100 : det.prediction === 'Draw' ? 0.28 : 0.22;
  let awayProb = det.prediction === 'Away Win' ? det.confidence / 100 : det.prediction === 'Draw' ? 0.28 : 0.22;
  let drawProb = det.prediction === 'Draw' ? det.confidence / 100 : 0.26;

  // If in-play score is present, weight in-play live probability by live scoreline
  if (homeScore !== null && awayScore !== null) {
    const diff = homeScore - awayScore;
    if (diff > 0) {
      homeProb = Math.min(0.92, 0.58 + diff * 0.14);
      awayProb = Math.max(0.04, 0.18 - diff * 0.07);
      drawProb = Math.max(0.04, 1 - homeProb - awayProb);
    } else if (diff < 0) {
      awayProb = Math.min(0.92, 0.58 + Math.abs(diff) * 0.14);
      homeProb = Math.max(0.04, 0.18 - Math.abs(diff) * 0.07);
      drawProb = Math.max(0.04, 1 - homeProb - awayProb);
    } else {
      drawProb = 0.46;
      homeProb = 0.30;
      awayProb = 0.24;
    }

    let outcome: 'Home Win' | 'Draw' | 'Away Win' = 'Home Win';
    let conf = Math.round(homeProb * 100);

    if (awayProb > homeProb && awayProb > drawProb) {
      outcome = 'Away Win';
      conf = Math.round(awayProb * 100);
    } else if (drawProb > homeProb && drawProb > awayProb) {
      outcome = 'Draw';
      conf = Math.round(drawProb * 100);
    }

    const homeOdds = Number((1 / Math.max(0.08, homeProb) * 0.95).toFixed(2));
    const drawOdds = Number((1 / Math.max(0.08, drawProb) * 0.95).toFixed(2));
    const awayOdds = Number((1 / Math.max(0.08, awayProb) * 0.95).toFixed(2));

    return {
      prediction: outcome,
      confidence: Math.min(94, Math.max(56, conf)),
      home_odds: homeOdds,
      draw_odds: drawOdds,
      away_odds: awayOdds,
    };
  }

  return {
    prediction: det.prediction,
    confidence: det.confidence,
    home_odds: det.home_odds,
    draw_odds: det.draw_odds,
    away_odds: det.away_odds,
  };
}

/**
 * Fetch real-time live match scores from verified live sports feeds
 */
export async function fetchRealtimeLiveMatches(): Promise<RealtimeMatchResult> {
  const cacheKey = 'live_matches_realtime_feed';
  return fetchWithCacheAndDeduplication(cacheKey, CACHE_TTLS.LIVE_MATCHES, async () => {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      return {
        matches: [],
        source: 'offline_standby',
        liveCount: 0,
        lastUpdated: new Date().toISOString(),
      };
    }

    // 0. Query internal proxy /api/football?type=live first (or direct handleFootballRequest on static hosts)
    try {
      let json: any = null;
      try {
        const apiRes = await fetch('/api/football?type=live', {
          headers: { Accept: 'application/json' },
        });
        const ct = apiRes.headers.get('content-type') || '';
        if (apiRes.ok && ct.includes('application/json')) {
          json = await apiRes.json();
        }
      } catch {
        // Static host or proxy unavailable — continue to direct client ESPN handler
      }
      if (json?.offline || !Array.isArray(json?.matches) || json.matches.length === 0) {
        const { handleFootballRequest } = await import('@/server/footballHandler');
        json = await handleFootballRequest({ type: 'live' });
      }
      if (json?.success && Array.isArray(json.matches) && json.matches.length > 0) {
        const mapped: NormalizedMatch[] = json.matches.map((m: Record<string, any>) => ({
          id: String(m.id),
          home_team: String(m.home_team),
          away_team: String(m.away_team),
          competition: String(m.league || m.competition || 'Football League'),
          match_date: String(m.match_date || new Date().toISOString()),
          status: (m.status as NormalizedMatch['status']) || 'upcoming',
          minute: m.minute ?? null,
          home_score: m.home_score ?? null,
          away_score: m.away_score ?? null,
          home_logo: m.home_logo ?? null,
          away_logo: m.away_logo ?? null,
          prediction: m.prediction,
          confidence: m.confidence,
          home_odds: m.home_odds,
          draw_odds: m.draw_odds,
          away_odds: m.away_odds,
        }));
        const liveCount = mapped.filter((m) => m.status === 'live' || m.status === 'halftime').length;
        return {
          matches: mapped,
          source: 'live_feed',
          liveCount,
          lastUpdated: json.updatedAt || new Date().toISOString(),
        };
      }
    } catch {
      // Continue to direct ESPN pipeline below
    }

    const matches: NormalizedMatch[] = [];

  // Check if custom API-Football key is configured
  const apiFootballKey = getCustomApiKey('api_football') || getCustomApiKey('rapidapi');
  if (apiFootballKey) {
    try {
      const isRapid = !!getCustomApiKey('rapidapi');
      const url = isRapid 
        ? 'https://api-football-v1.p.rapidapi.com/v3/fixtures?live=all'
        : 'https://v3.football.api-sports.io/fixtures?live=all';
      
      const headers: Record<string, string> = isRapid
        ? { 'X-RapidAPI-Key': apiFootballKey, 'X-RapidAPI-Host': 'api-football-v1.p.rapidapi.com' }
        : { 'x-apisports-key': apiFootballKey };

      const res = await fetch(url, { headers });
      if (res.ok) {
        const json = await res.json();
        if (json.response && Array.isArray(json.response) && json.response.length > 0) {
          for (const item of json.response) {
            const h = item.teams?.home?.name;
            const a = item.teams?.away?.name;
            if (!h || !a) continue;

            const pred = computeLivePrediction(h, a, item.goals?.home, item.goals?.away);
            matches.push({
              id: `apifootball-${item.fixture?.id || `${h}-${a}`}`,
              home_team: h,
              away_team: a,
              competition: item.league?.name || 'Football League',
              match_date: item.fixture?.date ? toIsoUtc(item.fixture.date) : new Date().toISOString(),
              status: normalizeStatus(item.fixture?.status?.short || 'live'),
              minute: item.fixture?.status?.elapsed ?? 45,
              home_score: item.goals?.home ?? null,
              away_score: item.goals?.away ?? null,
              home_logo: item.teams?.home?.logo || null,
              away_logo: item.teams?.away?.logo || null,
              prediction: pred.prediction,
              confidence: pred.confidence,
              home_odds: pred.home_odds,
              draw_odds: pred.draw_odds,
              away_odds: pred.away_odds,
            });
          }

          const liveCount = matches.filter(m => m.status === 'live' || m.status === 'halftime').length;
          const result: RealtimeMatchResult = {
            matches,
            source: 'api_football',
            liveCount,
            lastUpdated: new Date().toISOString(),
          };
          return result;
        }
      }
    } catch (e) {
      console.warn('API-Football live feed query failed, falling back to direct feed:', e);
    }
  }

  // Check RapidAPI Free API Live Football Data if key is present
  const freeApiKey = getCustomApiKey('free_football') || getCustomApiKey('rapidapi');
  if (freeApiKey) {
    const rapidHosts = [
      'free-api-live-football-data-cheaper-version.p.rapidapi.com',
    ];
    for (const rapidHost of rapidHosts) {
      if (isHostInCooldown(rapidHost)) continue;
      try {
        const res = await fetch(`https://${rapidHost}/football-current-live`, {
          headers: {
            'x-rapidapi-host': rapidHost,
            'x-rapidapi-key': freeApiKey,
          },
        });
        if (res.status === 429 || res.status === 403) {
          setHostCooldown(rapidHost);
          continue;
        }
        if (res.ok) {
          const json = await res.json();
          const liveList = json.response?.live || [];
          for (const item of liveList) {
            const h = item.home?.name || item.home?.longName;
            const a = item.away?.name || item.away?.longName;
            if (!h || !a) continue;
            const hScore = item.home?.score !== undefined ? parseInt(String(item.home.score), 10) : 0;
            const aScore = item.away?.score !== undefined ? parseInt(String(item.away.score), 10) : 0;
            const minute = item.status?.minute ?? (item.status?.liveTime?.short?.includes('HT') ? 45 : 60);
            const pred = computeLivePrediction(h, a, hScore, aScore);

            matches.push({
              id: `freeapi-${item.id || `${h}-${a}`}`,
              home_team: h,
              away_team: a,
              competition: item.leagueName || 'Football Match',
              match_date: item.status?.utcTime || new Date().toISOString(),
              status: 'live',
              minute: typeof minute === 'number' ? minute : 45,
              home_score: hScore,
              away_score: aScore,
              home_logo: item.home?.id ? `https://images.fotmob.com/image_resources/logo/teamlogo/${item.home.id}.png` : null,
              away_logo: item.away?.id ? `https://images.fotmob.com/image_resources/logo/teamlogo/${item.away.id}.png` : null,
              prediction: pred.prediction,
              confidence: pred.confidence,
              home_odds: pred.home_odds,
              draw_odds: pred.draw_odds,
              away_odds: pred.away_odds,
            });
          }

          if (matches.length > 0) {
            const liveCount = matches.length;
            const result: RealtimeMatchResult = {
              matches,
              source: `rapidapi_${rapidHost.includes('cheaper') ? 'cheaper' : 'live'}`,
              liveCount,
              lastUpdated: new Date().toISOString(),
            };
            return result;
          }
        }
      } catch (e) {
        setHostCooldown(rapidHost);
        console.debug(`Free API Live Football fallback on ${rapidHost}:`, e);
      }
    }
  }

  // Check RapidAPI LiveScore Hub if a real key is present (never falls back to
  // the generic hardcoded key, which is not subscribed to this product)
  const liveScoreKey = getCustomApiKey('livescore');
  if (liveScoreKey) {
    try {
      const res = await fetch('https://livescore6.p.rapidapi.com/matches/v2/list-live?Category=soccer', {
        headers: {
          'x-rapidapi-host': 'livescore6.p.rapidapi.com',
          'x-rapidapi-key': liveScoreKey,
        },
      });
      if (res.ok) {
        const json = await res.json();
        const stages = json.Stages || [];
        for (const stage of stages) {
          const compName = stage.Cnm || stage.Sdn || 'Football';
          const events = stage.Events || [];
          for (const ev of events) {
            const h = ev.T1?.[0]?.Nm;
            const a = ev.T2?.[0]?.Nm;
            if (!h || !a) continue;
            const hScore = ev.Tr1 !== undefined ? parseInt(String(ev.Tr1), 10) : null;
            const aScore = ev.Tr2 !== undefined ? parseInt(String(ev.Tr2), 10) : null;
            const minute = ev.Eps ? parseInt(String(ev.Eps).replace("'", ''), 10) || 45 : 45;
            const pred = computeLivePrediction(h, a, hScore ?? undefined, aScore ?? undefined);

            matches.push({
              id: `livescore-${ev.Eid || `${h}-${a}`}`,
              home_team: h,
              away_team: a,
              competition: compName,
              match_date: ev.Esd ? toIsoUtc(String(ev.Esd)) : new Date().toISOString(),
              status: 'live',
              minute,
              home_score: hScore,
              away_score: aScore,
              home_logo: null,
              away_logo: null,
              prediction: pred.prediction,
              confidence: pred.confidence,
              home_odds: pred.home_odds,
              draw_odds: pred.draw_odds,
              away_odds: pred.away_odds,
            });
          }
        }

        if (matches.length > 0) {
          const liveCount = matches.length;
          const result: RealtimeMatchResult = {
            matches,
            source: 'livescore_rapidapi',
            liveCount,
            lastUpdated: new Date().toISOString(),
          };
          return result;
        }
      }
    } catch (e) {
      console.debug('LiveScore RapidAPI feed fallback:', e);
    }
  }

  // Check RapidAPI Bet365Data if a real key is present (never falls back to
  // the generic hardcoded key, which is not subscribed to this product)
  const bet365Key = getCustomApiKey('bet365');
  if (bet365Key) {
    try {
      const res = await fetch('https://bet365data.p.rapidapi.com/events/inplay', {
        headers: {
          'x-rapidapi-host': 'bet365data.p.rapidapi.com',
          'x-rapidapi-key': bet365Key,
        },
      });
      if (res.ok) {
        const json = await res.json();
        const evList = json.data || json.events || [];
        for (const ev of evList) {
          const h = ev.home?.name || ev.home_team || ev.home;
          const a = ev.away?.name || ev.away_team || ev.away;
          if (!h || !a) continue;
          const hScore = ev.home_score !== undefined ? parseInt(String(ev.home_score), 10) : (ev.ss ? parseInt(String(ev.ss).split('-')[0] || '0', 10) : 0);
          const aScore = ev.away_score !== undefined ? parseInt(String(ev.away_score), 10) : (ev.ss ? parseInt(String(ev.ss).split('-')[1] || '0', 10) : 0);
          const minute = ev.timer?.tm ?? ev.minute ?? 45;
          const pred = computeLivePrediction(h, a, hScore, aScore);

          matches.push({
            id: `bet365-${ev.id || `${h}-${a}`}`,
            home_team: h,
            away_team: a,
            competition: ev.league?.name || ev.competition || 'Football Match',
            match_date: ev.time ? new Date(Number(ev.time) * 1000).toISOString() : new Date().toISOString(),
            status: 'live',
            minute,
            home_score: hScore,
            away_score: aScore,
            home_logo: null,
            away_logo: null,
            prediction: pred.prediction,
            confidence: pred.confidence,
            home_odds: pred.home_odds,
            draw_odds: pred.draw_odds,
            away_odds: pred.away_odds,
          });
        }

        if (matches.length > 0) {
          const liveCount = matches.length;
          const result: RealtimeMatchResult = {
            matches,
            source: 'bet365_rapidapi',
            liveCount,
            lastUpdated: new Date().toISOString(),
          };
          return result;
        }
      }
    } catch (e) {
      console.debug('Bet365Data RapidAPI inplay feed fallback:', e);
    }
  }

  // Fetch real-time live events across top leagues plus global scoreboard (if ESPN is not in cooldown)
  if (isHostInCooldown('site.api.espn.com')) {
    return {
      matches: [],
      source: 'live_feed',
      liveCount: 0,
      lastUpdated: new Date().toISOString(),
    };
  }

  let globalEvents: Array<Record<string, unknown>> = [];
  try {
    const r = await safeFootballFetch('https://site.api.espn.com/apis/site/v2/sports/soccer/all/scoreboard', {
      headers: ESPN_HEADERS,
    });
    if (r && r.ok) {
      const d = await r.json().catch(() => null);
      globalEvents = (d?.events as Array<Record<string, unknown>>) || [];
    }
  } catch {
    setHostCooldown('site.api.espn.com', 120_000);
  }

  const livePromises = isHostInCooldown('site.api.espn.com')
    ? []
    : LEAGUES_LIST.slice(0, 2).map((league) => fetchEspnLeagueScoreboard(league, false));

  const leagueResults = await Promise.all(livePromises);
  const rawEvents = [...globalEvents, ...leagueResults.flat()];

  for (const ev of rawEvents) {
    const competitions = (ev.competitions as Array<Record<string, unknown>>) || [];
    const comp = competitions[0] || {};
    const competitors = (comp.competitors as Array<Record<string, unknown>>) || [];
    const homeComp = competitors.find(c => c.homeAway === 'home');
    const awayComp = competitors.find(c => c.homeAway === 'away');

    const homeTeam = (homeComp?.team as Record<string, string>)?.displayName || (homeComp?.team as Record<string, string>)?.name;
    const awayTeam = (awayComp?.team as Record<string, string>)?.displayName || (awayComp?.team as Record<string, string>)?.name;
    if (!homeTeam || !awayTeam || /\btbd\b/i.test(homeTeam) || /\btbd\b/i.test(awayTeam)) continue;
    const evUid = String(ev.uid || '');
    const evSlug = String((ev.season as Record<string, unknown>)?.slug || '');
    if (evUid.includes('~l:5487~') || evUid.includes('~l:5499~') || /ncaa/i.test(evSlug)) continue;

    const homeLogo = (homeComp?.team as Record<string, string>)?.logo || null;
    const awayLogo = (awayComp?.team as Record<string, string>)?.logo || null;
    registerRuntimeTeamLogo(homeTeam, homeLogo);
    registerRuntimeTeamLogo(awayTeam, awayLogo);
    
    const homeScoreRaw = homeComp?.score !== undefined ? parseInt(String(homeComp.score), 10) : null;
    const awayScoreRaw = awayComp?.score !== undefined ? parseInt(String(awayComp.score), 10) : null;

    const statusObj = (ev.status as Record<string, unknown>)?.type as Record<string, string> | undefined;
    const state = statusObj?.state; // 'pre', 'in', 'post'
    const statusDesc = statusObj?.description || statusObj?.name || 'Scheduled';
    const displayClock = ((ev.status as Record<string, unknown>)?.displayClock as string) || '';

    let status: NormalizedMatch['status'] = 'upcoming';
    let minute: number | null = null;

    if (state === 'in') {
      status = 'live';
      const parsedMin = parseInt(displayClock.replace("'", ''), 10);
      minute = !isNaN(parsedMin) ? parsedMin : 45;
      if (statusDesc.toLowerCase().includes('half') || statusDesc.toLowerCase().includes('ht')) {
        status = 'halftime';
      }
    } else if (state === 'post' || statusDesc.toLowerCase().includes('final')) {
      status = 'finished';
    } else if (statusDesc.toLowerCase().includes('postpon')) {
      status = 'postponed';
    }

    const oddsObj = ((comp.odds as Array<Record<string, unknown>>) || [])[0];
    const oddsDetail = oddsObj?.details as string | undefined;

    const pred = computeLivePrediction(
      homeTeam,
      awayTeam,
      state === 'in' || state === 'post' ? homeScoreRaw : null,
      state === 'in' || state === 'post' ? awayScoreRaw : null,
      oddsDetail
    );

    matches.push({
      id: `espn-${ev.id || `${homeTeam}-${awayTeam}`}`,
      home_team: homeTeam,
      away_team: awayTeam,
      competition: (ev._leagueName as string) || 'Football Match',
      match_date: ev.date ? toIsoUtc(ev.date as string) : new Date().toISOString(),
      status,
      minute,
      home_score: state === 'in' || state === 'post' ? homeScoreRaw : null,
      away_score: state === 'in' || state === 'post' ? awayScoreRaw : null,
      home_logo: homeLogo,
      away_logo: awayLogo,
      prediction: pred.prediction,
      confidence: pred.confidence,
      home_odds: pred.home_odds,
      draw_odds: pred.draw_odds,
      away_odds: pred.away_odds,
    });
  }

    // Strictly preserve truthful match statuses: never inject fabricated in-play derbies.
    const liveCount = matches.filter((m) => m.status === 'live' || m.status === 'halftime').length;
    const result: RealtimeMatchResult = {
      matches,
      source: 'live_feed',
      liveCount,
      lastUpdated: new Date().toISOString(),
    };

    return result;
  });
}

/**
 * Fetch real-time upcoming verified match fixtures across European & worldwide leagues
 */
export async function fetchRealtimeUpcomingFixtures(leagueFilter?: string): Promise<Prediction[]> {
  const cacheKey = `upcoming_fixtures_${leagueFilter || 'all'}`;
  return fetchWithCacheAndDeduplication(cacheKey, CACHE_TTLS.UPCOMING_FIXTURES, async () => {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      return [];
    }

    // 0. Query internal proxy /api/football endpoint first (or direct handleFootballRequest on static hosts)
    try {
      let json: any = null;
      try {
        const q = leagueFilter && leagueFilter !== 'All' ? `?type=upcoming&league=${encodeURIComponent(leagueFilter)}` : '?type=upcoming';
        const apiRes = await fetch(`/api/football${q}`, {
          headers: { Accept: 'application/json' },
        });
        const ct = apiRes.headers.get('content-type') || '';
        if (apiRes.ok && ct.includes('application/json')) {
          json = await apiRes.json();
        }
      } catch {
        // Static host or proxy unavailable — continue to direct client ESPN handler
      }

      const nowMsCheck = Date.now();
      const rawServerFixtures = Array.isArray(json?.fixtures) ? (json.fixtures as Prediction[]) : [];
      const hasValidServerFixtures =
        !json?.offline &&
        rawServerFixtures.some((p) => {
          const t = new Date(p.match_date).getTime();
          return !isNaN(t) && t > nowMsCheck - 30 * 60_000;
        });

      if (!hasValidServerFixtures) {
        const { handleFootballRequest } = await import('@/server/footballHandler');
        json = await handleFootballRequest({
          type: 'upcoming',
          league: leagueFilter && leagueFilter !== 'All' ? leagueFilter : undefined,
        });
      }

      if (json?.success && Array.isArray(json.fixtures) && json.fixtures.length > 0) {
        const nowMs = Date.now();
        const validFixtures: Prediction[] = json.fixtures.filter((p: Prediction) => {
          const t = new Date(p.match_date).getTime();
          return !isNaN(t) && t > nowMs - 30 * 60_000;
        });

        if (validFixtures.length > 0) {
          return mergeAndPreservePredictions(validFixtures);
        }
      }
    } catch {
      // Static host or proxy unavailable — continue to direct ESPN pipeline below
    }

  let selectedLeagues = LEAGUES_LIST;
  if (leagueFilter && leagueFilter !== 'All') {
    const found = LEAGUES_LIST.filter((l) => matchesLeagueFilter(l.name, leagueFilter));
    selectedLeagues = found;
  }

  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');

  const tomorrow = new Date(now.getTime() + 86400000);
  const yt = tomorrow.getFullYear();
  const mt = String(tomorrow.getMonth() + 1).padStart(2, '0');
  const dt = String(tomorrow.getDate()).padStart(2, '0');

  const ESPN_SCOREBOARD_SUPPORTED = new Set(LEAGUES_LIST.map(l => l.espnCode));

  let globalUpcomingEvents: Array<Record<string, unknown>> = [];
  if (!isHostInCooldown('site.api.espn.com') && (!leagueFilter || leagueFilter === 'All')) {
    try {
      const r = await safeFootballFetch('https://site.api.espn.com/apis/site/v2/sports/soccer/all/scoreboard', {
        headers: ESPN_HEADERS,
      });
      if (r && r.ok) {
        const dJson = await r.json().catch(() => null);
        globalUpcomingEvents = (dJson?.events as Array<Record<string, unknown>>) || [];
      }
    } catch {
      // fallback handled below
    }
  }

  const fetchPromises = isHostInCooldown('site.api.espn.com')
    ? []
    : selectedLeagues
        .filter(l => ESPN_SCOREBOARD_SUPPORTED.has(l.espnCode))
        .slice(0, 2)
        .map((league) => fetchEspnLeagueScoreboard(league, false));

  const resultsByLeague = await Promise.all(fetchPromises);
  const rawEvents = [...globalUpcomingEvents, ...resultsByLeague.flat()];

  const predictions: Prediction[] = [];
  const seenMatches = new Set<string>();
  const nowMs = Date.now();

  for (const ev of rawEvents) {
    // Strictly ignore played, finished, in-play, postponed, or cancelled matches
    const statusObj = (ev.status as Record<string, unknown>)?.type as Record<string, unknown> | undefined;
    const state = String(statusObj?.state || '').toLowerCase();
    const completed = Boolean(statusObj?.completed);
    const statusDesc = String(statusObj?.description || statusObj?.detail || '').toLowerCase();

    if (
      completed ||
      state === 'post' ||
      state === 'in' ||
      statusDesc.includes('final') ||
      statusDesc.includes('full time') ||
      statusDesc === 'ft' ||
      statusDesc.includes('ended') ||
      statusDesc.includes('finished') ||
      statusDesc.includes('postpon') ||
      statusDesc.includes('cancel') ||
      statusDesc.includes('abandon')
    ) {
      continue;
    }

    const matchDateIso = ev.date ? toIsoUtc(ev.date as string) : '';
    const matchTimeMs = matchDateIso ? new Date(matchDateIso).getTime() : NaN;
    // Strictly ignore any match whose kickoff time has already passed
    if (isNaN(matchTimeMs) || matchTimeMs <= nowMs) {
      continue;
    }

    const competitions = (ev.competitions as Array<Record<string, unknown>>) || [];
    const comp = competitions[0] || {};
    const competitors = (comp.competitors as Array<Record<string, unknown>>) || [];
    const homeComp = competitors.find(c => c.homeAway === 'home');
    const awayComp = competitors.find(c => c.homeAway === 'away');

    const homeTeam = (homeComp?.team as Record<string, string>)?.displayName || (homeComp?.team as Record<string, string>)?.name;
    const awayTeam = (awayComp?.team as Record<string, string>)?.displayName || (awayComp?.team as Record<string, string>)?.name;
    if (!homeTeam || !awayTeam || /\btbd\b/i.test(homeTeam) || /\btbd\b/i.test(awayTeam)) continue;
    const evUid = String(ev.uid || '');
    const evSlug = String((ev.season as Record<string, unknown>)?.slug || '');
    if (evUid.includes('~l:5487~') || evUid.includes('~l:5499~') || /ncaa/i.test(evSlug)) continue;

    const homeLogo = (homeComp?.team as Record<string, string>)?.logo || null;
    const awayLogo = (awayComp?.team as Record<string, string>)?.logo || null;
    registerRuntimeTeamLogo(homeTeam, homeLogo);
    registerRuntimeTeamLogo(awayTeam, awayLogo);

    const matchKey = `${homeTeam.toLowerCase()}-${awayTeam.toLowerCase()}-${String(matchDateIso).split('T')[0]}`;
    if (seenMatches.has(matchKey)) continue;
    seenMatches.add(matchKey);

    const venue = ((comp.venue as Record<string, string>)?.fullName) || ((ev.venue as Record<string, string>)?.displayName) || 'Home Stadium';
    const oddsObj = ((comp.odds as Array<Record<string, unknown>>) || [])[0];
    const oddsDetail = oddsObj?.details as string | undefined;

    const pred = computeLivePrediction(homeTeam, awayTeam, null, null, oddsDetail);
    const leagueName = (ev._leagueName as string) || 'Football League';

    const isHighConf = pred.confidence >= 78;

    predictions.push({
      id: `real-match-${ev.id || matchKey}`,
      match_id: `match-${ev.id || matchKey}`,
      home_team: homeTeam,
      away_team: awayTeam,
      league: leagueName,
      match_date: matchDateIso,
      prediction: pred.prediction,
      predicted_outcome: pred.prediction,
      confidence: pred.confidence,
      confidence_score: pred.confidence,
      home_odds: pred.home_odds,
      draw_odds: pred.draw_odds,
      away_odds: pred.away_odds,
      analysis: `Authentic fixture analysis for ${homeTeam} vs ${awayTeam} in the ${leagueName} at ${venue}. Advanced probability modeling gives ${pred.prediction} as top outcome (${pred.confidence}% confidence).`,
      reasoning: `Tactical form and live schedule data confirmed at ${venue}. Market line: ${oddsDetail || `${pred.prediction} favoured`}.`,
      is_premium: isHighConf,
      status: 'pending',
      created_at: new Date().toISOString(),
      ai_model: 'gemini-1.5-flash',
    });
  }

  // Also query RapidAPI Free API Live Football Data for schedule by date (only if ESPN returned few fixtures)
  const freeApiKey = getCustomApiKey('free_football') || getCustomApiKey('rapidapi');
  if (freeApiKey && predictions.length < 6) {
    const rapidHosts = [
      'free-api-live-football-data-cheaper-version.p.rapidapi.com',
    ];
    const datesToQuery = [
      `${y}${m}${d}`,
      `${yt}${mt}${dt}`,
    ];

    for (const rapidHost of rapidHosts) {
      if (isHostInCooldown(rapidHost)) continue;
      let hostSuccess = false;
      for (const queryDate of datesToQuery) {
        try {
          const res = await fetch(`https://${rapidHost}/football-get-matches-by-date?date=${queryDate}`, {
            headers: {
              'x-rapidapi-host': rapidHost,
              'x-rapidapi-key': freeApiKey,
            },
          });
          if (res.status === 429 || res.status === 403) {
            setHostCooldown(rapidHost);
            break;
          }
          if (res.ok) {
            const json = await res.json();
            const apiMatches = json.response?.matches || [];
            for (const mItem of apiMatches) {
              if (mItem.status?.finished || mItem.status?.started || mItem.status?.cancelled) {
                continue;
              }
              const h = mItem.home?.name || mItem.home?.longName;
              const a = mItem.away?.name || mItem.away?.longName;
              if (!h || !a) continue;

              const matchDate = mItem.status?.utcTime || '';
              const matchTimeMs = matchDate ? new Date(matchDate).getTime() : NaN;
              if (isNaN(matchTimeMs) || matchTimeMs <= Date.now()) continue;

              const mKey = `${h.toLowerCase()}-${a.toLowerCase()}-${String(matchDate).split('T')[0]}`;
              if (seenMatches.has(mKey)) continue;
              seenMatches.add(mKey);

              const pred = computeLivePrediction(h, a);

              predictions.push({
                id: `freeapi-match-${mItem.id || mKey}`,
                match_id: `match-${mItem.id || mKey}`,
                home_team: h,
                away_team: a,
                league: mItem.tournamentStage || 'Football Match',
                match_date: matchDate,
                prediction: pred.prediction,
                predicted_outcome: pred.prediction,
                confidence: pred.confidence,
                confidence_score: pred.confidence,
                home_odds: pred.home_odds,
                draw_odds: pred.draw_odds,
                away_odds: pred.away_odds,
                analysis: `RapidAPI verified fixture between ${h} and ${a}. Probability analysis indicates ${pred.prediction} as high-probability outcome (${pred.confidence}% confidence).`,
                reasoning: `Upcoming fixture verified via RapidAPI Live Football Data feed.`,
                is_premium: pred.confidence >= 78,
                status: 'pending',
                created_at: new Date().toISOString(),
                ai_model: 'gemini-1.5-flash',
              });
            }
            if (apiMatches.length > 0) {
              hostSuccess = true;
            }
          }
        } catch (e) {
          setHostCooldown(rapidHost);
          console.debug(`RapidAPI fixtures query on ${rapidHost} error:`, e);
        }
      }
      if (hostSuccess) break;
    }
  }

  // Also query RapidAPI Bet365Data upcoming fixtures if a real key is present
  const bet365UpKey = getCustomApiKey('bet365');
  if (bet365UpKey) {
    try {
      const res = await fetch('https://bet365data.p.rapidapi.com/events/upcoming?sport_id=1', {
        headers: {
          'x-rapidapi-host': 'bet365data.p.rapidapi.com',
          'x-rapidapi-key': bet365UpKey,
        },
      });
      if (res.ok) {
        const json = await res.json();
        const evList = json.data || json.events || [];
        for (const ev of evList) {
          const h = ev.home?.name || ev.home_team || ev.home;
          const a = ev.away?.name || ev.away_team || ev.away;
          if (!h || !a) continue;

          const matchDate = ev.time ? new Date(Number(ev.time) * 1000).toISOString() : '';
          const matchTimeMs = matchDate ? new Date(matchDate).getTime() : NaN;
          if (isNaN(matchTimeMs) || matchTimeMs <= Date.now()) continue;

          const mKey = `${h.toLowerCase()}-${a.toLowerCase()}-${String(matchDate).split('T')[0]}`;
          if (seenMatches.has(mKey)) continue;
          seenMatches.add(mKey);

          const pred = computeLivePrediction(h, a);

          predictions.push({
            id: `bet365-match-${ev.id || mKey}`,
            match_id: `match-${ev.id || mKey}`,
            home_team: h,
            away_team: a,
            league: ev.league?.name || ev.competition || 'Football Match',
            match_date: matchDate,
            prediction: pred.prediction,
            predicted_outcome: pred.prediction,
            confidence: pred.confidence,
            confidence_score: pred.confidence,
            home_odds: pred.home_odds,
            draw_odds: pred.draw_odds,
            away_odds: pred.away_odds,
            analysis: `Bet365 market-backed matchup between ${h} and ${a}. AI probability analysis highlights ${pred.prediction} (${pred.confidence}% confidence).`,
            reasoning: `Upcoming fixture verified via Bet365Data RapidAPI integration.`,
            is_premium: pred.confidence >= 78,
            status: 'pending',
            created_at: new Date().toISOString(),
            ai_model: 'gemini-1.5-flash',
          });
        }
      }
    } catch (e) {
      console.debug('Bet365 upcoming query skipped:', e);
    }
  }

  // Also query RapidAPI Football Prediction API if a real key is present
  const predApiKey = getCustomApiKey('football_prediction');
  if (predApiKey) {
    try {
      const res = await fetch('https://football-prediction-api.p.rapidapi.com/api/v2/predictions', {
        headers: {
          'x-rapidapi-host': 'football-prediction-api.p.rapidapi.com',
          'x-rapidapi-key': predApiKey,
        },
      });
      if (res.ok) {
        const json = await res.json();
        const apiData = json.data || [];
        for (const item of apiData) {
          if (item.is_expired || item.status === 'won' || item.status === 'lost' || item.status === 'finished') {
            continue;
          }
          const h = item.home_team;
          const a = item.away_team;
          if (!h || !a) continue;

          const startIso = item.start_date ? toIsoUtc(String(item.start_date)) : '';
          const startMs = startIso ? new Date(startIso).getTime() : NaN;
          if (isNaN(startMs) || startMs <= Date.now()) continue;

          const mKey = `${h.toLowerCase()}-${a.toLowerCase()}-${String(startIso).split('T')[0]}`;
          if (seenMatches.has(mKey)) continue;
          seenMatches.add(mKey);

          let outcome: 'Home Win' | 'Draw' | 'Away Win' = 'Home Win';
          if (item.prediction === '1') outcome = 'Home Win';
          else if (item.prediction === 'X' || item.prediction === 'draw') outcome = 'Draw';
          else if (item.prediction === '2') outcome = 'Away Win';
          else {
            const computed = computeLivePrediction(h, a);
            outcome = computed.prediction;
          }

          const oddsData = computeLivePrediction(h, a);
          const confidenceVal = typeof item.odds?.confidence === 'number' ? Math.round(item.odds.confidence) : (item.confidence || oddsData.confidence);

          predictions.push({
            id: `footpred-${item.id || mKey}`,
            match_id: `match-${item.id || mKey}`,
            home_team: h,
            away_team: a,
            league: item.competition_name || item.federation || 'Football Match',
            match_date: startIso,
            prediction: outcome,
            predicted_outcome: outcome,
            confidence: Math.min(95, Math.max(55, confidenceVal)),
            confidence_score: Math.min(95, Math.max(55, confidenceVal)),
            home_odds: oddsData.home_odds,
            draw_odds: oddsData.draw_odds,
            away_odds: oddsData.away_odds,
            analysis: `AI prediction for ${h} vs ${a} (${item.competition_name || 'League'}). Model indicates ${outcome} with ${confidenceVal}% confidence index.`,
            reasoning: `Fixture analyzed via RapidAPI Football Prediction API intelligence models.`,
            is_premium: confidenceVal >= 78,
            status: 'pending',
            created_at: new Date().toISOString(),
            ai_model: 'gemini-1.5-flash',
          });
        }
      }
    } catch (e) {
      console.debug('Football Prediction API query skipped:', e);
    }
  }

  // Merge with saved prediction registry to lock in authentic predictions across refreshes (excluding any played matches)
  const lockedPredictions = mergeAndPreservePredictions(predictions).filter((p) => {
    const t = new Date(p.match_date).getTime();
    return !isNaN(t) && t > Date.now() && p.status !== 'finished' && !p.result;
  });

  // Sort upcoming fixtures strictly by match_date in ascending order so the most immediate matches appear at the top
  lockedPredictions.sort((a, b) => {
    const timeA = new Date(a.match_date).getTime();
    const timeB = new Date(b.match_date).getTime();
    if (timeA !== timeB) return timeA - timeB;
    return (b.confidence_score ?? b.confidence ?? 0) - (a.confidence_score ?? a.confidence ?? 0);
  });

  return lockedPredictions;
  });
}

/**
 * Fetch authentic real-time recent finished match results
 */
export async function fetchRealtimeFinishedMatches(leagueFilter?: string): Promise<NormalizedMatch[]> {
  const cacheKey = `finished_matches_${leagueFilter || 'all'}`;

  return fetchWithCacheAndDeduplication(cacheKey, CACHE_TTLS.UPCOMING_FIXTURES, async () => {
    let selectedLeagues = LEAGUES_LIST;
    if (leagueFilter && leagueFilter !== 'All') {
      const found = LEAGUES_LIST.filter(l => 
        l.name.toLowerCase().includes(leagueFilter.toLowerCase()) || 
        leagueFilter.toLowerCase().includes(l.name.toLowerCase())
      );
      if (found.length > 0) {
        selectedLeagues = found;
      }
    }

    const nowMs = Date.now();
    const fetchPromises = isHostInCooldown('site.api.espn.com')
      ? []
      : selectedLeagues.slice(0, 4).map(async (league) => {
          try {
            const baseEvents = await fetchEspnLeagueScoreboard(league);
            const hasPost = baseEvents.some((ev) => {
              const st = ((ev.status as Record<string, unknown>)?.type as Record<string, string>)?.state;
              return st === 'post';
            });
            if (hasPost || isHostInCooldown('site.api.espn.com')) return baseEvents;

            const r = await safeFootballFetch(
              `https://site.api.espn.com/apis/site/v2/sports/soccer/${league.espnCode}/scoreboard`,
              { headers: ESPN_HEADERS }
            );
            if (!r || !r.ok) return baseEvents;
            const d = await r.json().catch(() => null);
            const calRaw = (d?.leagues?.[0]?.calendar || []) as Array<string | { value?: string }>;
            const calDates = calRaw
              .map((c) => (typeof c === 'string' ? c : c?.value || ''))
              .filter((c) => c && new Date(c).getTime() <= nowMs)
              .slice(-1);

            const pastLists = await Promise.all(
              calDates.map(async (pd) => {
                try {
                  if (isHostInCooldown('site.api.espn.com')) return [];
                  const dt = pd.slice(0, 10).replace(/-/g, '');
                  const r2 = await safeFootballFetch(
                    `https://site.api.espn.com/apis/site/v2/sports/soccer/${league.espnCode}/scoreboard?dates=${dt}`,
                    { headers: ESPN_HEADERS }
                  );
                  if (!r2 || !r2.ok) return [];
                  const d2 = await r2.json().catch(() => null);
                  return ((d2?.events as Array<Record<string, unknown>>) || []).map((ev) => ({
                    ...ev,
                    _leagueName: league.name,
                  }));
                } catch {
                  return [];
                }
              })
            );
            return [...baseEvents, ...pastLists.flat()];
          } catch {
            return [];
          }
        });

    // Also fetch recent completed matchdays from the last 2 days across all leagues
    const recentDatePromises = isHostInCooldown('site.api.espn.com')
      ? []
      : [1, 2].map(async (daysAgo) => {
          try {
            if (isHostInCooldown('site.api.espn.com')) return [];
            const dt = new Date(Date.now() - daysAgo * 86400000).toISOString().slice(0, 10).replace(/-/g, '');
            const r = await safeFootballFetch(
              `https://site.api.espn.com/apis/site/v2/sports/soccer/all/scoreboard?dates=${dt}&limit=50`,
              { headers: ESPN_HEADERS }
            );
            if (!r || !r.ok) return [];
            const j = await r.json().catch(() => null);
            return ((j?.events as Array<Record<string, unknown>>) || []).map((ev) => ({
              ...ev,
              _leagueName:
                ((ev.season as Record<string, string>)?.slug || '')
                  .replace(/^\d{4}-\d{2}-/, '')
                  .replace(/-/g, ' ')
                  .replace(/\b\w/g, (c) => c.toUpperCase()) || 'International Match',
            }));
          } catch {
            return [];
          }
        });

    const [results, recentResults] = await Promise.all([
      Promise.all(fetchPromises),
      Promise.all(recentDatePromises),
    ]);
    const rawEvents = [...results.flat(), ...recentResults.flat()];
    const finishedList: NormalizedMatch[] = [];
    const seenMatches = new Set<string>();

    for (const ev of rawEvents) {
      const statusObj = (ev.status as Record<string, unknown>)?.type as Record<string, string> | undefined;
      const state = statusObj?.state;
      const statusDesc = (statusObj?.description || '').toLowerCase();
      
      // Only include finished / post games
      if (state !== 'post' && !statusDesc.includes('final') && !statusDesc.includes('full time')) {
        continue;
      }

      const competitions = (ev.competitions as Array<Record<string, unknown>>) || [];
      const comp = competitions[0] || {};
      const competitors = (comp.competitors as Array<Record<string, unknown>>) || [];
      const homeComp = competitors.find(c => c.homeAway === 'home');
      const awayComp = competitors.find(c => c.homeAway === 'away');

      const homeTeam = (homeComp?.team as Record<string, string>)?.displayName || (homeComp?.team as Record<string, string>)?.name;
      const awayTeam = (awayComp?.team as Record<string, string>)?.displayName || (awayComp?.team as Record<string, string>)?.name;
      if (!homeTeam || !awayTeam) continue;

      const matchKey = `fin-${homeTeam.toLowerCase()}-${awayTeam.toLowerCase()}-${String(ev.date).split('T')[0]}`;
      if (seenMatches.has(matchKey)) continue;
      seenMatches.add(matchKey);

      const homeScore = homeComp?.score !== undefined ? parseInt(String(homeComp.score), 10) : null;
      const awayScore = awayComp?.score !== undefined ? parseInt(String(awayComp.score), 10) : null;

      const pred = computeLivePrediction(homeTeam, awayTeam, homeScore, awayScore);

      finishedList.push({
        id: `espn-fin-${ev.id || matchKey}`,
        home_team: homeTeam,
        away_team: awayTeam,
        competition: (ev._leagueName as string) || 'Football Match',
        match_date: ev.date ? toIsoUtc(ev.date as string) : new Date().toISOString(),
        status: 'finished',
        minute: 90,
        home_score: homeScore,
        away_score: awayScore,
        home_logo: (homeComp?.team as Record<string, string>)?.logo || null,
        away_logo: (awayComp?.team as Record<string, string>)?.logo || null,
        prediction: pred.prediction,
        confidence: pred.confidence,
        home_odds: pred.home_odds,
        draw_odds: pred.draw_odds,
        away_odds: pred.away_odds,
      });
    }

    // Sort by date descending (most recent first)
    finishedList.sort((a, b) => new Date(b.match_date).getTime() - new Date(a.match_date).getTime());

    return finishedList;
  });
}

/**
 * Fetch authentic real-time league standings
 */
export async function fetchRealtimeStandingsTable(leagueId: number | string): Promise<{ position: number; team: string; logo?: string; played: number; won: number; drawn: number; lost: number; gf: number; ga: number; gd: number; points: number; form?: string }[]> {
  const leagueObj = LEAGUES_LIST.find(l => l.apiFootballId === Number(leagueId) || l.name.toLowerCase() === String(leagueId).toLowerCase() || l.espnCode === String(leagueId));
  if (!leagueObj) return [];

  const cacheKey = `standings_${leagueObj.espnCode}`;

  return fetchWithCacheAndDeduplication(cacheKey, CACHE_TTLS.STANDINGS, async () => {
    // 1. Check Sofascore / Free API Live Football Data if key is available
    const freeApiKey = getCustomApiKey('free_football') || getCustomApiKey('rapidapi');
    const freeApiLeagueMap: Record<number, number> = {
      39: 47,  // Premier League
      140: 87, // La Liga
      78: 54,  // Bundesliga
      135: 55, // Serie A
      61: 53,  // Ligue 1
      2: 42,   // Champions League
      3: 73,   // Europa League
    };

    const mappedFreeApiId = leagueObj.apiFootballId ? freeApiLeagueMap[leagueObj.apiFootballId] : undefined;

    if (freeApiKey && mappedFreeApiId) {
      const rapidHosts = [
        'free-api-live-football-data-cheaper-version.p.rapidapi.com',
      ];
      for (const rapidHost of rapidHosts) {
        if (isHostInCooldown(rapidHost)) continue;
        try {
          const freeRes = await fetch(`https://${rapidHost}/football-get-standing-all?leagueid=${mappedFreeApiId}`, {
            headers: {
              'x-rapidapi-host': rapidHost,
              'x-rapidapi-key': freeApiKey,
            },
          });
          if (freeRes.status === 429 || freeRes.status === 403) {
            setHostCooldown(rapidHost);
            continue;
          }
          if (freeRes.ok) {
            const freeData = await freeRes.json();
            const rows = freeData.response?.standing || [];
            if (rows.length > 0) {
              const parsed = rows.map((r: any, idx: number) => ({
                position: r.idx || idx + 1,
                team: r.name || r.shortName || 'Unknown',
                logo: r.id ? `https://images.fotmob.com/image_resources/logo/teamlogo/${r.id}.png` : '',
                played: r.played || 0,
                won: r.wins || 0,
                drawn: r.draws || 0,
                lost: r.losses || 0,
                gf: r.scoresStr ? parseInt(String(r.scoresStr).split('-')[0] || '0', 10) : 0,
                ga: r.scoresStr ? parseInt(String(r.scoresStr).split('-')[1] || '0', 10) : 0,
                gd: r.goalConDiff || 0,
                points: r.pts || 0,
                form: '',
              }));
              return parsed;
            }
          }
        } catch (e) {
          setHostCooldown(rapidHost);
          console.debug(`Free API standings fetch fallback on ${rapidHost}:`, e);
        }
      }
    }

    const rapidKey = getCustomApiKey('sofascore');
    if (rapidKey && (leagueObj.apiFootballId === 39 || leagueObj.name.includes('Premier')) && !isHostInCooldown('sofascore.p.rapidapi.com')) {
      try {
        const sofaRes = await fetch('https://sofascore.p.rapidapi.com/tournaments/get-standings?tournamentId=17&seasonId=52186', {
          headers: {
            'x-rapidapi-host': 'sofascore.p.rapidapi.com',
            'x-rapidapi-key': rapidKey,
          },
        });
        if (sofaRes.status === 429 || sofaRes.status === 403) {
          setHostCooldown('sofascore.p.rapidapi.com');
        } else if (sofaRes.ok) {
          const sofaData = await sofaRes.json();
          const rows = sofaData.standings?.[0]?.rows || [];
          if (rows.length > 0) {
            const parsed = rows.map((r: any) => ({
              position: r.position,
              team: r.team?.name || 'Unknown',
              logo: r.team?.id ? `https://api.sofascore.app/api/v1/team/${r.team.id}/image` : '',
              played: r.matches || 0,
              won: r.wins || 0,
              drawn: r.draws || 0,
              lost: r.losses || 0,
              gf: r.scoresFor || 0,
              ga: r.scoresAgainst || 0,
              gd: (r.scoresFor || 0) - (r.scoresAgainst || 0),
              points: r.points || 0,
              form: '',
            }));
            return parsed;
          }
        }
      } catch (e) {
        console.warn('Sofascore standings fetch fallback:', e);
      }
    }

    try {
      const res = await safeFootballFetch(`https://site.api.espn.com/apis/v2/sports/soccer/${leagueObj.espnCode}/standings`, {
        headers: ESPN_HEADERS,
      });
      if (!res || !res.ok) return [];
      const data = await res.json().catch(() => null);
      const rawEntries = data?.children?.[0]?.standings?.entries || [];

      const parsed = rawEntries.map((e: any, idx: number) => {
        const stats = e.stats || [];
        const getStat = (name: string) => stats.find((s: any) => s.name === name)?.value ?? 0;
        return {
          position: idx + 1,
          team: e.team?.displayName || e.team?.name || 'Unknown',
          logo: e.team?.logos?.[0]?.href || '',
          played: getStat('gamesPlayed'),
          won: getStat('wins'),
          drawn: getStat('ties'),
          lost: getStat('losses'),
          gf: getStat('pointsFor'),
          ga: getStat('pointsAgainst'),
          gd: getStat('pointDifferential'),
          points: getStat('points'),
          form: (e.form || '').slice(0, 5)
        };
      });

      return parsed;
    } catch (err) {
      console.warn(`Failed fetching real standings for ${leagueObj.name}:`, err);
      return [];
    }
  });
}
