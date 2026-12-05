export const CANONICAL_ORIGIN = 'https://www.predictpro.guru';
export const REF_CODE_STORAGE_KEY = 'predictpro_my_ref_code_v1';
export const REFERRED_BY_STORAGE_KEY = 'predictpro_referred_by';

/**
 * Reads the current user's personal referral code from localStorage,
 * or lazily generates & persists one so shared slips/picks always carry attribution.
 */
export function getOrCreateReferralCode(): string {
  if (typeof window === 'undefined') return 'PP-GURU99';
  try {
    const existing = window.localStorage.getItem(REF_CODE_STORAGE_KEY);
    if (existing && existing.trim()) return existing.trim();
    const generated = `PP-${Math.random().toString(36).substring(2, 6).toUpperCase()}${Math.floor(10 + Math.random() * 89)}`;
    window.localStorage.setItem(REF_CODE_STORAGE_KEY, generated);
    return generated;
  } catch {
    return 'PP-GURU99';
  }
}

/**
 * Reads any stored referrer code captured from an incoming ?ref= link.
 */
export function getStoredReferredBy(): string | undefined {
  if (typeof window === 'undefined') return undefined;
  try {
    const raw = window.localStorage.getItem(REFERRED_BY_STORAGE_KEY);
    if (!raw) return undefined;
    const cleaned = raw.trim().toUpperCase();
    return cleaned.length >= 3 ? cleaned : undefined;
  } catch {
    return undefined;
  }
}

/**
 * Builds a canonical https://www.predictpro.guru share URL (no 301 naked-domain hop)
 * and automatically attaches the sharer's ?ref= attribution code when available.
 */
export function buildCanonicalShareUrl(
  path: string = '/',
  extraParams?: Record<string, string | undefined>,
  includeRef: boolean = true
): string {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const params = new URLSearchParams();

  if (extraParams) {
    for (const [key, value] of Object.entries(extraParams)) {
      if (value !== undefined && value !== '') {
        params.set(key, value);
      }
    }
  }

  if (includeRef && !params.has('ref')) {
    const myCode = getOrCreateReferralCode();
    if (myCode) {
      params.set('ref', myCode);
    }
  }

  const qs = params.toString();
  return qs ? `${CANONICAL_ORIGIN}${normalizedPath}?${qs}` : `${CANONICAL_ORIGIN}${normalizedPath}`;
}

const LEAGUE_HUB_MAP: Array<{ match: RegExp; path: string; label: string }> = [
  { match: /uefa world cup qualif|fifa\.worldq\.uefa/i, path: '/uefa-world-cup-qualifiers-predictions', label: 'UEFA World Cup Qualifiers Predictions' },
  { match: /conmebol world cup qualif|fifa\.worldq\.conmebol/i, path: '/conmebol-world-cup-qualifiers-predictions', label: 'CONMEBOL World Cup Qualifiers Predictions' },
  { match: /caf world cup qualif|fifa\.worldq\.caf/i, path: '/caf-world-cup-qualifiers-predictions', label: 'CAF World Cup Qualifiers Predictions' },
  { match: /\bnwsl\b|usa\.nwsl/i, path: '/nwsl-predictions', label: 'NWSL Predictions' },
  { match: /frauen[- ]?bundesliga|ger\.w\.1/i, path: '/frauen-bundesliga-predictions', label: 'Frauen-Bundesliga Predictions' },
  { match: /liga f|spanish liga f|esp\.w\.1/i, path: '/liga-f-predictions', label: 'Spanish Liga F Predictions' },
  { match: /eerste divisie|keuken kampioen|ned\.2/i, path: '/eerste-divisie-predictions', label: 'Dutch Eerste Divisie Predictions' },
  { match: /1\.?\s*lig|tff 1|trendyol 1|tur\.2/i, path: '/turkish-1-lig-predictions', label: 'Turkish 1. Lig Predictions' },
  { match: /scottish championship|sco\.2/i, path: '/scottish-championship-predictions', label: 'Scottish Championship Predictions' },
  { match: /romanian|superliga rom|rou\.1/i, path: '/romanian-liga-1-predictions', label: 'Romanian Liga 1 Predictions' },
  { match: /uae pro|adnoc|uae\.1/i, path: '/uae-pro-league-predictions', label: 'UAE Pro League Predictions' },
  { match: /qatar stars|ooredoo|qat\.1/i, path: '/qatar-stars-league-predictions', label: 'Qatar Stars League Predictions' },
  { match: /afc world cup qualif|fifa\.worldq\.afc/i, path: '/afc-world-cup-qualifiers-predictions', label: 'AFC World Cup Qualifiers Predictions' },
  { match: /ecuador|ligapro|ecu\.1/i, path: '/ecuador-ligapro-predictions', label: 'Ecuador LigaPro Predictions' },
  { match: /uruguay|campeonato uruguayo|uru\.1/i, path: '/uruguay-primera-predictions', label: 'Uruguay Primera División Predictions' },
  { match: /peru|per\.1/i, path: '/peru-liga-1-predictions', label: 'Peru Liga 1 Predictions' },
  { match: /concacaf nations|concacaf\.nations/i, path: '/concacaf-nations-league-predictions', label: 'CONCACAF Nations League Predictions' },
  { match: /finnish|veikkausliiga|fin\.1/i, path: '/finnish-veikkausliiga-predictions', label: 'Finnish Veikkausliiga Predictions' },
  { match: /irish premier|league of ireland|irl\.1/i, path: '/irish-premier-division-predictions', label: 'Irish Premier Division Predictions' },
  { match: /slovak|nik[eé] liga|svk\.1/i, path: '/slovak-nike-liga-predictions', label: 'Slovak Niké Liga Predictions' },
  { match: /women'?s champions|uwcl|uefa\.wchampions/i, path: '/womens-champions-league-predictions', label: "Women's Champions League Predictions" },
  { match: /women'?s super league|\bwsl\b|eng\.w\.1/i, path: '/womens-super-league-predictions', label: "Women's Super League Predictions" },
  { match: /concacaf/i, path: '/concacaf-champions-cup-predictions', label: 'CONCACAF Champions Cup Predictions' },
  { match: /club world cup|fifa\.cwc/i, path: '/club-world-cup-predictions', label: 'FIFA Club World Cup Predictions' },
  { match: /ekstraklasa|polish|pol\.1/i, path: '/ekstraklasa-predictions', label: 'Polish Ekstraklasa Predictions' },
  { match: /czech|cze\.1/i, path: '/czech-first-league-predictions', label: 'Czech First League Predictions' },
  { match: /croatian|\bhnl\b|cro\.1/i, path: '/croatian-hnl-predictions', label: 'Croatian HNL Predictions' },
  { match: /colomb|col\.1/i, path: '/colombian-primera-a-predictions', label: 'Colombian Primera A Predictions' },
  { match: /chile|chi\.1/i, path: '/chilean-primera-predictions', label: 'Chilean Primera División Predictions' },
  { match: /chinese super|chn\.1/i, path: '/chinese-super-league-predictions', label: 'Chinese Super League Predictions' },
  { match: /indian super|\bisl\b|ind\.1/i, path: '/indian-super-league-predictions', label: 'Indian Super League Predictions' },
  { match: /uefa nations|nations league/i, path: '/uefa-nations-league-predictions', label: 'UEFA Nations League Predictions' },
  { match: /austrian|aut\.1/i, path: '/austrian-bundesliga-predictions', label: 'Austrian Bundesliga Predictions' },
  { match: /swiss|sui\.1/i, path: '/swiss-super-league-predictions', label: 'Swiss Super League Predictions' },
  { match: /danish|superliga|den\.1/i, path: '/danish-superliga-predictions', label: 'Danish Superliga Predictions' },
  { match: /eliteserien|norwegian|nor\.1/i, path: '/norwegian-eliteserien-predictions', label: 'Norwegian Eliteserien Predictions' },
  { match: /allsvenskan|swedish|swe\.1/i, path: '/swedish-allsvenskan-predictions', label: 'Swedish Allsvenskan Predictions' },
  { match: /coupe de france/i, path: '/coupe-de-france-predictions', label: 'Coupe de France Predictions' },
  { match: /carabao|efl cup|league cup|eng\.league_cup/i, path: '/carabao-cup-predictions', label: 'Carabao Cup Predictions' },
  { match: /sudamericana/i, path: '/copa-sudamericana-predictions', label: 'Copa Sudamericana Predictions' },
  { match: /2\.?\s*bundesliga|bundesliga 2|german 2/i, path: '/2-bundesliga-predictions', label: '2. Bundesliga Predictions' },
  { match: /serie b|italian serie b/i, path: '/serie-b-predictions', label: 'Serie B Predictions' },
  { match: /ligue 2|french ligue 2/i, path: '/ligue-2-predictions', label: 'Ligue 2 Predictions' },
  { match: /efl league two|league two|eng\.4/i, path: '/efl-league-two-predictions', label: 'EFL League Two Predictions' },
  { match: /laliga 2|la liga 2|segunda divisi/i, path: '/laliga-2-predictions', label: 'LaLiga 2 Predictions' },
  { match: /efl league one|league one|eng\.3/i, path: '/efl-league-one-predictions', label: 'EFL League One Predictions' },
  { match: /afc champions/i, path: '/afc-champions-league-predictions', label: 'AFC Champions League Predictions' },
  { match: /copa del rey/i, path: '/copa-del-rey-predictions', label: 'Copa del Rey Predictions' },
  { match: /dfb[- ]?pokal/i, path: '/dfb-pokal-predictions', label: 'DFB-Pokal Predictions' },
  { match: /coppa italia/i, path: '/coppa-italia-predictions', label: 'Coppa Italia Predictions' },
  { match: /kenya|fkf|kpl/i, path: '/kpl-predictions', label: 'Kenya Premier League Predictions' },
  { match: /egypt/i, path: '/egyptian-premier-league-predictions', label: 'Egyptian Premier League Predictions' },
  { match: /tanzania|\bnbc\b/i, path: '/tanzania-premier-league-predictions', label: 'Tanzania Premier League Predictions' },
  { match: /ghana/i, path: '/ghana-premier-league-predictions', label: 'Ghana Premier League Predictions' },
  { match: /uganda/i, path: '/uganda-premier-league-predictions', label: 'Uganda Premier League Predictions' },
  { match: /south africa|\bpsl\b|betway premiership/i, path: '/south-africa-psl-predictions', label: 'South Africa PSL Predictions' },
  { match: /npfl|nigeria/i, path: '/nigerian-npfl-predictions', label: 'Nigeria NPFL Predictions' },
  { match: /morocco|botola/i, path: '/morocco-botola-pro-predictions', label: 'Morocco Botola Pro Predictions' },
  { match: /caf champions/i, path: '/caf-champions-league-predictions', label: 'CAF Champions League Predictions' },
  { match: /brasileir|brazil/i, path: '/brazilian-serie-a-predictions', label: 'Brazilian Serie A Predictions' },
  { match: /scottish|spfl/i, path: '/scottish-premiership-predictions', label: 'Scottish Premiership Predictions' },
  { match: /champions league|ucl/i, path: '/champions-league-predictions', label: 'Champions League Predictions' },
  { match: /europa league|uel/i, path: '/europa-league-predictions', label: 'Europa League Predictions' },
  { match: /conference league|uecl/i, path: '/conference-league-predictions', label: 'Conference League Predictions' },
  { match: /premier league|english premier/i, path: '/premier-league-predictions', label: 'Premier League Predictions' },
  { match: /la liga|spanish/i, path: '/la-liga-predictions', label: 'La Liga Predictions' },
  { match: /bundesliga/i, path: '/bundesliga-predictions', label: 'Bundesliga Predictions' },
  { match: /serie a/i, path: '/serie-a-predictions', label: 'Serie A Predictions' },
  { match: /ligue 1/i, path: '/ligue-1-predictions', label: 'Ligue 1 Predictions' },
  { match: /championship/i, path: '/championship-predictions', label: 'Championship Predictions' },
  { match: /eredivisie/i, path: '/eredivisie-predictions', label: 'Eredivisie Predictions' },
  { match: /primeira liga/i, path: '/primeira-liga-predictions', label: 'Primeira Liga Predictions' },
  { match: /libertadores/i, path: '/copa-libertadores-predictions', label: 'Copa Libertadores Predictions' },
  { match: /saudi/i, path: '/saudi-pro-league-predictions', label: 'Saudi Pro League Predictions' },
  { match: /fa cup/i, path: '/fa-cup-predictions', label: 'FA Cup Predictions' },
  { match: /super lig|turkish/i, path: '/turkish-super-lig-predictions', label: 'Turkish Super Lig Predictions' },
  { match: /jupiler|belgian/i, path: '/belgian-pro-league-predictions', label: 'Belgian Pro League Predictions' },
  { match: /argentin/i, path: '/argentina-primera-predictions', label: 'Argentina Primera Predictions' },
  { match: /greek/i, path: '/greek-super-league-predictions', label: 'Greek Super League Predictions' },
  { match: /liga mx/i, path: '/liga-mx-predictions', label: 'Liga MX Predictions' },
  { match: /\bmls\b|major league soccer/i, path: '/mls-predictions', label: 'MLS Predictions' },
  { match: /j1|j-league|japan/i, path: '/j-league-predictions', label: 'J1 League Predictions' },
  { match: /k league|korea/i, path: '/k-league-predictions', label: 'K League 1 Predictions' },
  { match: /a-league|australia/i, path: '/australian-a-league-predictions', label: 'Australian A-League Predictions' },
  { match: /world cup/i, path: '/world-cup-predictions', label: 'World Cup 2026 Predictions' },
  { match: /afcon/i, path: '/afcon-predictions', label: 'AFCON Predictions' },
];

export function resolveLeagueHub(leagueName?: string): { path: string; label: string } {
  const clean = String(leagueName || '').trim();
  for (const entry of LEAGUE_HUB_MAP) {
    if (entry.match.test(clean)) {
      return { path: entry.path, label: entry.label };
    }
  }
  return { path: '/best-bets', label: "Today's Top Picks" };
}
