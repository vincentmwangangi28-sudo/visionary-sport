export interface LeagueHubItem {
  to: string;
  name: string;
  flag: string;
  shortName: string;
}

export const LEAGUE_HUBS: LeagueHubItem[] = [
  { to: '/premier-league-predictions', name: 'Premier League', flag: '🏴󠁧󠁢󠁥󠁮󠁧󠁿', shortName: 'EPL' },
  { to: '/champions-league-predictions', name: 'Champions League', flag: '🏆', shortName: 'UCL' },
  { to: '/europa-league-predictions', name: 'Europa League', flag: '🏆', shortName: 'UEL' },
  { to: '/conference-league-predictions', name: 'Conference League', flag: '🏆', shortName: 'UECL' },
  { to: '/la-liga-predictions', name: 'La Liga', flag: '🇪🇸', shortName: 'La Liga' },
  { to: '/bundesliga-predictions', name: 'Bundesliga', flag: '🇩🇪', shortName: 'Bundesliga' },
  { to: '/serie-a-predictions', name: 'Serie A', flag: '🇮🇹', shortName: 'Serie A' },
  { to: '/ligue-1-predictions', name: 'French Ligue 1', flag: '🇫🇷', shortName: 'Ligue 1' },
  { to: '/championship-predictions', name: 'EFL Championship', flag: '🏴󠁧󠁢󠁥󠁮󠁧󠁿', shortName: 'Championship' },
  { to: '/efl-league-one-predictions', name: 'EFL League One', flag: '🏴󠁧󠁢󠁥󠁮󠁧󠁿', shortName: 'League One' },
  { to: '/efl-league-two-predictions', name: 'EFL League Two', flag: '🏴󠁧󠁢󠁥󠁮󠁧󠁿', shortName: 'League Two' },
  { to: '/laliga-2-predictions', name: 'Spanish LaLiga 2', flag: '🇪🇸', shortName: 'LaLiga 2' },
  { to: '/2-bundesliga-predictions', name: '2. Bundesliga', flag: '🇩🇪', shortName: '2. Bundesliga' },
  { to: '/serie-b-predictions', name: 'Italian Serie B', flag: '🇮🇹', shortName: 'Serie B' },
  { to: '/ligue-2-predictions', name: 'French Ligue 2', flag: '🇫🇷', shortName: 'Ligue 2' },
  { to: '/uefa-nations-league-predictions', name: 'UEFA Nations League', flag: '🇪🇺', shortName: 'Nations League' },
  { to: '/copa-del-rey-predictions', name: 'Copa del Rey', flag: '🏆', shortName: 'Copa del Rey' },
  { to: '/dfb-pokal-predictions', name: 'German DFB-Pokal', flag: '🏆', shortName: 'DFB-Pokal' },
  { to: '/coppa-italia-predictions', name: 'Italian Coppa Italia', flag: '🏆', shortName: 'Coppa Italia' },
  { to: '/afc-champions-league-predictions', name: 'AFC Champions League', flag: '🌏', shortName: 'AFC CL' },
  { to: '/eredivisie-predictions', name: 'Dutch Eredivisie', flag: '🇳🇱', shortName: 'Eredivisie' },
  { to: '/primeira-liga-predictions', name: 'Primeira Liga', flag: '🇵🇹', shortName: 'Portugal' },
  { to: '/copa-libertadores-predictions', name: 'Copa Libertadores', flag: '🏆', shortName: 'Libertadores' },
  { to: '/brazilian-serie-a-predictions', name: 'Brasileirão Série A', flag: '🇧🇷', shortName: 'Brazil Serie A' },
  { to: '/argentina-primera-predictions', name: 'Argentina Primera', flag: '🇦🇷', shortName: 'Argentina' },
  { to: '/saudi-pro-league-predictions', name: 'Saudi Pro League', flag: '🇸🇦', shortName: 'Saudi SPL' },
  { to: '/turkish-super-lig-predictions', name: 'Turkish Süper Lig', flag: '🇹🇷', shortName: 'Süper Lig' },
  { to: '/belgian-pro-league-predictions', name: 'Belgian Pro League', flag: '🇧🇪', shortName: 'Belgium' },
  { to: '/scottish-premiership-predictions', name: 'Scottish Premiership', flag: '🏴󠁧󠁢󠁳󠁣󠁴󠁿', shortName: 'Scotland SPFL' },
  { to: '/greek-super-league-predictions', name: 'Greek Super League', flag: '🇬🇷', shortName: 'Greece' },
  { to: '/liga-mx-predictions', name: 'Mexican Liga MX', flag: '🇲🇽', shortName: 'Liga MX' },
  { to: '/mls-predictions', name: 'Major League Soccer', flag: '🇺🇸', shortName: 'MLS Hub' },
  { to: '/south-africa-psl-predictions', name: 'South Africa PSL', flag: '🇿🇦', shortName: 'SA PSL' },
  { to: '/nigerian-npfl-predictions', name: 'Nigeria NPFL', flag: '🇳🇬', shortName: 'Nigeria NPFL' },
  { to: '/egyptian-premier-league-predictions', name: 'Egypt Premier League', flag: '🇪🇬', shortName: 'Egypt EPL' },
  { to: '/tanzania-premier-league-predictions', name: 'Tanzania NBC League', flag: '🇹🇿', shortName: 'Tanzania' },
  { to: '/ghana-premier-league-predictions', name: 'Ghana Premier League', flag: '🇬🇭', shortName: 'Ghana GPL' },
  { to: '/morocco-botola-pro-predictions', name: 'Morocco Botola Pro', flag: '🇲🇦', shortName: 'Botola Pro' },
  { to: '/uganda-premier-league-predictions', name: 'Uganda Premier League', flag: '🇺🇬', shortName: 'Uganda UPL' },
  { to: '/caf-champions-league-predictions', name: 'CAF Champions League', flag: '🌍', shortName: 'CAF CL' },
  { to: '/j-league-predictions', name: 'Japan J1 League', flag: '🇯🇵', shortName: 'J1 League' },
  { to: '/k-league-predictions', name: 'Korea K League 1', flag: '🇰🇷', shortName: 'K League 1' },
  { to: '/australian-a-league-predictions', name: 'Australia A-League', flag: '🇦🇺', shortName: 'A-League' },
  { to: '/fa-cup-predictions', name: 'FA Cup & EFL Cup', flag: '🏆', shortName: 'FA Cup' },
  { to: '/kpl-predictions', name: 'Kenya Premier League', flag: '🇰🇪', shortName: 'KPL' },
  { to: '/jackpot-predictions', name: 'Mega Jackpots (17)', flag: '🎰', shortName: 'Mega Jackpot' },
  { to: '/midweek-jackpot-predictions', name: 'Midweek Jackpot (13)', flag: '🎰', shortName: 'Midweek JP' },
  { to: '/us-soccer-predictions', name: 'US Soccer & Concacaf', flag: '🇺🇸', shortName: 'US Soccer' },
  { to: '/world-cup-predictions', name: 'FIFA World Cup', flag: '🌍', shortName: 'World Cup' },
  { to: '/afcon-predictions', name: 'AFCON', flag: '🌍', shortName: 'AFCON' },
];



