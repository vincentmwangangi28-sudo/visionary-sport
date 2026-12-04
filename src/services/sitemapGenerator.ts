import { getSavedPredictionsList } from './predictionStorage.ts';
import { ELITE_PLAYER_DATABASE, formatPlayerProfileSlug } from '../data/elitePlayers.ts';

export interface SitemapEntry {
  url: string;
  path: string;
  lastModified: string;
  changeFrequency: 'always' | 'hourly' | 'daily' | 'weekly' | 'monthly' | 'yearly' | 'never';
  priority: number;
  category: 'core' | 'league' | 'feature' | 'match' | 'blog' | 'team' | 'info';
  title: string;
  imageUrl?: string;
}

export const BASE_URL = 'https://www.predictpro.guru';

// Blog strategy articles (41 guides with fresh timestamps for Google Discover)
export const BLOG_POSTS_METADATA = [
  { slug: 'world-cup-qualifiers-home-advantage-travel-decay', title: 'World Cup Qualifiers Home Advantage, Altitude & Travel Decay xG Guide', date: '2026-12-03' },
  { slug: 'womens-football-nwsl-liga-f-frauen-bundesliga-xg', title: "Women's Football xG Analytics: NWSL, Liga F & Frauen-Bundesliga Edges", date: '2026-12-03' },
  { slug: 'first-half-second-half-split-poisson-goals-guide', title: 'First-Half vs Second-Half Split Poisson Goals Strategy (42/58 Rule)', date: '2026-12-03' },
  { slug: 'eliminating-correlated-legs-multi-bet-accumulators', title: 'Eliminating Hidden Correlated Legs in Multi-Bet Accumulator Slips', date: '2026-12-03' },
  { slug: 'player-prop-xg-per-90-goalscorer-valuation-guide', title: 'Player Prop xG/90 & Anytime Goalscorer Valuation Guide', date: '2026-12-03' },
  { slug: 'shots-on-target-xg-conversion-props-guide', title: 'Shots on Target Modeling: xG-to-SoT Conversion & Props Guide', date: '2026-12-03' },
  { slug: 'first-half-btts-and-clean-sheet-poisson-guide', title: 'First Half BTTS & Clean Sheet Poisson Strategy Guide', date: '2026-12-03' },
  { slug: 'asian-goal-lines-2-25-and-2-75-variance-math', title: 'Asian Goal Lines 2.25 & 2.75 Split-Staking Math Guide', date: '2026-12-03' },
  { slug: 'womens-football-and-eastern-europe-xg-edges', title: "Women's Super League & Eastern Europe xG Market Edges", date: '2026-12-03' },
  { slug: 'score-draw-and-winning-margin-portfolio-guide', title: 'Score Draw & Winning Margin 2+ Poisson Strategy Guide', date: '2026-12-03' },
  { slug: 'nordic-alpine-summer-leagues-xg-modeling-guide', title: 'Nordic & Alpine League xG Strategy Guide', date: '2026-11-29' },
  { slug: 'win-and-over-2-5-goals-combo-expected-value-math', title: 'Win & Over 2.5 Goals Combo Strategy Math', date: '2026-11-29' },
  { slug: 'away-team-over-1-5-goals-transition-xg-strategy', title: 'Away Team Over 1.5 Goals xG Strategy', date: '2026-11-29' },
  { slug: 'pre-match-vs-post-match-xg-variance-calibration', title: 'Pre-Match vs Post-Match xG Variance Guide', date: '2026-11-29' },
  { slug: 'european-second-division-xg-under-2-5-strategy', title: 'European 2nd Division xG & Under 2.5 Strategy: 2. Bundesliga, Serie B & Ligue 2', date: '2026-11-29' },
  { slug: 'double-chance-and-under-3-5-combo-betting-guide', title: 'Double Chance & Under 3.5 Goals Combo Betting Guide: Modeling 1X/X2 + U3.5', date: '2026-11-29' },
  { slug: 'multigoals-betting-strategy-1-3-2-4-goals', title: 'Multigoals Betting Strategy (1–3 & 2–4 Goals): Poisson Goal-Band Probability Guide', date: '2026-11-29' },
  { slug: 'btts-no-ng-clean-sheet-predictions-guide', title: 'BTTS No (NG) & Clean Sheet Predictions: Modeling Defensive xGA Suppression', date: '2026-11-29' },
  { slug: 'under-3-5-and-over-1-5-safe-accumulator-guide', title: 'Under 3.5 vs Over 1.5 Goals: Low-Variance Accumulator Construction Guide', date: '2026-11-29' },
  { slug: 'xpts-expected-points-regression-betting-guide', title: 'Expected Points (xPTS) Regression Guide: Spotting Unlucky Football Value Bets', date: '2026-11-29' },
  { slug: 'universal-bet-code-converter-sportybet-1xbet-bet9ja', title: 'Universal Football Booking Code Converter: Translate SportyBet, 1xBet, Bet9ja & Betway Slips', date: '2026-11-29' },
  { slug: 'bivariate-poisson-dixon-coles-score-matrix-guide', title: 'Bivariate Poisson & Dixon-Coles 6×6 Score Matrix: Calculating True Football Probabilities', date: '2026-11-29' },
  { slug: '2-score-correct-score-dutching-strategy', title: '2-Score Correct Score Dutching Strategy: Equal-Profit Staking for Football Scorelines', date: '2026-11-29' },
  { slug: 'referee-cards-corners-prop-modeling', title: 'Referee Card Strictness & Wing Attack Width: Quantitative Modeling for Corners & Bookings', date: '2026-11-29' },
  { slug: 'how-to-read-football-predictions', title: 'How to Read AI Football Predictions Like a Pro', date: '2026-11-29' },
  { slug: 'expected-goals-xg-betting-model-explained', title: 'Expected Goals (xG) & xGA Football Betting Model Explained: How to Beat Bookmaker Lines', date: '2026-11-29' },
  { slug: 'halftime-fulltime-ht-ft-predictions-strategy', title: 'Half-Time / Full-Time (HT/FT) Football Predictions: Mathematical Turnaround & Draw-Win Strategy', date: '2026-11-29' },
  { slug: 'value-betting-explained', title: 'Value Betting in Football: A Complete +EV Guide', date: '2026-11-29' },
  { slug: 'asian-handicap-betting-explained', title: 'Asian Handicap Betting Explained: -0.5, -0.75 & -1.5 Goal Lines', date: '2026-11-29' },
  { slug: 'draw-no-bet-vs-double-chance-strategy', title: 'Draw No Bet (DNB) vs Double Chance (1X/X2): Mathematical ROI Guide', date: '2026-11-29' },
  { slug: 'closing-line-value-clv-dropping-odds', title: 'Closing Line Value (CLV) & Dropping Odds: How to Beat Sharp Steam', date: '2026-11-29' },
  { slug: 'bankroll-management-football', title: 'Bankroll Management & Kelly Criterion for Football Bettors', date: '2026-11-29' },
  { slug: 'premier-league-prediction-guide-2026', title: 'Premier League 2026/27 AI Prediction & xG Guide', date: '2026-11-29' },
  { slug: 'champions-league-group-stage-tips', title: 'Champions League 36-Team Swiss Phase: How to Bet Smart', date: '2026-11-29' },
  { slug: 'btts-over-under-strategy', title: 'BTTS and Over/Under 2.5: The Poisson Stats Behind Goal Markets', date: '2026-11-29' },
  { slug: 'kpl-betting-guide-kenya', title: 'Kenya Premier League (FKF) Betting Guide 2026/27', date: '2026-11-29' },
  { slug: 'accumulator-building-strategy', title: 'How to Build a Winning Football Accumulator: The 5-Fold Formula', date: '2026-11-29' },
  { slug: 'correct-score-prediction-tips', title: 'Correct Score Betting: How Poisson Matrices Predict Exact Scorelines', date: '2026-11-29' },
  { slug: 'sportpesa-mega-jackpot-prediction-17-games', title: 'SportPesa Mega Jackpot Prediction: How to Win 17 Games Using AI', date: '2026-11-29' },
  { slug: 'us-soccer-betting-guide-mls-odds', title: 'US Soccer & MLS Betting Guide: Moneyline, Spreads & AI Picks', date: '2026-11-29' },
];

export const CLUB_ANALYTICS_HUBS = [
  { slug: 'arsenal', name: 'Arsenal', league: 'Premier League' },
  { slug: 'manchester-city', name: 'Manchester City', league: 'Premier League' },
  { slug: 'liverpool', name: 'Liverpool', league: 'Premier League' },
  { slug: 'chelsea', name: 'Chelsea', league: 'Premier League' },
  { slug: 'manchester-united', name: 'Manchester United', league: 'Premier League' },
  { slug: 'tottenham', name: 'Tottenham Hotspur', league: 'Premier League' },
  { slug: 'newcastle-united', name: 'Newcastle United', league: 'Premier League' },
  { slug: 'aston-villa', name: 'Aston Villa', league: 'Premier League' },
  { slug: 'real-madrid', name: 'Real Madrid', league: 'La Liga' },
  { slug: 'barcelona', name: 'Barcelona', league: 'La Liga' },
  { slug: 'atletico-madrid', name: 'Atletico Madrid', league: 'La Liga' },
  { slug: 'bayern-munich', name: 'Bayern Munich', league: 'Bundesliga' },
  { slug: 'borussia-dortmund', name: 'Borussia Dortmund', league: 'Bundesliga' },
  { slug: 'bayer-leverkusen', name: 'Bayer Leverkusen', league: 'Bundesliga' },
  { slug: 'inter-milan', name: 'Inter Milan', league: 'Serie A' },
  { slug: 'ac-milan', name: 'AC Milan', league: 'Serie A' },
  { slug: 'juventus', name: 'Juventus', league: 'Serie A' },
  { slug: 'napoli', name: 'Napoli', league: 'Serie A' },
  { slug: 'psg', name: 'Paris Saint-Germain (PSG)', league: 'Ligue 1' },
  { slug: 'benfica', name: 'Benfica', league: 'Primeira Liga' },
  { slug: 'sporting-cp', name: 'Sporting CP', league: 'Primeira Liga' },
  { slug: 'fc-porto', name: 'FC Porto', league: 'Primeira Liga' },
  { slug: 'ajax', name: 'Ajax', league: 'Eredivisie' },
  { slug: 'psv-eindhoven', name: 'PSV Eindhoven', league: 'Eredivisie' },
  { slug: 'feyenoord', name: 'Feyenoord', league: 'Eredivisie' },
  { slug: 'galatasaray', name: 'Galatasaray', league: 'Turkish Super Lig' },
  { slug: 'fenerbahce', name: 'Fenerbahce', league: 'Turkish Super Lig' },
  { slug: 'celtic', name: 'Celtic', league: 'Scottish Premiership' },
  { slug: 'rangers', name: 'Rangers', league: 'Scottish Premiership' },
  { slug: 'al-hilal', name: 'Al-Hilal', league: 'Saudi Pro League' },
  { slug: 'al-nassr', name: 'Al-Nassr', league: 'Saudi Pro League' },
  { slug: 'inter-miami', name: 'Inter Miami CF', league: 'Major League Soccer' },
  { slug: 'al-ahly', name: 'Al Ahly SC', league: 'CAF Champions League' },
  { slug: 'mamelodi-sundowns', name: 'Mamelodi Sundowns', league: 'South Africa PSL' },
  { slug: 'orlando-pirates', name: 'Orlando Pirates', league: 'South Africa PSL' },
  { slug: 'gor-mahia', name: 'Gor Mahia FC', league: 'Kenya Premier League' },
  { slug: 'simba-sc', name: 'Simba SC', league: 'Tanzania NBC Premier League' },
  { slug: 'young-africans', name: 'Young Africans SC (Yanga)', league: 'Tanzania NBC Premier League' },
  { slug: 'raja-casablanca', name: 'Raja Casablanca', league: 'Morocco Botola Pro' },
  { slug: 'kaizer-chiefs', name: 'Kaizer Chiefs', league: 'South Africa PSL' },
  { slug: 'enyimba', name: 'Enyimba FC', league: 'Nigeria NPFL' },
  { slug: 'rb-leipzig', name: 'RB Leipzig', league: 'Bundesliga' },
  { slug: 'vfb-stuttgart', name: 'VfB Stuttgart', league: 'Bundesliga' },
  { slug: 'eintracht-frankfurt', name: 'Eintracht Frankfurt', league: 'Bundesliga' },
  { slug: 'athletic-bilbao', name: 'Athletic Club', league: 'La Liga' },
  { slug: 'real-sociedad', name: 'Real Sociedad', league: 'La Liga' },
  { slug: 'villarreal', name: 'Villarreal', league: 'La Liga' },
  { slug: 'atalanta', name: 'Atalanta', league: 'Serie A' },
  { slug: 'as-roma', name: 'AS Roma', league: 'Serie A' },
  { slug: 'lazio', name: 'SS Lazio', league: 'Serie A' },
  { slug: 'marseille', name: 'Olympique de Marseille', league: 'Ligue 1' },
  { slug: 'as-monaco', name: 'AS Monaco', league: 'Ligue 1' },
  { slug: 'lyon', name: 'Olympique Lyonnais', league: 'Ligue 1' },
  { slug: 'lille', name: 'LOSC Lille', league: 'Ligue 1' },
  { slug: 'flamengo', name: 'Flamengo', league: 'Brazilian Serie A' },
  { slug: 'palmeiras', name: 'Palmeiras', league: 'Brazilian Serie A' },
  { slug: 'boca-juniors', name: 'Boca Juniors', league: 'Argentine Liga Profesional' },
  { slug: 'river-plate', name: 'River Plate', league: 'Argentine Liga Profesional' },
  { slug: 'club-america', name: 'Club América', league: 'Liga MX' },
  { slug: 'rb-salzburg', name: 'Red Bull Salzburg', league: 'Austrian Bundesliga' },
  { slug: 'sturm-graz', name: 'SK Sturm Graz', league: 'Austrian Bundesliga' },
  { slug: 'young-boys', name: 'BSC Young Boys', league: 'Swiss Super League' },
  { slug: 'fc-basel', name: 'FC Basel', league: 'Swiss Super League' },
  { slug: 'fc-copenhagen', name: 'FC Copenhagen', league: 'Danish Superliga' },
  { slug: 'fc-midtjylland', name: 'FC Midtjylland', league: 'Danish Superliga' },
  { slug: 'bodo-glimt', name: 'Bodø/Glimt', league: 'Norwegian Eliteserien' },
  { slug: 'malmo-ff', name: 'Malmö FF', league: 'Swedish Allsvenskan' },
  { slug: 'lech-poznan', name: 'Lech Poznań', league: 'Polish Ekstraklasa' },
  { slug: 'rakow-czestochowa', name: 'Raków Częstochowa', league: 'Polish Ekstraklasa' },
  { slug: 'legia-warsaw', name: 'Legia Warsaw', league: 'Polish Ekstraklasa' },
  { slug: 'jagiellonia-bialystok', name: 'Jagiellonia Białystok', league: 'Polish Ekstraklasa' },
  { slug: 'slavia-prague', name: 'Slavia Prague', league: 'Czech First League' },
  { slug: 'sparta-prague', name: 'Sparta Prague', league: 'Czech First League' },
  { slug: 'viktoria-plzen', name: 'Viktoria Plzeň', league: 'Czech First League' },
  { slug: 'banik-ostrava', name: 'Baník Ostrava', league: 'Czech First League' },
  { slug: 'dinamo-zagreb', name: 'Dinamo Zagreb', league: 'Croatian HNL' },
  { slug: 'hajduk-split', name: 'Hajduk Split', league: 'Croatian HNL' },
  { slug: 'hnk-rijeka', name: 'HNK Rijeka', league: 'Croatian HNL' },
  { slug: 'nk-osijek', name: 'NK Osijek', league: 'Croatian HNL' },
  { slug: 'atletico-nacional', name: 'Atlético Nacional', league: 'Colombian Primera A' },
  { slug: 'millonarios', name: 'Millonarios FC', league: 'Colombian Primera A' },
  { slug: 'america-de-cali', name: 'América de Cali', league: 'Colombian Primera A' },
  { slug: 'junior-fc', name: 'Junior Barranquilla', league: 'Colombian Primera A' },
  { slug: 'colo-colo', name: 'Colo-Colo', league: 'Chilean Primera División' },
  { slug: 'universidad-de-chile', name: 'Universidad de Chile', league: 'Chilean Primera División' },
  { slug: 'universidad-catolica', name: 'Universidad Católica', league: 'Chilean Primera División' },
  { slug: 'shanghai-port', name: 'Shanghai Port', league: 'Chinese Super League' },
  { slug: 'shanghai-shenhua', name: 'Shanghai Shenhua', league: 'Chinese Super League' },
  { slug: 'shandong-taishan', name: 'Shandong Taishan', league: 'Chinese Super League' },
  { slug: 'beijing-guoan', name: 'Beijing Guoan', league: 'Chinese Super League' },
  { slug: 'mohun-bagan-sg', name: 'Mohun Bagan SG', league: 'Indian Super League' },
  { slug: 'mumbai-city-fc', name: 'Mumbai City FC', league: 'Indian Super League' },
  { slug: 'fc-goa', name: 'FC Goa', league: 'Indian Super League' },
  { slug: 'kerala-blasters', name: 'Kerala Blasters', league: 'Indian Super League' },
  { slug: 'chelsea-women', name: 'Chelsea Women', league: "Women's Super League" },
  { slug: 'arsenal-women', name: 'Arsenal Women', league: "Women's Super League" },
  { slug: 'man-city-women', name: 'Man City Women', league: "Women's Super League" },
  { slug: 'man-united-women', name: 'Man Utd Women', league: "Women's Super League" },
  { slug: 'barcelona-femeni', name: 'Barcelona Femení', league: "UEFA Women's Champions League" },
  { slug: 'lyon-feminin', name: 'Lyon Féminin', league: "UEFA Women's Champions League" },
  { slug: 'wolfsburg-women', name: 'VfL Wolfsburg Women', league: "UEFA Women's Champions League" },
  { slug: 'monterrey', name: 'CF Monterrey', league: 'CONCACAF Champions Cup' },
  { slug: 'tigres-uanl', name: 'Tigres UANL', league: 'CONCACAF Champions Cup' },
  { slug: 'columbus-crew', name: 'Columbus Crew', league: 'MLS' },
  { slug: 'lafc', name: 'Los Angeles FC', league: 'MLS' },
  { slug: 'botafogo', name: 'Botafogo', league: 'Brazilian Série A' },
  { slug: 'olympiacos', name: 'Olympiacos', league: 'Greek Super League' },
];

export const CANONICAL_DERBY_H2H_SLUGS = [
  { slug: 'north-london-derby-arsenal-vs-tottenham', title: 'North London Derby: Arsenal vs Tottenham H2H & xG Stats' },
  { slug: 'el-clasico-real-madrid-vs-barcelona', title: 'El Clásico: Real Madrid vs Barcelona H2H & xG Stats' },
  { slug: 'manchester-derby-man-city-vs-man-united', title: 'Manchester Derby: Man City vs Man United H2H & xG' },
  { slug: 'der-klassiker-bayern-vs-dortmund', title: 'Der Klassiker: Bayern Munich vs Dortmund H2H & xG' },
  { slug: 'derby-della-madonnina-inter-vs-ac-milan', title: 'Derby della Madonnina: Inter vs AC Milan H2H & xG' },
  { slug: 'old-firm-celtic-vs-rangers', title: 'Old Firm Derby: Celtic vs Rangers H2H & xG Stats' },
  { slug: 'le-classique-psg-vs-marseille', title: 'Le Classique: PSG vs Marseille H2H & xG Stats' },
  { slug: 'superclasico-river-plate-vs-boca-juniors', title: 'Superclásico: River Plate vs Boca Juniors H2H & xG' },
  { slug: 'mashemeji-derby-gor-mahia-vs-afc-leopards', title: 'Mashemeji Derby: Gor Mahia vs AFC Leopards H2H & xG' },
  { slug: 'el-trafico-la-galaxy-vs-lafc', title: 'El Tráfico: LA Galaxy vs LAFC H2H & xG Stats' },
  { slug: 'eternal-derby-dinamo-zagreb-vs-hajduk-split', title: 'Eternal Derby: Dinamo Zagreb vs Hajduk Split H2H' },
  { slug: 'prague-derby-slavia-vs-sparta', title: 'Prague Derby: Slavia Prague vs Sparta Prague H2H' },
  { slug: 'wsl-london-derby-chelsea-women-vs-arsenal-women', title: 'WSL London Derby: Chelsea Women vs Arsenal Women H2H' },
];

export const CANONICAL_MATCH_SLUG_REDIRECTS: Record<string, string> = {
  'man-utd-vs-arsenal': 'arsenal-vs-chelsea',
  'man-city-vs-liverpool': 'liverpool-vs-manchester-city',
  'barca-vs-real-madrid': 'real-madrid-vs-barcelona',
  'manchester-united-vs-tottenham-hotspur': 'manchester-united-vs-tottenham',
  'young-africans-vs-simba-sc': 'simba-sc-vs-young-africans',
  'newcastle-united-vs-aston-villa': 'arsenal-vs-chelsea',
  'ajax-vs-psv-eindhoven': 'ajax-vs-feyenoord',
  'benfica-vs-porto': 'benfica-vs-sporting-cp',
  'inter-miami-vs-la-galaxy': 'inter-miami-vs-new-york-red-bulls',
};

export function canonicalizeMatchSlug(rawSlug: string): string {
  const cleaned = String(rawSlug || '')
    .toLowerCase()
    .replace(/^\/predict\//, '')
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/(^-|-$)/g, '');
  return CANONICAL_MATCH_SLUG_REDIRECTS[cleaned] || cleaned;
}

/**
 * Generate canonical match prediction slugs from team names and date
 */
export function formatMatchSlug(homeTeam: string, awayTeam: string, _matchDate?: string): string {
  const sanitize = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
  return canonicalizeMatchSlug(`${sanitize(homeTeam)}-vs-${sanitize(awayTeam)}`);
}

/**
 * Generates the complete, structured list of sitemap entries
 */
export function getAllSitemapEntries(baseUrl: string = BASE_URL): SitemapEntry[] {
  const today = new Date().toISOString().split('T')[0];
  const entries: SitemapEntry[] = [];

  // 1. Core & Landing
  entries.push({
    url: `${baseUrl}/`,
    path: '/',
    lastModified: today,
    changeFrequency: 'always',
    priority: 1.0,
    category: 'core',
    title: 'PredictPro - AI Football Predictions, Expected Goals (xG) & Live Match Intelligence',
    imageUrl: `${baseUrl}/og-image.jpg`,
  });

  // 2. League Prediction Hubs
  const leagueHubs: Array<{ path: string; title: string; priority: number }> = [
    { path: '/premier-league-predictions', title: 'Premier League Predictions & AI Expected Goals (xG) Forecasts', priority: 0.95 },
    { path: '/champions-league-predictions', title: 'UEFA Champions League Predictions & 36-Team Swiss Phase Odds', priority: 0.95 },
    { path: '/europa-league-predictions', title: 'UEFA Europa League Predictions & Knockout AI Odds', priority: 0.95 },
    { path: '/conference-league-predictions', title: 'UEFA Conference League Predictions & Match Previews', priority: 0.95 },
    { path: '/la-liga-predictions', title: 'La Liga AI Predictions, xG Tables & Match Previews', priority: 0.95 },
    { path: '/bundesliga-predictions', title: 'Bundesliga Predictions, Over 2.5 Goals & Form Analysis', priority: 0.95 },
    { path: '/serie-a-predictions', title: 'Serie A Predictions, Defensive xGA & Tactical Insights', priority: 0.95 },
    { path: '/ligue-1-predictions', title: 'French Ligue 1 AI Predictions: PSG, Marseille & xG Odds', priority: 0.95 },
    { path: '/championship-predictions', title: 'English Championship Predictions & 46-Round xG Forecasts', priority: 0.95 },
    { path: '/efl-league-one-predictions', title: 'English EFL League One Predictions & Expected Goals (xG) Tips', priority: 0.90 },
    { path: '/laliga-2-predictions', title: 'Spanish LaLiga 2 (Segunda División) Predictions & xG Odds', priority: 0.90 },
    { path: '/copa-del-rey-predictions', title: 'Spanish Copa del Rey Knockout Predictions & Cup Odds', priority: 0.90 },
    { path: '/dfb-pokal-predictions', title: 'German DFB-Pokal Cup Predictions & Over 2.5 Goal Forecasts', priority: 0.90 },
    { path: '/coppa-italia-predictions', title: 'Italian Coppa Italia Knockout Predictions & Draw No Bet Tips', priority: 0.90 },
    { path: '/afc-champions-league-predictions', title: 'AFC Champions League Elite Predictions: Al-Hilal, Al-Nassr & Asia xG', priority: 0.90 },
    { path: '/eredivisie-predictions', title: 'Dutch Eredivisie AI Predictions: Ajax, PSV, Feyenoord & xG', priority: 0.95 },
    { path: '/primeira-liga-predictions', title: 'Portuguese Primeira Liga Predictions: Benfica, Sporting CP & Porto', priority: 0.95 },
    { path: '/copa-libertadores-predictions', title: 'Copa Libertadores AI Predictions: South American Altitude & xG', priority: 0.95 },
    { path: '/saudi-pro-league-predictions', title: 'Saudi Pro League Predictions Today: Al-Hilal, Al-Nassr & SPL xG', priority: 0.95 },
    { path: '/brazilian-serie-a-predictions', title: 'Brazilian Serie A Predictions Today: Brasileirão AI Forecasts', priority: 0.95 },
    { path: '/scottish-premiership-predictions', title: 'Scottish Premiership Predictions Today: Celtic, Rangers & SPFL', priority: 0.95 },
    { path: '/fa-cup-predictions', title: 'FA Cup Predictions Today: English Knockout Cup Ties', priority: 0.95 },
    { path: '/carabao-cup-predictions', title: 'Carabao Cup Predictions Today: EFL Cup Ties & xG', priority: 0.90 },
    { path: '/coupe-de-france-predictions', title: 'Coupe de France Predictions Today: French Knockout Cup Odds', priority: 0.90 },
    { path: '/copa-sudamericana-predictions', title: 'Copa Sudamericana Predictions Today: CONMEBOL xG & Odds', priority: 0.90 },
    { path: '/austrian-bundesliga-predictions', title: 'Austrian Bundesliga Predictions Today: Salzburg, Sturm Graz & Rapid', priority: 0.90 },
    { path: '/swiss-super-league-predictions', title: 'Swiss Super League Predictions Today: Young Boys, Basel & Lugano', priority: 0.90 },
    { path: '/danish-superliga-predictions', title: 'Danish Superliga Predictions Today: FC Copenhagen & Midtjylland', priority: 0.90 },
    { path: '/norwegian-eliteserien-predictions', title: 'Norwegian Eliteserien Predictions Today: Bodo/Glimt & Molde xG', priority: 0.90 },
    { path: '/swedish-allsvenskan-predictions', title: 'Swedish Allsvenskan Predictions Today: Malmo FF, AIK & Hammarby', priority: 0.90 },
    { path: '/turkish-super-lig-predictions', title: 'Turkish Süper Lig Predictions Today: Galatasaray & Fenerbahçe', priority: 0.95 },
    { path: '/belgian-pro-league-predictions', title: 'Belgian Pro League Predictions Today: Jupiler League AI Models', priority: 0.90 },
    { path: '/argentina-primera-predictions', title: 'Argentina Primera División Predictions: Liga Profesional xG', priority: 0.90 },
    { path: '/greek-super-league-predictions', title: 'Greek Super League Predictions: Olympiacos, PAOK, AEK & Panathinaikos', priority: 0.90 },
    { path: '/liga-mx-predictions', title: 'Liga MX Predictions Today: Club América, Monterrey & Clausura/Apertura', priority: 0.95 },
    { path: '/mls-predictions', title: 'MLS Predictions Today: Inter Miami, LAFC & Major League Soccer xG', priority: 0.95 },
    { path: '/south-africa-psl-predictions', title: 'South Africa PSL Predictions Today: Betway Premiership AI Stats', priority: 0.95 },
    { path: '/nigerian-npfl-predictions', title: 'Nigeria NPFL Predictions Today: Enyimba, Remo Stars & Rangers', priority: 0.95 },
    { path: '/egyptian-premier-league-predictions', title: 'Egyptian Premier League Predictions Today: Al Ahly & Zamalek', priority: 0.95 },
    { path: '/tanzania-premier-league-predictions', title: 'Tanzania NBC Premier League Predictions: Simba SC, Yanga & Azam Tips', priority: 0.95 },
    { path: '/ghana-premier-league-predictions', title: 'Ghana Premier League Predictions Today: Asante Kotoko & Hearts of Oak', priority: 0.95 },
    { path: '/morocco-botola-pro-predictions', title: 'Morocco Botola Pro Predictions Today: Raja, Wydad & AS FAR Tips', priority: 0.95 },
    { path: '/caf-champions-league-predictions', title: 'CAF Champions League Predictions Today: Al Ahly, Sundowns & Esperance', priority: 0.95 },
    { path: '/uganda-premier-league-predictions', title: 'Uganda Premier League Predictions Today: Vipers SC, KCCA & SC Villa', priority: 0.90 },
    { path: '/j-league-predictions', title: 'Japan J1 League Predictions Today: Early Kickoff xG & Corners', priority: 0.90 },
    { path: '/k-league-predictions', title: 'South Korea K League 1 Predictions Today: Ulsan HD, Jeonbuk & FC Seoul', priority: 0.90 },
    { path: '/australian-a-league-predictions', title: 'Australian A-League Predictions Today: Over 2.5 Goals & Corners', priority: 0.90 },
    { path: '/world-cup-predictions', title: 'FIFA World Cup 2026 Predictions & Continental Qualifying Models', priority: 0.90 },
    { path: '/afcon-predictions', title: 'AFCON Predictions & CAF Champions League Football Analytics', priority: 0.90 },
    { path: '/kpl-predictions', title: 'FKF Kenya Premier League Predictions & East African Football Hub', priority: 0.90 },
    { path: '/jackpot-predictions', title: '17-Game Mega Jackpot & Grand Jackpot AI Probability Combinations', priority: 0.95 },
    { path: '/midweek-jackpot-predictions', title: 'Midweek Jackpot Predictions Today: 13 & 15 Game Statistical Splits', priority: 0.95 },
    { path: '/us-soccer-predictions', title: 'US Soccer Picks, MLS Moneyline & Concacaf Champions Cup Odds', priority: 0.90 },
    { path: '/uefa-nations-league-predictions', title: 'UEFA Nations League Predictions, Elo Ratings & xG Match Models', priority: 0.90 },
    { path: '/2-bundesliga-predictions', title: 'German 2. Bundesliga Predictions, Standings & High-Scoring xG Tips', priority: 0.90 },
    { path: '/serie-b-predictions', title: 'Italian Serie B Predictions, Defensive xGA & Promotion Race xPTS', priority: 0.90 },
    { path: '/ligue-2-predictions', title: 'French Ligue 2 Predictions, Clean Sheet Models & Under 2.5 Tips', priority: 0.90 },
    { path: '/efl-league-two-predictions', title: 'English EFL League Two Predictions, Home Fortress xG & Acca Picks', priority: 0.90 },
    { path: '/ekstraklasa-predictions', title: 'Polish Ekstraklasa Predictions Today: Lech Poznań, Legia & Raków xG', priority: 0.90 },
    { path: '/czech-first-league-predictions', title: 'Czech First League Predictions Today: Slavia Prague & Sparta xG', priority: 0.90 },
    { path: '/croatian-hnl-predictions', title: 'Croatian HNL Predictions Today: Dinamo Zagreb, Hajduk & Rijeka xG', priority: 0.90 },
    { path: '/colombian-primera-a-predictions', title: 'Colombian Primera A Predictions: Atlético Nacional & Millonarios', priority: 0.90 },
    { path: '/chilean-primera-predictions', title: 'Chilean Primera División Predictions: Colo-Colo & Univ. de Chile', priority: 0.90 },
    { path: '/chinese-super-league-predictions', title: 'Chinese Super League Predictions: Shanghai Port, Shenhua & Over 2.5', priority: 0.90 },
    { path: '/indian-super-league-predictions', title: 'Indian Super League (ISL) Predictions: Mohun Bagan & Mumbai City', priority: 0.90 },
    { path: '/womens-super-league-predictions', title: "Women's Super League (WSL) Predictions: Chelsea, Arsenal & Man City", priority: 0.90 },
    { path: '/womens-champions-league-predictions', title: "UEFA Women's Champions League (UWCL) Predictions & xG Odds", priority: 0.90 },
    { path: '/club-world-cup-predictions', title: 'FIFA Club World Cup Predictions Today: Intercontinental Knockout xG', priority: 0.90 },
    { path: '/concacaf-champions-cup-predictions', title: 'CONCACAF Champions Cup Predictions: Liga MX vs MLS xG & Spreads', priority: 0.90 },
    { path: '/uefa-world-cup-qualifiers-predictions', title: 'UEFA World Cup Qualifiers Predictions: European Groups xG & Elo', priority: 0.90 },
    { path: '/conmebol-world-cup-qualifiers-predictions', title: 'CONMEBOL World Cup Qualifiers Predictions: Altitude & xG Models', priority: 0.90 },
    { path: '/caf-world-cup-qualifiers-predictions', title: 'CAF World Cup Qualifiers Predictions: African Group Stage xG', priority: 0.90 },
    { path: '/nwsl-predictions', title: 'NWSL Predictions Today: US Women’s Soccer Parity & xG Models', priority: 0.90 },
    { path: '/frauen-bundesliga-predictions', title: 'Frauen-Bundesliga Predictions: Bayern, Wolfsburg & Over 2.5 xG', priority: 0.90 },
    { path: '/liga-f-predictions', title: 'Spanish Liga F Predictions: Barcelona Femení, Real Madrid & Margins', priority: 0.90 },
    { path: '/eerste-divisie-predictions', title: 'Dutch Eerste Divisie Predictions: High-Scoring Over 2.5 & BTTS xG', priority: 0.90 },
    { path: '/turkish-1-lig-predictions', title: 'Turkish TFF 1. Lig Predictions: Home Edge & Promotion Race xG', priority: 0.90 },
    { path: '/scottish-championship-predictions', title: 'Scottish Championship Predictions: Physical Tempo & BTTS xG Picks', priority: 0.90 },
    { path: '/romanian-liga-1-predictions', title: 'Romanian Liga 1 (SuperLiga) Predictions: Under 2.5 & Clean Sheets', priority: 0.90 },
  ];

  for (const hub of leagueHubs) {
    entries.push({
      url: `${baseUrl}${hub.path}`,
      path: hub.path,
      lastModified: today,
      changeFrequency: 'daily',
      priority: hub.priority,
      category: 'league',
      title: hub.title,
      imageUrl: `${baseUrl}/og-image.jpg`,
    });
  }

  // 3. Feature Tools & Quantitative Markets
  const featurePages: Array<{ path: string; title: string; priority: number; changeFreq: SitemapEntry['changeFrequency'] }> = [
    { path: '/booking-code-converter', title: 'Universal Bet Booking Code Converter: SportyBet, Betika, SportPesa & 1xBet', priority: 0.95, changeFreq: 'daily' },
    { path: '/jackpot-generator', title: '17-Game Mega & Midweek Jackpot Combination Generator (SportPesa, Betika & Mozzart)', priority: 0.95, changeFreq: 'daily' },
    { path: '/in-play-predictions', title: 'Live In-Play Football Predictions, APPM Momentum & Next-Goal Alert Radar', priority: 0.95, changeFreq: 'always' },
    { path: '/set-piece-specialists', title: 'Designated Penalty Takers, Free-Kick Specialists & Corner Aerial Threat Hub', priority: 0.95, changeFreq: 'daily' },
    { path: '/sharp-money-splits', title: 'Sharp Money, Public Betting Splits & Reverse Line Movement (RLM) Scanner', priority: 0.95, changeFreq: 'hourly' },
    { path: '/injury-lineup-impact', title: 'Confirmed Lineups, Key Injury & Suspension xG Impact Analyzer', priority: 0.95, changeFreq: 'daily' },
    { path: '/stadium-altitude-weather', title: 'Stadium Altitude, Weather, Pitch Surface & Travel Fatigue xG Modifier Hub', priority: 0.90, changeFreq: 'daily' },
    { path: '/tactical-mismatch-matrix', title: 'Tactical Style Mismatch, PPDA Press & Coaching DNA Matrix', priority: 0.90, changeFreq: 'daily' },
    { path: '/referee-stats-predictions', title: 'Referee Card Stats, VAR Penalty Rates & Bookings Predictions Today', priority: 0.95, changeFreq: 'daily' },
    { path: '/slip-generator', title: 'Universal Bookmaker Booking Code Converter & Slip Generator (SportyBet, 1xBet, Bet9ja, Betway)', priority: 0.95, changeFreq: 'daily' },
    { path: '/booking-codes', title: 'Daily Football Booking Codes & Multi-Bookmaker Coupon Converter', priority: 0.95, changeFreq: 'daily' },
    { path: '/code-converter', title: 'Free Bet Code Converter: Convert SportyBet, 1xBet, Bet9ja & Betway Codes', priority: 0.95, changeFreq: 'daily' },
    { path: '/teams', title: 'Club Expected Goals (xG) Analytics & Fixture Difficulty Rating (FDR) Hub', priority: 0.95, changeFreq: 'daily' },
    { path: '/today-predictions', title: "Today's Football Predictions: Daily AI Match Forecasts & xG Odds", priority: 0.95, changeFreq: 'hourly' },
    { path: '/sure-win-predictions', title: 'High-Consensus Football Match Forecasts: 88%+ AI Confidence Picks', priority: 0.95, changeFreq: 'daily' },
    { path: '/rollover-bets-predictions', title: 'Rollover Progression Tracker: 7-Day 1.50 & 2.00 Odds Statistical Matrix', priority: 0.95, changeFreq: 'daily' },
    { path: '/daily-2-odds-predictions', title: 'Daily 2.00, 3.00 & 5.00 Combined Odds Statistical Slips', priority: 0.95, changeFreq: 'daily' },
    { path: '/2-odds-predictions', title: 'Daily 2.00+ Combined Odds Low-Variance Double Selections', priority: 0.90, changeFreq: 'daily' },
    { path: '/5-odds-predictions', title: 'Daily 5.00 & 10.00 Combined Odds Multi-Match Accumulator Slips', priority: 0.90, changeFreq: 'daily' },
    { path: '/bet-builder-predictions', title: 'Same-Game Parlay (SGP) & Bet Builder Correlated Match Models', priority: 0.90, changeFreq: 'daily' },
    { path: '/tomorrow-predictions', title: "Tomorrow's Football Predictions: Early Opening Line & xG Forecasts", priority: 0.95, changeFreq: 'daily' },
    { path: '/weekend-predictions', title: 'Weekend Football Predictions: Saturday & Sunday European & Global Slate', priority: 0.95, changeFreq: 'daily' },
    { path: '/first-half-goals-predictions', title: 'Over 0.5 First Half Goals (1H xG) Statistical Predictions Today', priority: 0.90, changeFreq: 'daily' },
    { path: '/second-half-goals-predictions', title: 'Second Half Goals Predictions Today: 2H Over 1.5 & Late Momentum', priority: 0.90, changeFreq: 'daily' },
    { path: '/both-halves-predictions', title: 'Score in Both Halves & Win Both Halves Probability Models Today', priority: 0.90, changeFreq: 'daily' },
    { path: '/under-2-5-goals-predictions', title: 'Under 2.5 Goals Predictions Today: Low-Scoring Defensive xGA Models', priority: 0.90, changeFreq: 'daily' },
    { path: '/under-3-5-goals-predictions', title: 'Under 3.5 Goals Predictions Today: Low-Variance 88%+ Safety Slate', priority: 0.90, changeFreq: 'daily' },
    { path: '/over-3-5-goals-predictions', title: 'Over 3.5 Goals Predictions Today: High-Event 4+ Goal Poisson Picks', priority: 0.90, changeFreq: 'daily' },
    { path: '/multigoals-predictions', title: 'Multigoals Predictions Today (1-3, 2-4, 2-5): Goal Band Poisson Slips', priority: 0.90, changeFreq: 'daily' },
    { path: '/btts-no-predictions', title: 'BTTS No (NG) & Clean Sheet Predictions Today: Defensive xGA Locks', priority: 0.90, changeFreq: 'daily' },
    { path: '/both-teams-to-score-and-win-predictions', title: 'BTTS & Win Predictions Today: Correlated Match Winner + Goal Markets', priority: 0.90, changeFreq: 'daily' },
    { path: '/win-and-over-1-5-predictions', title: 'Win & Over 1.5 Goals Combo Predictions Today: Match Winner + 2+ Goals', priority: 0.90, changeFreq: 'daily' },
    { path: '/over-0-5-goals-predictions', title: 'Over 0.5 Goals Predictions Today: 92%+ Acca & Rollover Anchor Picks', priority: 0.90, changeFreq: 'daily' },
    { path: '/double-chance-and-under-3-5-predictions', title: 'Double Chance & Under 3.5 Goals Predictions: 1X/X2 + U3.5 Combo Matrix', priority: 0.90, changeFreq: 'daily' },
    { path: '/home-over-1-5-goals-predictions', title: 'Home Team Over 1.5 Goals Predictions: High-npxG Host Attack Models', priority: 0.90, changeFreq: 'daily' },
    { path: '/win-and-over-2-5-predictions', title: 'Win & Over 2.5 Goals Combo Predictions: 1X2 Winner + 3+ Goals Matrix', priority: 0.90, changeFreq: 'daily' },
    { path: '/away-over-1-5-goals-predictions', title: 'Away Team Over 1.5 Goals Predictions: High-npxG Road Attack Models', priority: 0.90, changeFreq: 'daily' },
    { path: '/double-chance-and-btts-predictions', title: 'Double Chance & BTTS Combo Predictions: 1X/X2 + Both Teams to Score', priority: 0.90, changeFreq: 'daily' },
    { path: '/under-1-5-goals-predictions', title: 'Under 1.5 Goals Predictions Today: Low-Scoring xGA Stalemate Models', priority: 0.90, changeFreq: 'daily' },
    { path: '/shots-on-target-predictions', title: 'Shots on Target (SoT) Predictions Today: Team & Match Tempo xG Props', priority: 0.90, changeFreq: 'daily' },
    { path: '/clean-sheet-predictions', title: 'Clean Sheet Predictions Today: Team Defensive xGA Shutout Models', priority: 0.90, changeFreq: 'daily' },
    { path: '/first-half-btts-predictions', title: 'First Half BTTS Predictions Today: 1H Both Teams to Score Poisson Odds', priority: 0.90, changeFreq: 'daily' },
    { path: '/score-draw-predictions', title: 'Score Draw Predictions Today (1-1 / 2-2): High-Odds BTTS + Draw Picks', priority: 0.90, changeFreq: 'daily' },
    { path: '/winning-margin-predictions', title: 'Winning Margin (2+ Goals) Predictions Today: 1-Goal vs Blowout Splits', priority: 0.90, changeFreq: 'daily' },
    { path: '/asian-goal-lines-predictions', title: 'Asian Goal Lines (2.25 / 2.75) Predictions: Quarter-Ball Total Split Edges', priority: 0.90, changeFreq: 'daily' },
    { path: '/first-half-over-0-5-predictions', title: 'First Half Over 0.5 Goals Predictions: 42% 1H Poisson Lambda Picks', priority: 0.90, changeFreq: 'daily' },
    { path: '/first-half-over-1-5-predictions', title: 'First Half Over 1.5 Goals Predictions: Fast-Start High-Tempo Picks', priority: 0.90, changeFreq: 'daily' },
    { path: '/second-half-over-1-5-predictions', title: 'Second Half Over 1.5 Goals Predictions: 58% Late-Goal Variance Edge', priority: 0.90, changeFreq: 'daily' },
    { path: '/team-over-0-5-goals-predictions', title: 'Team Over 0.5 Goals Predictions: 82%+ Acca & Rollover Scorers', priority: 0.90, changeFreq: 'daily' },
    { path: '/exact-2-3-goals-predictions', title: 'Exact 2–3 Goals Band Predictions: Poisson Total Goal Clusters', priority: 0.90, changeFreq: 'daily' },
    { path: '/win-either-half-predictions', title: 'Win Either Half Predictions Today: Favorite Half-Split Insurance', priority: 0.90, changeFreq: 'daily' },
    { path: '/home-win-predictions', title: 'Home Win (1) Predictions Today: High-xG Home Field Advantage Bankers', priority: 0.90, changeFreq: 'daily' },
    { path: '/away-win-predictions', title: 'Away Win (2) Predictions Today: Road Favorite Transition xG Value', priority: 0.90, changeFreq: 'daily' },
    { path: '/anytime-goalscorer-predictions', title: 'Anytime Goalscorer Predictions Today: Player xG/90 & Shots on Target', priority: 0.90, changeFreq: 'daily' },
    { path: '/asian-handicap-predictions', title: 'Asian Handicap Predictions Today: -0.5, -0.75 & -1.5 Goal Line Models', priority: 0.90, changeFreq: 'daily' },
    { path: '/handicap-1x2-predictions', title: 'European Handicap (-1) Predictions Today: 3-Way Goal Margin Stats', priority: 0.90, changeFreq: 'daily' },
    { path: '/draw-no-bet-predictions', title: 'Draw No Bet Predictions Today (DNB): Draw-Refund Probability Models', priority: 0.90, changeFreq: 'daily' },
    { path: '/win-to-nil-predictions', title: 'Win to Nil & Clean Sheet Predictions Today: Defensive Suppression xGA', priority: 0.90, changeFreq: 'daily' },
    { path: '/best-bets', title: 'Best AI Football Forecasts Today - Top Statistical Consensus Picks', priority: 0.95, changeFreq: 'hourly' },
    { path: '/bet-of-the-day', title: 'Match of the Day: Highest Daily AI Confidence & xG Edge', priority: 0.95, changeFreq: 'daily' },
    { path: '/corners-predictions', title: 'Corner Predictions Today: Over 8.5, 9.5 & 10.5 Wing Attack Width Stats', priority: 0.90, changeFreq: 'daily' },
    { path: '/cards-predictions', title: 'Cards & Bookings Predictions Today: Referee Strictness & Foul Telemetry', priority: 0.90, changeFreq: 'daily' },
    { path: '/over-1-5-goals-predictions', title: 'Over 1.5 Goals Predictions Today: 85%+ Poisson Probability Multi-Legs', priority: 0.90, changeFreq: 'daily' },
    { path: '/over-under-predictions', title: 'Over/Under 2.5 Goals Predictions & Bivariate Poisson Goal Distributions', priority: 0.90, changeFreq: 'daily' },
    { path: '/double-chance-predictions', title: 'Double Chance Predictions Today (1X / X2): High-Stability Coverage', priority: 0.90, changeFreq: 'daily' },
    { path: '/draw-predictions', title: 'Draw Predictions Today (X Forecasts): Dixon-Coles Stalemate Detector', priority: 0.90, changeFreq: 'daily' },
    { path: '/halftime-fulltime-predictions', title: 'HT/FT Predictions Today: Half-Time / Full-Time Turnaround & 1/1 Models', priority: 0.90, changeFreq: 'daily' },
    { path: '/value-bet-calculator', title: 'Value Bet Calculator (+EV): Sports Probability Expected Value Tool', priority: 0.90, changeFreq: 'weekly' },
    { path: '/kelly-criterion-calculator', title: 'Kelly Criterion Calculator: Fractional Bankroll Staking Optimizer', priority: 0.90, changeFreq: 'weekly' },
    { path: '/parlay-calculator', title: 'Parlay & Accumulator Odds Calculator: Multi-Leg Compounding Tool', priority: 0.90, changeFreq: 'weekly' },
    { path: '/system-bet-calculator', title: 'System Bet Calculator: Trixie, Yankee, Patent & Lucky 15 Combinatorics', priority: 0.90, changeFreq: 'weekly' },
    { path: '/dutching-calculator', title: 'Dutching Calculator: Equal-Profit Multi-Outcome & 2-Score Cover Tool', priority: 0.90, changeFreq: 'weekly' },
    { path: '/hedge-bet-calculator', title: 'Hedge Calculator: Lock In Guaranteed Return vs Cash-Out Value', priority: 0.90, changeFreq: 'weekly' },
    { path: '/roi-yield-calculator', title: 'ROI & Yield Calculator: Break-Even Win Rate & CLV Tracker', priority: 0.90, changeFreq: 'weekly' },
    { path: '/arbitrage-calculator', title: 'Arbitrage Calculator: 2-Way & 3-Way Cross-Market Implied Margin Tool', priority: 0.90, changeFreq: 'weekly' },
    { path: '/margin-calculator', title: 'Bookmaker Margin & No-Vig Fair Odds Calculator (Overround Stripper)', priority: 0.90, changeFreq: 'weekly' },
    { path: '/odds-converter', title: 'Odds Converter & Implied Probability Calculator (Decimal, UK, US)', priority: 0.90, changeFreq: 'weekly' },
    { path: '/poisson-calculator', title: '6×6 Bivariate Poisson & Dixon-Coles Score Matrix Simulator', priority: 0.95, changeFreq: 'daily' },
    { path: '/predict', title: 'Interactive AI Match Predictor & Custom Club-vs-Club Simulator', priority: 0.95, changeFreq: 'daily' },
    { path: '/upcoming', title: 'Upcoming Football Fixtures, Kickoff Times & Early xG Projections', priority: 0.95, changeFreq: 'hourly' },
    { path: '/live', title: 'Live Football Scores, In-Play Momentum & Real-Time Match Tracker', priority: 0.95, changeFreq: 'always' },
    { path: '/value-bets', title: 'Positive Expected Value (+EV) Scanner & Fair Odds Discrepancy Hub', priority: 0.90, changeFreq: 'hourly' },
    { path: '/streaks', title: 'Team Winning Streaks, Unbeaten Runs & Over 2.5 / BTTS Trends Radar', priority: 0.85, changeFreq: 'daily' },
    { path: '/h2h', title: 'Head-to-Head (H2H) Club Comparison & Historical Dominance Simulator', priority: 0.85, changeFreq: 'daily' },
    { path: '/standings', title: 'Live Football League Standings, Form Tables & Expected Points (xPTS)', priority: 0.90, changeFreq: 'daily' },
    { path: '/correct-score', title: 'Exact Correct Score Matrix & 2-Score Dutching Cover Predictions', priority: 0.90, changeFreq: 'daily' },
    { path: '/btts', title: 'Both Teams to Score (BTTS) & Goal Expectancy Correlation Hub', priority: 0.90, changeFreq: 'daily' },
    { path: '/accumulator', title: 'Smart Accumulator Builder & 2× High-DPI PNG Coupon Exporter', priority: 0.90, changeFreq: 'daily' },
    { path: '/widgets', title: 'Embeddable Football Analytics Widgets & Live Match Center Feeds', priority: 0.85, changeFreq: 'weekly' },
    { path: '/shop', title: 'PredictPro Open-Access Member Features & Analytics Suite', priority: 0.85, changeFreq: 'weekly' },
    { path: '/statistics', title: 'Global Football Statistics, League Goals per Match & xG Benchmarks', priority: 0.85, changeFreq: 'daily' },
    { path: '/highlights', title: 'Official Football Match Video Highlights & Regional TV Broadcast Guide', priority: 0.85, changeFreq: 'daily' },
    { path: '/players', title: 'Player xG/90, 10.0 Form Ratings & 5-Axis Tactical Radar Comparison', priority: 0.90, changeFreq: 'daily' },
    { path: '/player-props', title: 'Interactive Football Player Prop Simulator: Anytime Goalscorer & Shots on Target', priority: 0.90, changeFreq: 'daily' },
    ...ELITE_PLAYER_DATABASE.map((player) => ({
      path: `/players/${formatPlayerProfileSlug(player.name)}`,
      title: `${player.name} (${player.team}) xG/90 & Goalscorer Prop Simulator`,
      priority: 0.85,
      changeFreq: 'daily' as const,
    })),
    { path: '/insights', title: 'Deep Tactical Match Insights & Quantitative Previews', priority: 0.85, changeFreq: 'daily' },
    { path: '/news', title: 'Breaking Football Injury News, Confirmed Lineups & xG Impact Wire', priority: 0.90, changeFreq: 'hourly' },
    { path: '/tipsters', title: 'Verified Community Analysts & Historical ROI Leaderboard', priority: 0.80, changeFreq: 'daily' },
    { path: '/bankroll', title: 'Bankroll Portfolio Tracker & Fractional Kelly Staking Simulator', priority: 0.80, changeFreq: 'weekly' },
    { path: '/leaderboard', title: 'Global Community Prediction Accuracy Leaderboard', priority: 0.80, changeFreq: 'daily' },
    { path: '/sports', title: 'Multi-Sport Quantitative Models: Basketball, Tennis, NFL & Rugby', priority: 0.75, changeFreq: 'weekly' },
    { path: '/archive', title: 'Permanent Settled Match Prediction Archive & Verified Results Audit', priority: 0.85, changeFreq: 'daily' },
    { path: '/methodology', title: 'PredictPro Bivariate Poisson, Dixon-Coles & Expected Goals Methodology', priority: 0.85, changeFreq: 'monthly' },
    { path: '/about', title: 'About PredictPro - Independent Quantitative Sports Analytics Publication', priority: 0.80, changeFreq: 'monthly' },
    { path: '/blog', title: 'Quantitative Football Strategy Blog, xG Guides & Tactical Analysis', priority: 0.90, changeFreq: 'daily' },
    { path: '/recommendations', title: 'Curated High-Consensus Daily Football Match Recommendations', priority: 0.90, changeFreq: 'daily' },
    { path: '/tournaments', title: 'Global Football Tournaments, Continental Cups & International Slates', priority: 0.85, changeFreq: 'daily' },
    { path: '/dropping-odds', title: 'Dropping Odds Steam Scanner & Implied Probability Surge Tracker', priority: 0.90, changeFreq: 'hourly' },
    { path: '/screener', title: 'Multi-Filter Quantitative Football Match Screener (xG, EV, Streaks)', priority: 0.85, changeFreq: 'daily' },
    { path: '/track-record', title: 'Audited AI Model Track Record, Closing Line Value (CLV) & ROI', priority: 0.85, changeFreq: 'daily' },
    { path: '/responsible-gaming', title: 'Responsible Gaming, 18+ Minor Protection & Informational Disclaimer', priority: 0.75, changeFreq: 'monthly' },
    { path: '/privacy', title: 'Privacy Policy - GDPR, CCPA & Google AdSense Publisher Compliance', priority: 0.75, changeFreq: 'monthly' },
    { path: '/terms', title: 'Terms of Service & Informational Publishing Agreement', priority: 0.75, changeFreq: 'monthly' },
    { path: '/cookies', title: 'Cookie Policy, Google Consent Mode v2 & Ad Personalization Controls', priority: 0.75, changeFreq: 'monthly' },
    { path: '/contact', title: 'Contact Our Editorial & Quantitative Engineering Support Desk', priority: 0.75, changeFreq: 'monthly' },
    { path: '/sitemap', title: 'PredictPro HTML Sitemap, Google Discover Feeds & XML Route Directory', priority: 0.75, changeFreq: 'daily' },
    { path: '/performance', title: 'Real-Time AI Model Accuracy, League Strike Rates & Yield Telemetry', priority: 0.85, changeFreq: 'daily' },
    { path: '/rewards', title: 'Community Prediction Challenges, Badges & Free Member Milestones', priority: 0.80, changeFreq: 'weekly' },
    { path: '/live-multiview', title: 'Live 4-Match Multi-View Command Center & In-Play Scoreboard Grid', priority: 0.90, changeFreq: 'always' },
    { path: '/pro-command-center', title: 'Pro Matchday Command Center: Shot Maps, Referee Cards & SGP Copula Lab', priority: 0.90, changeFreq: 'daily' },
    { path: '/closing-line-value', title: 'Closing Line Value (CLV) & Sharp Steam Scanner', priority: 0.95, changeFreq: 'hourly' },
    { path: '/sgp-builder', title: 'Correlated Same-Game Parlay (SGP) Gaussian Copula Builder', priority: 0.95, changeFreq: 'daily' },
    { path: '/pitch-telemetry', title: '2D Pitch Shot Map, Expected Threat (xT) & Passing Network Hub', priority: 0.90, changeFreq: 'daily' },
    { path: '/xpts-standings', title: 'Expected Points (xPTS) Justice Standings & Regression Table', priority: 0.95, changeFreq: 'daily' },
    { path: '/bracket-simulator', title: 'Interactive Knockout Bracket Tree & Road-to-Final Simulator', priority: 0.90, changeFreq: 'daily' },
    { path: '/in-play-edge', title: "In-Play Momentum & 75'+ Late-Goal Edge Radar", priority: 0.95, changeFreq: 'always' },
    { path: '/social-card-studio', title: 'Social Slip & Win Card 2× High-DPI PNG Generator Studio', priority: 0.85, changeFreq: 'weekly' },
    { path: '/tournament-simulator', title: '10,000-Run Monte Carlo Tournament Group Stage Simulator', priority: 0.90, changeFreq: 'daily' },
    { path: '/bet-tracker', title: 'Personal Bet Tracker, Bankroll Equity Curve & ESPN Auto-Settlement', priority: 0.95, changeFreq: 'daily' },
    { path: '/referrals', title: 'Viral Referral Hub & Free Pro Analytics Tier Unlock', priority: 0.80, changeFreq: 'weekly' },
    { path: '/community-slips', title: 'Community Copy-Bet Feed & Upvoted Multi-Bookmaker Slips', priority: 0.90, changeFreq: 'hourly' },
    { path: '/pick-em-challenge', title: "Daily Free-to-Play 5-Match Pick'em Prediction Challenge", priority: 0.90, changeFreq: 'daily' },
    { path: '/alert-center', title: 'Telegram, WhatsApp & Browser Push Live Alert Command Center', priority: 0.85, changeFreq: 'daily' },
    { path: '/cashout-calculator', title: 'Accumulator Cash-Out & Final-Leg Counter-Hedge Stake Calculator', priority: 0.95, changeFreq: 'weekly' },
    { path: '/arbitrage-finder', title: 'Cross-Bookmaker Implied Probability & Margin Matrix (Proportional Rounding)', priority: 0.95, changeFreq: 'hourly' },
    { path: '/rollover-challenge', title: 'Compound Rollover & Profit-Skim Staking Ladder Simulator', priority: 0.95, changeFreq: 'daily' },
    { path: '/asian-handicap-calculator', title: 'Quarter-Ball Asian Handicap (±0.25, ±0.75) Split-Stake Matrix', priority: 0.95, changeFreq: 'weekly' },
    { path: '/syndicate-pools', title: '17-Game Jackpot Syndicate Pools & Private Mini-Leagues Hub', priority: 0.90, changeFreq: 'daily' },
    { path: '/corner-stats-scanner', title: 'Corner Kick Tempo, Wing Width & Bivariate Poisson Corner Scanner', priority: 0.95, changeFreq: 'daily' },
    { path: '/cash-out-calculator', title: 'Cash-Out Fair Equity vs Bookmaker Haircut Auditor', priority: 0.95, changeFreq: 'weekly' },
    { path: '/referee-stats-scanner', title: 'Referee Discipline, Fouls-per-Tackle & Booking Points Matrix', priority: 0.95, changeFreq: 'daily' },
    { path: '/player-props-lab', title: 'Player Shots on Target (1+ / 2+ SoT) & Anytime Goalscorer Prop Lab', priority: 0.95, changeFreq: 'daily' },
    { path: '/trixie-yankee-calculator', title: 'Trixie, Yankee, Lucky 15, Heinz & System Bet Permutation Simulator', priority: 0.95, changeFreq: 'weekly' },
  ];

  for (const page of featurePages) {
    entries.push({
      url: `${baseUrl}${page.path}`,
      path: page.path,
      lastModified: today,
      changeFrequency: page.changeFreq,
      priority: page.priority,
      category: 'feature',
      title: page.title,
      imageUrl: `${baseUrl}/og-image.jpg`,
    });
  }

  // 4. Club Expected Goals (xG) & Fixture Difficulty Rating (FDR) Hubs (/teams/:teamSlug)
  for (const club of CLUB_ANALYTICS_HUBS) {
    entries.push({
      url: `${baseUrl}/teams/${club.slug}`,
      path: `/teams/${club.slug}`,
      lastModified: today,
      changeFrequency: 'daily',
      priority: 0.85,
      category: 'team',
      title: `${club.name} xG Stats, Form, Fixture Difficulty (FDR) & AI Predictions (${club.league})`,
      imageUrl: `${baseUrl}/og-image.jpg`,
    });
  }

  // 4B. Canonical H2H Derby Pages (/h2h/:derbySlug)
  for (const derby of CANONICAL_DERBY_H2H_SLUGS) {
    entries.push({
      url: `${baseUrl}/h2h/${derby.slug}`,
      path: `/h2h/${derby.slug}`,
      lastModified: today,
      changeFrequency: 'daily',
      priority: 0.85,
      category: 'feature',
      title: derby.title,
      imageUrl: `${baseUrl}/og-image.jpg`,
    });
  }

  // 5. Dynamic Match Prediction Routes
  const seenMatches = new Set<string>();
  const savedMatches = typeof window !== 'undefined' ? getSavedPredictionsList() : [];
  for (const pred of savedMatches) {
    const slug = formatMatchSlug(pred.home_team, pred.away_team, pred.match_date);
    if (!seenMatches.has(slug)) {
      seenMatches.add(slug);
      const matchDateStr = pred.match_date.split('T')[0] || today;
      entries.push({
        url: `${baseUrl}/predict/${slug}`,
        path: `/predict/${slug}`,
        lastModified: matchDateStr,
        changeFrequency: 'daily',
        priority: 0.85,
        category: 'match',
        title: `${pred.home_team} vs ${pred.away_team} Prediction, 6×6 Poisson Matrix & xG Odds (${pred.league})`,
        imageUrl: `${baseUrl}/api/og?home=${encodeURIComponent(pred.home_team)}&away=${encodeURIComponent(pred.away_team)}`,
      });
    }
  }

  // Add flagship global derbies & continental clashes for maximum search & Google Discover reach
  const featuredClubs = [
    { home: 'Arsenal', away: 'Chelsea', league: 'Premier League' },
    { home: 'Liverpool', away: 'Manchester City', league: 'Premier League' },
    { home: 'Real Madrid', away: 'Barcelona', league: 'La Liga' },
    { home: 'Bayern Munich', away: 'Borussia Dortmund', league: 'Bundesliga' },
    { home: 'Inter Milan', away: 'AC Milan', league: 'Serie A' },
    { home: 'Manchester United', away: 'Tottenham', league: 'Premier League' },
    { home: 'PSG', away: 'Marseille', league: 'Ligue 1' },
    { home: 'Gor Mahia', away: 'AFC Leopards', league: 'Kenya Premier League' },
    { home: 'Simba SC', away: 'Young Africans', league: 'Tanzania NBC Premier League' },
    { home: 'Kaizer Chiefs', away: 'Orlando Pirates', league: 'South Africa PSL' },
    { home: 'Mamelodi Sundowns', away: 'Orlando Pirates', league: 'CAF Champions League' },
    { home: 'Enyimba', away: 'Rangers International', league: 'Nigeria NPFL' },
    { home: 'Hearts of Oak', away: 'Asante Kotoko', league: 'Ghana Premier League' },
    { home: 'Al Ahly', away: 'Zamalek', league: 'Egyptian Premier League' },
    { home: 'Wydad AC', away: 'Raja Casablanca', league: 'Botola Pro Morocco' },
    { home: 'TP Mazembe', away: 'AS Vita Club', league: 'DR Congo Linafoot' },
    { home: 'Juventus', away: 'Napoli', league: 'Serie A' },
    { home: 'Atletico Madrid', away: 'Sevilla', league: 'La Liga' },
    { home: 'LA Galaxy', away: 'LAFC', league: 'Major League Soccer' },
    { home: 'Inter Miami', away: 'New York Red Bulls', league: 'Major League Soccer' },
    { home: 'Al-Hilal', away: 'Al-Nassr', league: 'Saudi Pro League' },
    { home: 'Celtic', away: 'Rangers', league: 'Scottish Premiership' },
    { home: 'Galatasaray', away: 'Fenerbahce', league: 'Turkish Super Lig' },
    { home: 'Benfica', away: 'Sporting CP', league: 'Primeira Liga' },
    { home: 'Ajax', away: 'Feyenoord', league: 'Eredivisie' },
    { home: 'Flamengo', away: 'Palmeiras', league: 'Brazilian Serie A' },
    { home: 'Boca Juniors', away: 'River Plate', league: 'Argentina Primera Division' },
    { home: 'Club America', away: 'Guadalajara', league: 'Liga MX' },
  ];

  for (const fixture of featuredClubs) {
    const slug = formatMatchSlug(fixture.home, fixture.away, today);
    if (!seenMatches.has(slug)) {
      seenMatches.add(slug);
      entries.push({
        url: `${baseUrl}/predict/${slug}`,
        path: `/predict/${slug}`,
        lastModified: today,
        changeFrequency: 'daily',
        priority: 0.85,
        category: 'match',
        title: `${fixture.home} vs ${fixture.away} Prediction, xG & Head-to-Head (${fixture.league})`,
        imageUrl: `${baseUrl}/og-image.jpg`,
      });
    }
  }

  // 6. Blog Strategy Articles
  for (const post of BLOG_POSTS_METADATA) {
    entries.push({
      url: `${baseUrl}/blog/${post.slug}`,
      path: `/blog/${post.slug}`,
      lastModified: post.date,
      changeFrequency: 'weekly',
      priority: 0.85,
      category: 'blog',
      title: post.title,
      imageUrl: `${baseUrl}/og-image.jpg`,
    });
  }

  return entries;
}

export const GLOBAL_HREFLANGS = [
  'x-default',
  'en',
  'en-US',
  'en-GB',
  'en-KE',
  'en-NG',
  'en-ZA',
  'en-GH',
  'en-TZ',
  'en-UG',
  'en-ZM',
  'en-ZW',
  'en-RW',
  'en-CM',
  'en-IN',
  'en-CA',
  'en-AU',
  'en-NZ',
  'en-PH',
  'en-SG',
  'en-MY',
  'en-IE',
  'en-AE',
  'es',
  'es-ES',
  'es-MX',
  'es-AR',
  'es-CO',
  'es-CL',
  'es-US',
  'fr',
  'fr-FR',
  'fr-CA',
  'fr-SN',
  'fr-CI',
  'fr-CD',
  'fr-CM',
  'fr-MA',
  'pt',
  'pt-BR',
  'pt-PT',
  'pt-AO',
  'pt-MZ',
  'sw',
  'sw-KE',
  'sw-TZ',
  'de-DE',
  'it-IT',
  'nl-NL',
  'ar',
  'ar-EG',
  'ar-SA',
  'ar-AE',
  'ar-MA',
];

/**
 * Generate XML string complying with the official Sitemaps XML + Google Image Sitemap protocol
 * for Google Search, Google Discover (max-image-preview:large), Bing, and Yandex.
 */
export function generateSitemapXml(baseUrl: string = BASE_URL, filterCategory?: SitemapEntry['category']): string {
  const allEntries = getAllSitemapEntries(baseUrl);
  const entries = filterCategory
    ? allEntries.filter((e) => e.category === filterCategory)
    : allEntries;

  const xmlUrls = entries
    .map((entry) => {
      const links = GLOBAL_HREFLANGS.map((lang) => {
        return `    <xhtml:link rel="alternate" hreflang="${lang}" href="${escapeXml(entry.url)}" />`;
      }).join('\n');

      const imageBlock = entry.imageUrl
        ? `\n    <image:image>\n      <image:loc>${escapeXml(entry.imageUrl)}</image:loc>\n      <image:title>${escapeXml(entry.title)}</image:title>\n    </image:image>`
        : '';

      return `  <url>
    <loc>${escapeXml(entry.url)}</loc>
    <lastmod>${entry.lastModified}</lastmod>
    <changefreq>${entry.changeFrequency}</changefreq>
    <priority>${entry.priority.toFixed(2)}</priority>${imageBlock}
${links}
  </url>`;
    })
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${xmlUrls}
</urlset>`;
}

/**
 * Generates a dedicated Google Discover & Google News Sitemap XML for rapid content feed ingestion
 */
export function generateGoogleDiscoverNewsSitemapXml(baseUrl: string = BASE_URL): string {
  const todayIso = new Date().toISOString();
  const entries = getAllSitemapEntries(baseUrl).filter(
    (e) => e.category === 'blog' || e.category === 'match' || e.category === 'league' || e.priority >= 0.9
  );

  const items = entries
    .map(
      (entry) => `  <url>
    <loc>${escapeXml(entry.url)}</loc>
    <lastmod>${entry.lastModified}</lastmod>
    <changefreq>${entry.changeFrequency}</changefreq>
    <priority>${entry.priority.toFixed(2)}</priority>
    <news:news>
      <news:publication>
        <news:name>PredictPro Quantitative Football Analytics</news:name>
        <news:language>en</news:language>
      </news:publication>
      <news:publication_date>${todayIso}</news:publication_date>
      <news:title>${escapeXml(entry.title)}</news:title>
    </news:news>
    <image:image>
      <image:loc>${escapeXml(entry.imageUrl || `${baseUrl}/og-image.jpg`)}</image:loc>
      <image:title>${escapeXml(entry.title)}</image:title>
    </image:image>
  </url>`
    )
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:news="http://www.google.com/schemas/sitemap-news/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${items}
</urlset>`;
}

/**
 * Generate Sitemap Index XML (sitemap-index.xml) referencing category sub-sitemaps
 */
export function generateSitemapIndexXml(baseUrl: string = BASE_URL): string {
  const today = new Date().toISOString().split('T')[0];
  const subSitemaps = [
    'sitemap.xml',
    'sitemap-core.xml',
    'sitemap-leagues.xml',
    'sitemap-matches.xml',
    'sitemap-blog.xml',
    'sitemap-yandex.xml',
  ];
  const entries = subSitemaps
    .map(
      (file) => `  <sitemap>
    <loc>${escapeXml(`${baseUrl}/${file}`)}</loc>
    <lastmod>${today}</lastmod>
  </sitemap>`
    )
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries}
</sitemapindex>`;
}

function escapeXml(unsafe: string): string {
  return unsafe
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/**
 * Helper to trigger client-side download of the sitemap.xml file
 */
export function downloadSitemapXml(baseUrl: string = BASE_URL, filename: string = 'sitemap.xml') {
  const xml = generateSitemapXml(baseUrl);
  const blob = new Blob([xml], { type: 'application/xml' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * Helper to trigger client-side download of the Google Discover & News Sitemap XML
 */
export function downloadDiscoverSitemapXml(baseUrl: string = BASE_URL) {
  const xml = generateGoogleDiscoverNewsSitemapXml(baseUrl);
  const blob = new Blob([xml], { type: 'application/xml' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'sitemap-discover-news.xml';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * Dynamically crawls active match rows from Supabase (predictions & matches tables)
 * or the server-side /api/sitemap-matches endpoint and returns canonical SitemapEntry[] items.
 */
export async function crawlActiveMatchSlugsFromSupabase(baseUrl: string = BASE_URL): Promise<SitemapEntry[]> {
  const today = new Date().toISOString().split('T')[0];
  const entriesMap = new Map<string, SitemapEntry>();

  // 1. Seed with existing local match entries first
  for (const e of getAllSitemapEntries(baseUrl)) {
    if (e.category === 'match') {
      entriesMap.set(e.path, e);
    }
  }

  // 2. Crawl via /api/sitemap-matches?format=json when running in browser
  if (typeof window !== 'undefined' && typeof fetch === 'function') {
    try {
      const res = await fetch('/api/sitemap-matches?format=json', {
        headers: { Accept: 'application/json' },
      });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data?.matches)) {
          for (const m of data.matches) {
            const slug = canonicalizeMatchSlug(m.slug || formatMatchSlug(m.homeTeam || '', m.awayTeam || ''));
            if (!slug || !slug.includes('-vs-')) continue;
            const path = `/predict/${slug}`;
            const home = m.homeTeam || slug.split('-vs-')[0];
            const away = m.awayTeam || slug.split('-vs-')[1];
            const league = m.league || 'Football';
            entriesMap.set(path, {
              url: `${baseUrl}${path}`,
              path,
              lastModified: (m.kickoff || today).toString().split('T')[0] || today,
              changeFrequency: 'hourly',
              priority: 0.85,
              category: 'match',
              title: `${home} vs ${away} Prediction, 6×6 Poisson Matrix & xG Odds (${league})`,
              imageUrl: `${baseUrl}/api/og?home=${encodeURIComponent(home)}&away=${encodeURIComponent(away)}&league=${encodeURIComponent(league)}`,
            });
          }
        }
      }
    } catch {
      // Fallback to direct Supabase client below
    }
  }

  // 3. Also query Supabase client directly for any real-time predictions/matches rows
  try {
    const { supabase } = await import('../integrations/supabase/client.ts');
    const [{ data: preds }, { data: matches }] = await Promise.all([
      supabase
        .from('predictions')
        .select('home_team, away_team, league, match_date')
        .order('match_date', { ascending: false })
        .limit(150),
      supabase
        .from('matches')
        .select('home_team, away_team, league, match_date')
        .order('match_date', { ascending: false })
        .limit(150),
    ]);

    for (const row of [...(preds || []), ...(matches || [])] as any[]) {
      if (!row?.home_team || !row?.away_team) continue;
      const slug = formatMatchSlug(row.home_team, row.away_team, row.match_date);
      if (!slug || !slug.includes('-vs-')) continue;
      const path = `/predict/${slug}`;
      if (!entriesMap.has(path)) {
        const league = row.league || 'Football';
        entriesMap.set(path, {
          url: `${baseUrl}${path}`,
          path,
          lastModified: String(row.match_date || today).split('T')[0] || today,
          changeFrequency: 'hourly',
          priority: 0.85,
          category: 'match',
          title: `${row.home_team} vs ${row.away_team} Prediction, 6×6 Poisson Matrix & xG Odds (${league})`,
          imageUrl: `${baseUrl}/api/og?home=${encodeURIComponent(row.home_team)}&away=${encodeURIComponent(row.away_team)}&league=${encodeURIComponent(league)}`,
        });
      }
    }
  } catch {
    // Non-blocking fallback
  }

  return Array.from(entriesMap.values());
}

/**
 * Generates the dedicated /sitemap-matches.xml string containing all active match slugs & club hubs
 */
export function generateMatchesSitemapXml(
  baseUrl: string = BASE_URL,
  dynamicMatchEntries?: SitemapEntry[]
): string {
  const allEntries = getAllSitemapEntries(baseUrl);
  const matchMap = new Map<string, SitemapEntry>();

  for (const e of allEntries) {
    if (e.category === 'match' || e.category === 'team') {
      matchMap.set(e.path, e);
    }
  }
  if (Array.isArray(dynamicMatchEntries)) {
    for (const dm of dynamicMatchEntries) {
      matchMap.set(dm.path, dm);
    }
  }

  const entries = Array.from(matchMap.values());
  const xmlUrls = entries
    .map((entry) => {
      const imageBlock = entry.imageUrl
        ? `\n    <image:image>\n      <image:loc>${escapeXml(entry.imageUrl)}</image:loc>\n      <image:title>${escapeXml(entry.title)}</image:title>\n    </image:image>`
        : '';

      return `  <url>
    <loc>${escapeXml(entry.url)}</loc>
    <lastmod>${entry.lastModified}</lastmod>
    <changefreq>${entry.changeFrequency}</changefreq>
    <priority>${entry.priority.toFixed(2)}</priority>
    <xhtml:link rel="alternate" hreflang="x-default" href="${escapeXml(entry.url)}" />
    <xhtml:link rel="alternate" hreflang="en" href="${escapeXml(entry.url)}" />${imageBlock}
  </url>`;
    })
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:xhtml="http://www.w3.org/1999/xhtml"
        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${xmlUrls}
</urlset>`;
}

/**
 * Helper to trigger client-side download of /sitemap-matches.xml
 */
export function downloadMatchesSitemapXml(
  baseUrl: string = BASE_URL,
  dynamicMatchEntries?: SitemapEntry[]
) {
  const xml = generateMatchesSitemapXml(baseUrl, dynamicMatchEntries);
  const blob = new Blob([xml], { type: 'application/xml' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'sitemap-matches.xml';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}



