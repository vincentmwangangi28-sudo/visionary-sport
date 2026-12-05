import { LEAGUES, type LeagueConfig } from '@/data/standingsData';

export interface CompetitionIdentity {
  id: number | null;
  name: string;
  shortName: string;
  country: string;
  flag: string;
  season: string;
  matchdayLabel: string;
  logoUrl: string | null;
  accentColor: string;
}

interface StaticCompetitionMeta {
  id: number;
  name: string;
  shortName: string;
  country: string;
  flag: string;
  accentColor: string;
  aliases: string[];
}

const COMPETITION_DEFINITIONS: StaticCompetitionMeta[] = [
  { id: 39, name: 'Premier League', shortName: 'EPL', country: 'England', flag: '🏴󠁧󠁢󠁥󠁮󠁧󠁿', accentColor: '#3D195B', aliases: ['epl', 'english premier league'] },
  { id: 140, name: 'La Liga', shortName: 'LAL', country: 'Spain', flag: '🇪🇸', accentColor: '#EE8707', aliases: ['laliga', 'spanish la liga'] },
  { id: 135, name: 'Serie A', shortName: 'SEA', country: 'Italy', flag: '🇮🇹', accentColor: '#008FD7', aliases: ['italian serie a', 'calcio'] },
  { id: 78, name: 'Bundesliga', shortName: 'BUN', country: 'Germany', flag: '🇩🇪', accentColor: '#D20515', aliases: ['german bundesliga'] },
  { id: 61, name: 'Ligue 1', shortName: 'L1', country: 'France', flag: '🇫🇷', accentColor: '#091C3E', aliases: ['french ligue 1'] },
  { id: 2, name: 'Champions League', shortName: 'UCL', country: 'Europe (UEFA)', flag: '🇪🇺', accentColor: '#0E1E5B', aliases: ['uefa champions league', 'ucl'] },
  { id: 3, name: 'Europa League', shortName: 'UEL', country: 'Europe (UEFA)', flag: '🇪🇺', accentColor: '#F37021', aliases: ['uefa europa league', 'uel'] },
  { id: 848, name: 'Conference League', shortName: 'UECL', country: 'Europe (UEFA)', flag: '🇪🇺', accentColor: '#00B050', aliases: ['uefa conference league', 'uefa europa conference league'] },
  { id: 5, name: 'UEFA Nations League', shortName: 'UNL', country: 'Europe (UEFA)', flag: '🇪🇺', accentColor: '#1E3A8A', aliases: ['nations league'] },
  { id: 276, name: 'Kenyan Premier League', shortName: 'KPL', country: 'Kenya', flag: '🇰🇪', accentColor: '#008751', aliases: ['kpl', 'fkf premier league', 'fkf', 'kenya premier league'] },
  { id: 12, name: 'CAF Champions League', shortName: 'CAFCL', country: 'Africa (CAF)', flag: '🌍', accentColor: '#007A3D', aliases: ['caf champions league & africa elite', 'caf cl'] },
  { id: 20, name: 'CAF Confederation Cup', shortName: 'CAFCC', country: 'Africa (CAF)', flag: '🌍', accentColor: '#047857', aliases: ['afcon qualifier'] },
  { id: 6, name: 'Africa Cup of Nations', shortName: 'AFCON', country: 'Africa (CAF)', flag: '🌍', accentColor: '#008751', aliases: ['afcon'] },
  { id: 288, name: 'South Africa PSL', shortName: 'PSL', country: 'South Africa', flag: '🇿🇦', accentColor: '#F59E0B', aliases: ['betway premiership', 'south africa betway premiership'] },
  { id: 253, name: 'MLS', shortName: 'MLS', country: 'USA & Canada', flag: '🇺🇸', accentColor: '#E11D48', aliases: ['major league soccer'] },
  { id: 307, name: 'Saudi Pro League', shortName: 'SPL', country: 'Saudi Arabia', flag: '🇸🇦', accentColor: '#059669', aliases: ['roshn saudi league'] },
  { id: 88, name: 'Eredivisie', shortName: 'ERE', country: 'Netherlands', flag: '🇳🇱', accentColor: '#1D4ED8', aliases: ['dutch eredivisie'] },
  { id: 94, name: 'Primeira Liga', shortName: 'LPT', country: 'Portugal', flag: '🇵🇹', accentColor: '#047857', aliases: ['liga portugal'] },
  { id: 40, name: 'EFL Championship', shortName: 'EFL', country: 'England', flag: '🏴󠁧󠁢󠁥󠁮󠁧󠁿', accentColor: '#1E40AF', aliases: ['championship'] },
  { id: 203, name: 'Süper Lig', shortName: 'TSL', country: 'Turkey', flag: '🇹🇷', accentColor: '#DC2626', aliases: ['turkish süper lig', 'turkish super lig', 'super lig'] },
  { id: 179, name: 'Scottish Premiership', shortName: 'SPFL', country: 'Scotland', flag: '🏴󠁧󠁢󠁳󠁣󠁴󠁿', accentColor: '#1D4ED8', aliases: ['spfl'] },
  { id: 144, name: 'Belgian Pro League', shortName: 'JPL', country: 'Belgium', flag: '🇧🇪', accentColor: '#B91C1C', aliases: ['jupiler pro league'] },
  { id: 71, name: 'Brasileirão Série A', shortName: 'BRA', country: 'Brazil', flag: '🇧🇷', accentColor: '#16A34A', aliases: ['brazilian serie a'] },
  { id: 128, name: 'Liga Profesional', shortName: 'ARG', country: 'Argentina', flag: '🇦🇷', accentColor: '#0284C7', aliases: ['argentine liga profesional'] },
  { id: 262, name: 'Liga MX', shortName: 'LMX', country: 'Mexico', flag: '🇲🇽', accentColor: '#15803D', aliases: [] },
  { id: 1, name: 'World Cup Qualifiers', shortName: 'WCQ', country: 'International', flag: '🌍', accentColor: '#0F766E', aliases: ['world cup', 'fifa world cup'] },
  { id: 32, name: 'UEFA World Cup Qualifiers', shortName: 'UEFACQ', country: 'Europe (UEFA)', flag: '🇪🇺', accentColor: '#1D4ED8', aliases: [] },
  { id: 34, name: 'CONMEBOL World Cup Qualifiers', shortName: 'CONM', country: 'South America', flag: '🌎', accentColor: '#0284C7', aliases: [] },
  { id: 29, name: 'CAF World Cup Qualifiers', shortName: 'CAFQ', country: 'Africa (CAF)', flag: '🌍', accentColor: '#15803D', aliases: [] },
  { id: 30, name: 'AFC World Cup Qualifiers', shortName: 'AFCQ', country: 'Asia (AFC)', flag: '🌏', accentColor: '#0369A1', aliases: [] },
  { id: 44, name: "Women's Super League", shortName: 'WSL', country: 'England', flag: '🏴󠁧󠁢󠁥󠁮󠁧󠁿', accentColor: '#7C3AED', aliases: ['wsl'] },
  { id: 254, name: 'NWSL', shortName: 'NWSL', country: 'USA', flag: '🇺🇸', accentColor: '#0F172A', aliases: [] },
  { id: 82, name: 'Frauen-Bundesliga', shortName: 'FBL', country: 'Germany', flag: '🇩🇪', accentColor: '#DC2626', aliases: [] },
  { id: 142, name: 'Spanish Liga F', shortName: 'LIGF', country: 'Spain', flag: '🇪🇸', accentColor: '#E11D48', aliases: ['liga f'] },
  { id: 218, name: 'Austrian Bundesliga', shortName: 'AUT', country: 'Austria', flag: '🇦🇹', accentColor: '#B91C1C', aliases: [] },
  { id: 207, name: 'Swiss Super League', shortName: 'SUI', country: 'Switzerland', flag: '🇨🇭', accentColor: '#DC2626', aliases: [] },
  { id: 119, name: 'Danish Superliga', shortName: 'DEN', country: 'Denmark', flag: '🇩🇰', accentColor: '#BE123C', aliases: [] },
  { id: 103, name: 'Norwegian Eliteserien', shortName: 'NOR', country: 'Norway', flag: '🇳🇴', accentColor: '#1D4ED8', aliases: [] },
  { id: 113, name: 'Swedish Allsvenskan', shortName: 'SWE', country: 'Sweden', flag: '🇸🇪', accentColor: '#0369A1', aliases: [] },
  { id: 98, name: 'J1 League', shortName: 'J1', country: 'Japan', flag: '🇯🇵', accentColor: '#E11D48', aliases: ['j1 league'] },
  { id: 45, name: 'FA Cup', shortName: 'FAC', country: 'England', flag: '🏴󠁧󠁢󠁥󠁮󠁧󠁿', accentColor: '#B91C1C', aliases: ['english fa cup'] },
  { id: 143, name: 'Copa del Rey', shortName: 'CDR', country: 'Spain', flag: '🇪🇸', accentColor: '#B91C1C', aliases: [] },
  { id: 81, name: 'DFB-Pokal', shortName: 'DFB', country: 'Germany', flag: '🇩🇪', accentColor: '#16A34A', aliases: [] },
  { id: 137, name: 'Coppa Italia', shortName: 'CIT', country: 'Italy', flag: '🇮🇹', accentColor: '#059669', aliases: [] },
  { id: 525, name: "UEFA Women's Champions League", shortName: 'UWCL', country: 'Europe (UEFA)', flag: '🇪🇺', accentColor: '#4338CA', aliases: ['uwcl'] },
  { id: 15, name: 'FIFA Club World Cup', shortName: 'CWC', country: 'International', flag: '🌍', accentColor: '#B45309', aliases: ['club world cup'] },
];

export function buildApiFootballLeagueLogoUrl(apiFootballId: number): string {
  return `https://media.api-sports.io/football/leagues/${apiFootballId}.png`;
}

export function resolveCompetitionIdentity(
  leagueOrId?: string | number | null,
  customLogoUrl?: string | null
): CompetitionIdentity {
  const leaguesMap = new Map<number, LeagueConfig>();
  for (const l of LEAGUES) {
    leaguesMap.set(l.id, l);
  }

  let matchedDef: StaticCompetitionMeta | undefined;
  let matchedLeagueCfg: LeagueConfig | undefined;

  if (typeof leagueOrId === 'number') {
    matchedDef = COMPETITION_DEFINITIONS.find((d) => d.id === leagueOrId);
    matchedLeagueCfg = leaguesMap.get(leagueOrId);
  } else if (typeof leagueOrId === 'string' && leagueOrId.trim()) {
    const trimmed = leagueOrId.trim();
    if (/^\d+$/.test(trimmed)) {
      const numericId = parseInt(trimmed, 10);
      matchedDef = COMPETITION_DEFINITIONS.find((d) => d.id === numericId);
      matchedLeagueCfg = leaguesMap.get(numericId);
    } else {
      const lower = trimmed.toLowerCase();
      matchedDef =
        COMPETITION_DEFINITIONS.find(
          (d) =>
            d.name.toLowerCase() === lower ||
            d.shortName.toLowerCase() === lower ||
            d.aliases.includes(lower)
        ) ||
        COMPETITION_DEFINITIONS.find(
          (d) =>
            lower.includes(d.name.toLowerCase()) ||
            d.aliases.some((alias) => lower.includes(alias))
        );

      matchedLeagueCfg =
        LEAGUES.find((l) => l.name.toLowerCase() === lower) ||
        (matchedDef ? leaguesMap.get(matchedDef.id) : undefined);
    }
  }

  const resolvedId = matchedDef?.id ?? matchedLeagueCfg?.id ?? null;
  const resolvedName =
    matchedLeagueCfg?.name ||
    matchedDef?.name ||
    (typeof leagueOrId === 'string' && leagueOrId.trim() ? leagueOrId.trim() : 'Football Competition');

  const shortWords = resolvedName
    .split(/[\s-]+/)
    .filter(Boolean)
    .map((w) => w[0]?.toUpperCase() || '')
    .join('')
    .slice(0, 4);

  const logoUrl =
    customLogoUrl && customLogoUrl.startsWith('http')
      ? customLogoUrl
      : resolvedId !== null
      ? buildApiFootballLeagueLogoUrl(resolvedId)
      : null;

  return {
    id: resolvedId,
    name: resolvedName,
    shortName: matchedDef?.shortName || shortWords || 'COMP',
    country: matchedDef?.country || 'International',
    flag: matchedLeagueCfg?.flag || matchedDef?.flag || '⚽',
    season: matchedLeagueCfg?.season || '2026/2027',
    matchdayLabel: matchedLeagueCfg?.matchdayLabel || 'Active Matchday',
    logoUrl,
    accentColor: matchedDef?.accentColor || '#16C784',
  };
}
