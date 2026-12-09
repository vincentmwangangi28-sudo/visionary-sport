import { useEffect, useMemo, useState, useCallback } from 'react';
import { useLocation } from 'react-router-dom';
import type { Prediction } from '@/types/prediction';
import {
  resolveMatchPredictionForSEO,
  buildMatchPredictionJsonLdNodes,
  ResolvedMatchSEOData,
} from '@/hooks/useMatchPredictionSEO';
import { detectUserGeographicRegion } from '@/services/geoRegionService';
import { getContextualPageIntegration } from '@/services/seoKeywords';

export const BASE_URL = 'https://www.predictpro.guru';

export interface SEOBreadcrumbItem {
  name: string;
  item: string;
}

export interface UserLocaleProfile {
  lang: SupportedLanguage;
  locale: string;
  isRTL: boolean;
  ogLocale: string;
  isNonEnglish: boolean;
  source: 'query_param' | 'preferences' | 'stored_lang' | 'navigator' | 'geo_region' | 'fallback';
}

export interface SEOArticleOptions {
  publishedTime?: string;
  modifiedTime?: string;
  authorName?: string;
  section?: string;
  tags?: string[];
  headline?: string;
  wordCount?: number;
}

export interface SEOFaqItem {
  question: string;
  answer: string;
}

export interface SEOVideoOptions {
  name: string;
  description: string;
  thumbnailUrl?: string;
  uploadDate: string;
  duration?: string;
  contentUrl?: string;
  embedUrl?: string;
}

export interface SEOManagerOptions {
  title?: string;
  description?: string;
  canonical?: string;
  image?: string;
  type?: 'website' | 'article' | 'sports.event';
  keywords?: string;
  noIndex?: boolean;
  structuredData?: object;
  breadcrumbs?: SEOBreadcrumbItem[];
  matchPrediction?: Partial<Prediction> | null;
  article?: SEOArticleOptions;
  faq?: SEOFaqItem[];
  video?: SEOVideoOptions;
}

export interface ResolvedSEOMetadata {
  title: string;
  fullTitle: string;
  description: string;
  webPageDescription: string;
  canonicalPath: string;
  canonicalUrl: string;
  image: string;
  type: 'website' | 'article' | 'sports.event';
  keywords: string;
  noIndex: boolean;
  breadcrumbs: SEOBreadcrumbItem[];
  breadcrumbSchema: object;
  articleSchema?: object | null;
  faqSchema?: object | null;
  videoSchema?: object | null;
  structuredData: object;
  matchSeo?: ResolvedMatchSEOData | null;
  detectedLocale: UserLocaleProfile;
  localizedDescriptionsByLang: Record<SupportedLanguage, string>;
  hreflangLinks: Array<{ hreflang: string; href: string }>;
}

const DEFAULT_IMAGE = `${BASE_URL}/og-image.jpg`;
const SITE_NAME = 'PredictPro Intelligence';

interface RouteSEOConfig {
  title: string;
  description: string;
  keywords: string;
  canonicalPath?: string;
  type?: 'website' | 'article' | 'sports.event';
  noIndex?: boolean;
}

/**
 * Canonical route map covering static routes and alias deduplication
 */
const ROUTE_SEO_REGISTRY: Record<string, RouteSEOConfig> = {
  '/': {
    title: 'PredictPro Intelligence | Global Football Statistics & Analytics',
    description:
      'Explore international football through team statistics, player performance, expected goals, match analysis and AI-powered football education.',
    keywords:
      'football statistics, expected goals xg, football match analysis, team form analytics, player statistics, football education, predictpro intelligence',
    canonicalPath: '/',
  },
  '/match-centre': {
    title: 'Match Centre: Fixtures, xG & Tactical Analysis | PredictPro',
    description:
      'Analyze international football fixtures with rolling Expected Goals (xG), team form curves, head-to-head history, and Bivariate Poisson probabilities.',
    keywords: 'football match centre, match analysis, expected goals xg, head to head football stats',
    canonicalPath: '/match-centre',
  },
  '/player-centre': {
    title: 'Player Centre: xG, Shots & Performance Profiles | PredictPro',
    description:
      'Explore player-level Expected Goals per 90 (xG/90), expected assists, shot volume, and tactical contribution profiles across global football competitions.',
    keywords: 'football player stats, player xg per 90, expected assists, football player profiles',
    canonicalPath: '/player-centre',
  },
  '/football-explorer': {
    title: 'Football Explorer: Leagues, Teams & Historical Data | PredictPro',
    description:
      'Discover football competitions, club standings, seasonal xG differentials, and historical match archives across domestic and international tournaments.',
    keywords: 'football explorer, global football leagues, competition standings, historical football data',
    canonicalPath: '/football-explorer',
  },
  '/football-assistant': {
    title: 'AI Football Research Assistant: Tactical Q&A | PredictPro',
    description:
      'Ask educational questions about football statistics, Expected Goals (xG), tactical formations, team form, and quantitative analytical methodology.',
    keywords: 'football research assistant, xg education, football tactical analysis, sports data science',
    canonicalPath: '/football-assistant',
  },
  '/model-transparency': {
    title: 'Model Transparency: Calibration & Methodology | PredictPro',
    description:
      'Review how PredictPro Intelligence calibrates Dixon-Coles Bivariate Poisson distributions, Expected Goals inputs, and model validation metrics.',
    keywords: 'model transparency, bivariate poisson, dixon coles calibration, football analytics methodology',
    canonicalPath: '/model-transparency',
  },
  '/beyond-the-scoreline': {
    title: 'Beyond the Scoreline: Football Analytics Series | PredictPro',
    description:
      'Educational video and research briefings examining Expected Goals (xG), pressing intensity, seasonal variance, set-piece architecture, and goalkeeper PSxG.',
    keywords: 'beyond the scoreline, football analytics education, expected goals explained, tactical video briefings',
    canonicalPath: '/beyond-the-scoreline',
  },
  '/editorial-policy': {
    title: 'Editorial Policy & Data Standards | PredictPro Intelligence',
    description:
      'Learn how PredictPro Intelligence sources verified football data, documents statistical models, separates education from wagering, and updates research.',
    keywords: 'editorial policy, football data transparency, educational sports analytics standards',
    canonicalPath: '/editorial-policy',
  },
  '/educational-disclaimer': {
    title: 'Educational Disclaimer & Informational Notice | PredictPro',
    description:
      'Read PredictPro Intelligence educational disclaimer explaining statistical probability models, third-party data feeds, and non-gambling research policies.',
    keywords: 'educational disclaimer, football statistics notice, informational analytics',
    canonicalPath: '/educational-disclaimer',
  },
  '/best-bets': {
    title: 'High-Consensus Football Match Forecasts | PredictPro',
    description:
      'Verified daily football forecasts and 1X2 statistical models with 75% to 92% AI confidence across high-probability match winners and Double Chance.',
    keywords:
      'free guru tips today football prediction, best football predictions today, high confidence football predictions, statistical match forecasts',
    canonicalPath: '/best-bets',
  },
  '/value-bets': {
    title: 'Daily Value Bets Today (+EV): Fair Odds | PredictPro',
    description:
      'Daily positive expected value (+EV) football probability models. Compare AI Poisson probabilities vs bookmaker implied odds to spot statistical edges.',
    keywords:
      'daily value bets today (+ev), value bets today, positive expected value football, implied probability analysis, football statistical edge, ai odds discrepancies',
    canonicalPath: '/value-bets',
  },
  '/btts': {
    title: 'BTTS AI Prediction Today: Both Teams Score | PredictPro',
    description:
      'Verified BTTS AI predictions today with 79% win rate. Daily Both Teams to Score and Over 2.5 goals tips with Poisson goal expectancy across 40+ leagues.',
    keywords:
      'btts ai prediction today, btts ai prediction, both teams to score tips, over 2.5 goals predictions, free btts tips today, poisson goal expectancy',
    canonicalPath: '/btts',
  },
  '/correct-score': {
    title: 'Guru Tips Correct Score Today: AI Scores | PredictPro',
    description:
      'Daily correct score guru tips today and exact scoreline predictions powered by bivariate Poisson probability matrices. High-odds 1-0, 2-1, and 1-1 picks.',
    keywords:
      'guru tips correct score today, correct score predictions today, exact score football tips, bivariate poisson scoreline, correct score matrix',
    canonicalPath: '/correct-score',
  },
  '/accumulator': {
    title: 'Smart Football Accumulator & Multibet Builder | PredictPro',
    description:
      'Build low-correlation 3-fold and 5-fold football accumulators using AI confidence filters, Double Chance hedges, and Kelly Criterion stake sizing.',
    keywords:
      'football accumulator tips today, smart acca builder, 5-fold multibet predictions, parlay builder football',
    canonicalPath: '/accumulator',
  },
  '/predict': {
    title: 'AI Pro Tips Today: Match Predictor & xG | PredictPro',
    description:
      'Verified AI pro tips today and football match predictions with 87% accuracy. Expected goals (xG), Poisson BTTS, fair odds, and score projections.',
    keywords:
      'aiprotips prediction today, ai pro tips today, gemini ai football predictions, ai match predictor, custom football simulator',
    canonicalPath: '/predict',
  },
  '/upcoming': {
    title: 'Upcoming Football Fixtures & 7-Day AI Odds | PredictPro',
    description:
      'Browse upcoming football fixtures across 40+ global leagues with early AI win probabilities, Expected Goals (xG) projections, and fair decimal odds.',
    keywords:
      'upcoming football fixtures, tomorrow football predictions, weekend soccer predictions, early match odds',
    canonicalPath: '/upcoming',
  },
  '/live': {
    title: 'Live Football Scores Today: In-Play AI Odds | PredictPro',
    description:
      'Track real-time live football scores with sub-15s auto-refresh, minute-by-minute match momentum, in-play AI win probabilities, and live goal alerts.',
    keywords:
      'live football scores and in-play ai odds, live football scores today, in-play football predictions, live soccer odds, real-time match tracker',
    canonicalPath: '/live',
  },
  '/standings': {
    title: 'Football League Standings, Form & xG Tables | PredictPro',
    description:
      'Live 2026/27 football league standings, home/away form tables, goal differentials, and qualification zones for Premier League, La Liga, KPL & more.',
    keywords:
      'football standings, premier league table, la liga standings, kpl table, league form table',
    canonicalPath: '/standings',
  },
  '/streaks': {
    title: 'Football Team Winning Streaks & Goal Trends Radar',
    description:
      'Identify clubs on active winning streaks, unbeaten runs, and consecutive Over 2.5 Goals or Both Teams to Score trends before bookmakers adjust their lines.',
    keywords:
      'football winning streaks, team form trends, consecutive over 2.5 goals, btts streaks radar',
    canonicalPath: '/streaks',
  },
  '/dropping-odds': {
    title: 'Dropping Odds Radar & Sharp Steam Tracker | PredictPro',
    description:
      'Monitor real-time dropping football odds and sharp market steam moves. Spot bookmaker line compression and capture positive Closing Line Value (CLV).',
    keywords:
      'dropping odds football, sharp money steam moves, closing line value clv, odds movement tracker',
    canonicalPath: '/dropping-odds',
  },
  '/screener': {
    title: 'Quantitative Football Match Screener & xG Scanner',
    description:
      'Filter daily football fixtures by AI confidence, Expected Goals (xG), BTTS probability, Over 2.5 expectancy, and positive Expected Value (+EV) edge.',
    keywords:
      'football match screener, soccer stats scanner, quantitative betting filter, xg match finder',
    canonicalPath: '/screener',
  },
  '/track-record': {
    title: 'Verified AI Prediction Track Record & Historical ROI',
    description:
      'Inspect PredictPro audited historical prediction accuracy, unit Return on Investment (ROI), strike rate by league, and Closing Line Value (CLV).',
    keywords:
      'verified football prediction track record, ai betting accuracy, historical roi football tips',
    canonicalPath: '/track-record',
  },
  '/h2h': {
    title: 'Head-to-Head (H2H) Football Comparison & Poisson Tool',
    description:
      'Compare any two football clubs head-to-head. Analyze historical H2H results, attacking vs defensive xG radar charts, and custom Poisson score simulations.',
    keywords:
      'head to head football comparison, h2h soccer stats, team vs team predictor, poisson match comparison',
    canonicalPath: '/h2h',
  },
  '/premier-league-predictions': {
    title: 'English Premier League (EPL) AI Predictions & xG Tips',
    description:
      'Expert AI Premier League predictions every matchweek. Get EPL 1X2 banker picks, Expected Goals (xG) projections, BTTS tips, and score probabilities.',
    keywords:
      'premier league predictions, epl betting tips today, english premier league ai picks, epl xg stats',
    canonicalPath: '/premier-league-predictions',
  },
  '/champions-league-predictions': {
    title: 'UEFA Champions League AI Predictions & Knockout Odds',
    description:
      'UEFA Champions League match predictions powered by AI. Analyze 36-team league phase dynamics, knockout tie probabilities, Over 2.5 goals, and value odds.',
    keywords:
      'champions league predictions, ucl betting tips, uefa champions league ai odds, ucl predictions today',
    canonicalPath: '/champions-league-predictions',
  },
  '/la-liga-predictions': {
    title: 'Spanish La Liga AI Football Predictions & Value Odds',
    description:
      'Daily Spanish La Liga football predictions and tactical xG analysis. Find Real Madrid, Barcelona, and Atletico Madrid 1X2, BTTS, and Asian Handicap picks.',
    keywords:
      'la liga predictions, spanish football tips, la liga ai predictions today, el clasico odds',
    canonicalPath: '/la-liga-predictions',
  },
  '/bundesliga-predictions': {
    title: 'German Bundesliga AI Predictions, Over 2.5 & BTTS Tips',
    description:
      'High-scoring German Bundesliga AI predictions. Access Poisson goal expectancy, Over 2.5 and BTTS probabilities, and 1X2 value picks for every fixture.',
    keywords:
      'bundesliga predictions, german football betting tips, bundesliga over 2.5 goals, bayern dortmund predictions',
    canonicalPath: '/bundesliga-predictions',
  },
  '/serie-a-predictions': {
    title: 'Italian Serie A AI Predictions, xGA & 1X2 Betting Tips',
    description:
      'Italian Serie A football predictions combining defensive Expected Goals Against (xGA), tactical low-block metrics, and mispriced Draw No Bet value lines.',
    keywords:
      'serie a predictions, italian football tips today, serie a ai betting picks, inter juve milan odds',
    canonicalPath: '/serie-a-predictions',
  },
  '/kpl-predictions': {
    title: 'FKF Kenya Premier League (KPL) AI Predictions & Tips',
    description:
      'Official FKF Kenya Premier League AI predictions covering Gor Mahia, AFC Leopards, Tusker FC, and Kenya Police FC with Expected Goals (xG) stats.',
    keywords:
      'kpl predictions, kenya premier league tips, gor mahia vs afc leopards prediction, fkf premier league stats',
    canonicalPath: '/kpl-predictions',
  },
  '/jackpot-predictions': {
    title: '17-Game SportPesa Mega Jackpot & Betika AI Predictions',
    description:
      'Mathematical 17-game SportPesa Mega Jackpot and Betika Grand Jackpot predictions. Get AI banker selections and optimal Double Chance hedging combinations.',
    keywords:
      'sportpesa mega jackpot prediction 17 games, betika midweek jackpot tips, mozzart grand jackpot predictions',
    canonicalPath: '/jackpot-predictions',
  },
  '/us-soccer-predictions': {
    title: 'MLS & US Soccer AI Predictions: Moneyline & Spreads',
    description:
      'Major League Soccer (MLS), Concacaf Champions Cup, and US Open Cup AI predictions with American moneyline odds, goal spreads, and travel fatigue modeling.',
    keywords:
      'mls predictions today, us soccer betting picks, american moneyline soccer odds, inter miami predictions',
    canonicalPath: '/us-soccer-predictions',
  },
  '/world-cup-predictions': {
    title: '2026 FIFA World Cup AI Predictions & Tournament Odds',
    description:
      '2026 FIFA World Cup qualifying and tournament AI predictions. Explore international Elo ratings, group stage advancement probabilities, and match tips.',
    keywords:
      'fifa world cup 2026 predictions, world cup qualifiers tips, international football predictions',
    canonicalPath: '/world-cup-predictions',
  },
  '/afcon-predictions': {
    title: 'AFCON & CAF Champions League AI Football Predictions',
    description:
      'Africa Cup of Nations (AFCON) and CAF Champions League predictions. Home altitude metrics, low-scoring under 2.5 trends, and top African club odds.',
    keywords:
      'afcon predictions, caf champions league tips, african football predictions today',
    canonicalPath: '/afcon-predictions',
  },
  '/blog': {
    title: 'Football Betting Strategy Blog: +EV, xG & Handicap Guides',
    description:
      'Master quantitative football analytics with strategy guides on Expected Value (+EV), Asian Handicap lines, Closing Line Value (CLV), and Kelly staking.',
    keywords:
      'football betting strategy blog, value betting guide, asian handicap explained, kelly criterion football',
    canonicalPath: '/blog',
  },
  '/methodology': {
    title: 'AI Football Prediction Methodology: Poisson & xG Science',
    description:
      'Learn how PredictPro’s ensemble AI calculates match probabilities using Dixon-Coles bivariate Poisson models, rolling Expected Goals (xG), and market CLV.',
    keywords:
      'football prediction methodology, bivariate poisson model football, dixon coles xg model',
    canonicalPath: '/methodology',
  },
  '/archive': {
    title: 'Settled Football Prediction Archive & Verified Results',
    description:
      'Browse PredictPro’s complete archive of past football predictions, final 90-minute scorelines, and transparent win/loss settlement records.',
    keywords:
      'past football predictions archive, verified prediction results, settled football tips',
    canonicalPath: '/archive',
  },
  '/seo-indexing': {
    title: 'PredictPro SEO Command Center & Indexing Monitor',
    description:
      'Monitor automated Google Indexing cron jobs, IndexNow pings, Low-Hanging Fruit keywords (Pos 4–15), AI Overview snippets, and backlink reclamation.',
    keywords:
      'google indexing api, indexnow football predictions, seo site audit dashboard, competitor content gap',
    canonicalPath: '/seo-indexing',
  },
  '/sitemap': {
    title: 'PredictPro HTML Sitemap & Indexed Football Directory',
    description:
      'Navigate all indexed PredictPro football prediction hubs, league tables, quantitative betting tools, strategy articles, and live match previews.',
    keywords:
      'predictpro sitemap, football predictions directory, all leagues predictions links',
    canonicalPath: '/sitemap',
  },
  '/responsible-gaming': {
    title: 'Responsible Gaming, 18+ Policy & Disclaimer | PredictPro',
    description:
      'PredictPro Responsible Gambling Policy, 18+ minor protection standards, international support helplines, and informational sports statistics disclaimer.',
    keywords:
      'responsible gambling policy, 18+ age restriction, sports statistics disclaimer, begambleaware, gamcare helpline',
    canonicalPath: '/responsible-gaming',
  },
  '/widgets': {
    title: 'Embeddable AI Football Predictions Widget & Odds Feed',
    description:
      'Embed live AI football match predictions, Poisson win probability bars, and banker of the day widgets on your sports blog, forum, or website for free.',
    keywords:
      'embed football predictions widget, free soccer odds widget, ai match predictor iframe, sports blog widgets',
    canonicalPath: '/widgets',
  },
  '/shop': {
    title: 'PredictPro Open-Access Analytics & Community Pass',
    description:
      'Access advanced quantitative football analytics, Expected Goals (xG) telemetry, and 17-game statistical combination models.',
    keywords: 'predictpro pro analytics, quantitative football models, expected goals telemetry, football statistics',
    canonicalPath: '/shop',
  },
  '/about': {
    title: 'About PredictPro Quantitative Sports Analytics',
    description:
      'Discover the Dixon-Coles Poisson distributions, machine learning pipelines, and sports analytics engineers powering PredictPro’s verified predictions.',
    keywords: 'about predictpro, ai sports prediction team, football analytics platform',
    canonicalPath: '/about',
  },
  '/contact': {
    title: 'Contact Us | PredictPro Football Analytics',
    description:
      'Get in touch with PredictPro sports analysts, editorial desk, or technical support for inquiries, data partnerships, and feedback.',
    keywords: 'contact predictpro, sports data support, football prediction inquiries',
    canonicalPath: '/contact',
  },
  '/privacy': {
    title: 'Privacy Policy | PredictPro Quantitative Analytics',
    description:
      'Read how PredictPro protects user privacy, encrypts account information, and complies with GDPR and international data standards.',
    keywords: 'privacy policy, gdpr compliance, predictpro data protection',
    canonicalPath: '/privacy',
  },
  '/terms': {
    title: 'Terms of Service | PredictPro Football Analytics',
    description:
      'Review PredictPro terms of service, platform usage rules, informational sports analytics disclaimers, and 18+ user qualifications.',
    keywords: 'terms of service, user agreement, sports analytics terms',
    canonicalPath: '/terms',
  },
  '/cookies': {
    title: 'Cookie Policy | PredictPro Football Analytics',
    description:
      'Detailed overview of cookies utilized on PredictPro for session security, language preferences, Google AdSense ads, and performance telemetry.',
    keywords: 'cookie policy, adsense cookies, privacy settings',
    canonicalPath: '/cookies',
  },
  '/sports': {
    title: 'Basketball & Tennis AI Predictions: Spreads & Odds',
    description:
      'Daily multi-sport AI predictions for NBA basketball, Grand Slam tennis, and international rugby. Poisson totals and moneyline value odds.',
    keywords: 'multi-sport predictions, nba ai picks, tennis predictions today, basketball odds',
    canonicalPath: '/sports',
  },
  '/rewards': {
    title: 'Daily Rewards, Coin Wheel & Prediction Unlocks | PredictPro',
    description:
      'Spin the daily reward wheel to earn prediction coins. Unlock VIP banker matches, Expected Goals reports, and accumulator boosts for free.',
    keywords: 'daily rewards football, earn prediction coins, free vip predictions',
    canonicalPath: '/rewards',
  },
  '/highlights': {
    title: 'Football Match Video Highlights & Tactical Recap',
    description:
      'Watch verified football match video highlights and goal previews synced with post-match Expected Goals (xG) stats and tactical breakdowns.',
    keywords: 'football match highlights, soccer goal videos, post-match xg review',
    canonicalPath: '/highlights',
  },
  '/statistics': {
    title: 'Football Team & League Expected Goals (xG) Statistics',
    description:
      'Compare team offensive Expected Goals (xG), defensive Expected Goals Against (xGA), corner frequency, and clean sheet percentages across 40+ leagues.',
    keywords: 'football xg statistics, team stats league, expected goals against ranking',
    canonicalPath: '/statistics',
  },
  '/players': {
    title: 'Football Player xG, Shots & Assists Analytics | PredictPro',
    description:
      'Explore 500,000+ footballers worldwide. Analyze goalscorer probabilities, shot volume, assists, form trajectory, and transfer status.',
    keywords: 'football player database, player xg stats, goalscorer probability',
    canonicalPath: '/players',
  },
  '/tournaments': {
    title: 'Global Football Tournaments & Cup Predictions | PredictPro',
    description:
      'Comprehensive tournament simulations, bracket progressions, and match previews for Champions League, Copa America, Club World Cup, and AFCON.',
    keywords: 'football tournaments predictions, continental cup tips, international soccer',
    canonicalPath: '/tournaments',
  },
  '/recommendations': {
    title: 'Personalized AI Football Betting Recommendations',
    description:
      'Tailored algorithmic football predictions matching your favorite leagues, risk tolerance, and optimal stake size based on Poisson modeling.',
    keywords: 'personalized football predictions, recommended banker bets, smart picks',
    canonicalPath: '/recommendations',
  },
  '/bankroll': {
    title: 'Kelly Criterion Football Bankroll & Stake Calculator',
    description:
      'Optimize your betting capital with fractional Kelly Criterion sizing, drawdown protection models, and multi-currency portfolio management.',
    keywords: 'kelly criterion calculator, bankroll manager football, optimal stake sizing',
    canonicalPath: '/bankroll',
  },
  '/insights': {
    title: 'Tactical Football Matchday Intelligence & xG Briefings',
    description:
      'In-depth matchday intelligence dissecting pressing schemes, defensive shape, referee card biases, and rest-disparity win probability shifts.',
    keywords: 'tactical match insights, matchday intelligence, football analytical preview',
    canonicalPath: '/insights',
  },
  '/news': {
    title: 'Breaking Football Injury News & Lineup Impact | PredictPro',
    description:
      'Breaking team news, confirmed starting lineups, key player injuries, and automated win probability adjustments for upcoming domestic fixtures.',
    keywords: 'football news today, confirmed lineups, injury updates betting impact',
    canonicalPath: '/news',
  },
  '/leaderboard': {
    title: 'Global Prediction Accuracy Leaderboard | PredictPro',
    description:
      'See top-performing football forecasters on PredictPro. Audited by monthly ROI, active winning streaks, and Closing Line Value (CLV) yield.',
    keywords: 'tipster leaderboard, top football predictors, tipster rankings',
    canonicalPath: '/leaderboard',
  },
  '/bet-of-the-day': {
    title: 'Bet of the Day: Daily AI Banker & High-Confidence Lock',
    description:
      'Today’s single highest-conviction AI football match forecast with Expected Goals (xG) edge, Poisson win probability, fair decimal odds & Kelly sizing.',
    keywords: 'match of the day prediction, daily football forecast, high confidence football prediction today',
    canonicalPath: '/bet-of-the-day',
  },
  '/over-under-predictions': {
    title: 'Over/Under 2.5 Goals Predictions & Poisson Goal Odds',
    description:
      'Daily Over 2.5, Under 2.5, and Over 1.5 goals football predictions. Filter matches by Bivariate Poisson goal expectancy and high-scoring team trends.',
    keywords: 'over 2.5 goals predictions today, under 2.5 tips, over 1.5 predictions, goal line predictions',
    canonicalPath: '/over-under-predictions',
  },
  '/double-chance-predictions': {
    title: 'Double Chance Predictions Today (1X/X2): 89% Strike Rate',
    description:
      'Daily 1X, X2, and 12 Double Chance football predictions with 89% AI confidence. Low-variance multi-match builders and underdog coverage across 40+ leagues.',
    keywords: 'double chance predictions today, 1x predictions today, x2 tips, double chance football forecasts',
    canonicalPath: '/double-chance-predictions',
  },
  '/draw-predictions': {
    title: 'Draw Predictions Today (X Tips): Stalemate Picks',
    description:
      'Daily high-odds draw predictions (3.20 to 3.80 odds). Mathematical stalemate models detecting low-scoring defensive setups and equal Poisson expectations.',
    keywords: 'draw predictions today, stalemate draw tips today, x tips today, football draw prediction',
    canonicalPath: '/draw-predictions',
  },
  '/halftime-fulltime-predictions': {
    title: 'HT/FT Predictions Today: Half-Time / Full-Time Picks',
    description:
      'Daily Half-Time / Full-Time (HT/FT) football predictions. High-odds 1/1, X/1, X/2, and 2/2 score turnaround strategies backed by first-half Poisson pace.',
    keywords: 'ht/ft predictions today, half time full time predictions, ht ft tips today, draw half time win full time',
    canonicalPath: '/halftime-fulltime-predictions',
  },
  '/europa-league-predictions': {
    title: 'UEFA Europa & Conference League AI Predictions & Odds',
    description:
      'Expert AI predictions for UEFA Europa League and Conference League fixtures. Matchweek win probabilities, knockout odds, and Thursday banker tips.',
    keywords: 'europa league predictions today, uefa europa league tips, conference league predictions',
    canonicalPath: '/europa-league-predictions',
  },
  '/ligue-1-predictions': {
    title: 'French Ligue 1 AI Predictions: PSG, Marseille & xG Odds',
    description:
      'French Ligue 1 football predictions with Expected Goals (xG) projections, BTTS probabilities, and value analytics for PSG, Marseille, and Monaco.',
    keywords: 'ligue 1 predictions today, french football tips, psg prediction, marseille odds',
    canonicalPath: '/ligue-1-predictions',
  },
  '/poisson-calculator': {
    title: 'Poisson Football Calculator & xG Score Simulator',
    description:
      'Free Dixon-Coles Poisson football calculator. Enter home and away team expected goals (xG) to simulate 10,000 matches, exact scores, 1X2 odds, and BTTS.',
    keywords: 'poisson football calculator, expected goals calculator, football score simulator, fair odds calculator',
    canonicalPath: '/poisson-calculator',
  },
  '/sure-win-predictions': {
    title: 'High-Probability Football Consensus Picks (88%+ Conf)',
    description:
      'Daily mathematical high-probability football predictions and statistical match analysis. Filter 88%+ consensus picks and Expected Goals (xG) trends.',
    keywords:
      'high confidence football predictions today, statistical match forecasts, banker predictions today, high probability football tips',
    canonicalPath: '/sure-win-predictions',
  },
  '/corners-predictions': {
    title: 'Corner Predictions Today: Over 8.5, 9.5 & 10.5 Corners',
    description:
      'Daily football corner predictions and corner kick stats. Explore Over/Under 9.5 corners probability, team corner averages, and wing play analysis.',
    keywords:
      'corner predictions today, over 9.5 corners, football corner stats, corners betting tips, over 8.5 corners predictions, team most corners',
    canonicalPath: '/corners-predictions',
  },
  '/cards-predictions': {
    title: 'Cards & Bookings Predictions Today: Yellow Card Stats',
    description:
      'Daily football cards and booking points predictions. Filter matches by referee strictness, derby tension, and Over/Under 3.5 & 4.5 yellow card trends.',
    keywords:
      'cards predictions today, yellow card betting tips, booking points predictions, red card predictions, referee card stats, football bookings tips',
    canonicalPath: '/cards-predictions',
  },
  '/championship-predictions': {
    title: 'English Championship Predictions & AI Tips 2026/27',
    description:
      'EFL Championship predictions today. Free AI betting tips, promotion xG stats, and Asian Handicap analysis for Leeds, Sunderland, and Sheffield United.',
    keywords:
      'championship predictions today, efl championship betting tips, english championship tips, leeds united predictions, championship acca tips',
    canonicalPath: '/championship-predictions',
  },
  '/eredivisie-predictions': {
    title: 'Dutch Eredivisie AI Predictions: Ajax, PSV & xG Tips',
    description:
      'Free Dutch Eredivisie predictions today. High-scoring Over 2.5 goals models, BTTS probabilities, and Asian Handicap picks for Ajax, PSV, and Feyenoord.',
    keywords:
      'eredivisie predictions today, dutch league betting tips, psv predictions, ajax amsterdam tips, feyenoord xg predictions, eredivisie over 2.5',
    canonicalPath: '/eredivisie-predictions',
  },
  '/primeira-liga-predictions': {
    title: 'Portuguese Primeira Liga Predictions: Benfica & Porto',
    description:
      'Portuguese Primeira Liga AI predictions today. Verified win probabilities, handicap picks, and clean sheet stats for Sporting CP, Benfica, and Porto.',
    keywords:
      'primeira liga predictions, portuguese league betting tips, sporting cp prediction, benfica odds, fc porto betting picks, liga portugal tips',
    canonicalPath: '/primeira-liga-predictions',
  },
  '/conference-league-predictions': {
    title: 'UEFA Conference League Predictions & AI Betting Tips',
    description:
      'UEFA Conference League predictions today. Thursday European match previews, Poisson win probabilities, and high-value tips for all knockout fixtures.',
    keywords:
      'conference league predictions today, uefa conference league tips, conference league betting picks, uecl predictions, thursday football tips',
    canonicalPath: '/conference-league-predictions',
  },
  '/copa-libertadores-predictions': {
    title: 'Copa Libertadores AI Predictions & Odds | PredictPro',
    description:
      'CONMEBOL Copa Libertadores predictions today. Accurate AI tips, altitude adjustments, and match previews for Flamengo, Palmeiras, and River Plate.',
    keywords:
      'copa libertadores predictions today, libertadores tips, flamengo prediction, river plate odds, conmebol betting picks, south american football tips',
    canonicalPath: '/copa-libertadores-predictions',
  },
  '/value-bet-calculator': {
    title: 'Value Bet Calculator (+EV): Fair Odds | PredictPro',
    description:
      'Free +EV Value Bet Calculator. Compute positive expected value, bookmaker edge vs true probability, fair decimal odds, and fractional Kelly staking.',
    keywords:
      'value bet calculator, expected value sports betting calculator, +ev calculator, positive expected value betting, betting edge calculator, fair odds calculator',
    canonicalPath: '/value-bet-calculator',
  },
  '/kelly-criterion-calculator': {
    title: 'Kelly Criterion Calculator: Bankroll Staking Tool',
    description:
      'Free Kelly Criterion Calculator. Calculate optimal bet sizing, fractional Kelly (Half/Quarter), expected bankroll growth rate, and bankroll protection.',
    keywords:
      'kelly criterion calculator, fractional kelly sports betting, bankroll management calculator, optimal bet sizing, half kelly calculator, kelly formula betting',
    canonicalPath: '/kelly-criterion-calculator',
  },
  '/over-1-5-goals-predictions': {
    title: 'Over 1.5 Goals Predictions Today: High-Prob Multi Tips',
    description:
      'Daily Over 1.5 goals football predictions filtered by Bivariate Poisson goal expectancy, 1st-half scoring frequency, and low-variance combo anchors.',
    keywords:
      'over 1.5 goals predictions today, over 1.5 tips today, over 1.5 goals forecasts, over 1.5 accumulator tips, over 1.5 match predictions',
    canonicalPath: '/over-1-5-goals-predictions',
  },
  '/tomorrow-predictions': {
    title: "Tomorrow's Football Predictions: Early AI xG Odds",
    description:
      "Free AI football predictions for tomorrow's fixtures. Track early 1X2 match forecasts, Over 2.5 goals, BTTS tips, and Expected Goals (xG) projections.",
    keywords:
      'football predictions for tomorrow, tomorrow soccer predictions, tomorrow betting tips, early football odds tomorrow, match forecasts tomorrow, btts tomorrow',
    canonicalPath: '/tomorrow-predictions',
  },
  '/weekend-predictions': {
    title: 'Weekend Football Predictions: Sat & Sun Banker Tips',
    description:
      'Free AI weekend football predictions for Saturday and Sunday. Get 85%+ confidence banker picks, weekend 5-fold accumulators, BTTS, and Over 2.5 tips.',
    keywords:
      'weekend football predictions, saturday football predictions, sunday soccer predictions, weekend accumulator tips, weekend banker bets',
    canonicalPath: '/weekend-predictions',
  },
  '/asian-handicap-predictions': {
    title: 'Asian Handicap Predictions Today: -0.5 & -1.5 Picks',
    description:
      'Free Asian Handicap football predictions today. Evaluate goal spreads with Expected Goals (xG) differential models for -0.5, -0.75, and -1.0 lines.',
    keywords:
      'asian handicap predictions today, asian handicap tips, -0.5 handicap football, -1.5 asian handicap predictions, sharp football handicap picks',
    canonicalPath: '/asian-handicap-predictions',
  },
  '/draw-no-bet-predictions': {
    title: 'Draw No Bet Predictions Today (DNB): Safe Refund Tips',
    description:
      'Free Draw No Bet (DNB) football predictions today. Protect your bankroll with 89% non-losing AI picks where your full stake is refunded on a draw.',
    keywords:
      'draw no bet predictions today, dnb football tips, draw no bet meaning, safe dnb accumulator tips, asian handicap 0.0 predictions',
    canonicalPath: '/draw-no-bet-predictions',
  },
  '/win-to-nil-predictions': {
    title: 'Win to Nil & Clean Sheet Predictions Today: xGA Tips',
    description:
      'Free Win to Nil and Clean Sheet football predictions today. High-odds 2.25+ picks backed by Poisson zero-goal probability and defensive xGA metrics.',
    keywords:
      'win to nil predictions today, clean sheet predictions football, team to keep a clean sheet tips, win to nil betting tips',
    canonicalPath: '/win-to-nil-predictions',
  },
  '/arbitrage-calculator': {
    title: 'Arbitrage & Implied Margin Calculator: 2/3-Way Tool',
    description:
      'Free 2-way and 3-way implied probability and proportional staking calculator. Compare decimal odds across markets and compute balanced stake allocations.',
    keywords:
      'implied probability calculator, 3 way margin calculator, dutching calculator football, proportional stake calculator',
    canonicalPath: '/arbitrage-calculator',
  },
  '/odds-converter': {
    title: 'Betting Odds Converter & Implied Probability Tool',
    description:
      'Free sports betting odds converter and implied probability calculator. Convert Decimal, Fractional (UK), American Moneyline, and implied win percentages.',
    keywords:
      'betting odds converter, implied probability calculator, fractional to decimal odds, american moneyline converter, sports betting payout calculator',
    canonicalPath: '/odds-converter',
  },
  '/saudi-pro-league-predictions': {
    title: 'Saudi Pro League Predictions Today: Al-Hilal & SPL',
    description:
      'Free Saudi Pro League (Roshn SPL) AI football predictions today. High-scoring Over 2.5 goals, BTTS, and handicap picks for Al-Hilal & Al-Nassr.',
    keywords:
      'saudi pro league predictions, spl predictions today, al nassr prediction today, al hilal betting tips, saudi league over 2.5 goals',
    canonicalPath: '/saudi-pro-league-predictions',
  },
  '/brazilian-serie-a-predictions': {
    title: 'Brazilian Serie A Predictions Today: Brasileirão AI',
    description:
      'Free Brazilian Serie A (Brasileirão) AI football predictions today. Home-advantage 1X2 picks, BTTS, and xG forecasts for Palmeiras & Flamengo.',
    keywords:
      'brazilian serie a predictions, brasileirao predictions today, brazil serie a betting tips, flamengo prediction, palmeiras betting tips',
    canonicalPath: '/brazilian-serie-a-predictions',
  },
  '/scottish-premiership-predictions': {
    title: 'Scottish Premiership Predictions: Celtic & Rangers Tips',
    description:
      'Free Scottish Premiership (SPFL) AI football predictions today. High-confidence Celtic & Rangers Asian Handicap picks, Over 2.5 goals, and corners tips.',
    keywords:
      'scottish premiership predictions, spfl predictions today, celtic prediction today, rangers betting tips, scottish football accumulator tips',
    canonicalPath: '/scottish-premiership-predictions',
  },
  '/first-half-goals-predictions': {
    title: 'Over 0.5 First Half Goals Predictions Today: 1H AI',
    description:
      'Free Over 0.5 & Over 1.5 First Half Goals predictions today. Settle bets in 45 minutes with 84%+ strike-rate 1st half xG and early-goal probability picks.',
    keywords:
      'over 0.5 first half goals predictions, 1st half goals tips today, ht over 0.5 predictions, first half over 1.5 goals tips, early goal football predictions',
    canonicalPath: '/first-half-goals-predictions',
  },
  '/over-3-5-goals-predictions': {
    title: 'Over 3.5 Goals Predictions Today: 4+ Goal AI Tips',
    description:
      'Free Over 3.5 goals football predictions today. Target high-odds (2.40+) fixtures backed by 3.35+ combined Expected Goals (xG) & Poisson simulations.',
    keywords:
      'over 3.5 goals predictions today, over 3.5 goals tips, 4+ goals football predictions, high scoring football matches today, over 3.5 accumulator tips',
    canonicalPath: '/over-3-5-goals-predictions',
  },
  '/both-teams-to-score-and-win-predictions': {
    title: 'BTTS & Win Predictions Today: Goal Combo AI Tips',
    description:
      'Both Teams to Score and Win (BTTS & Win) and BTTS & Over 2.5 Goals predictions today. High-value combo picks backed by 2-1 & 3-1 Poisson models.',
    keywords:
      'both teams to score and win predictions, btts and win tips today, btts and over 2.5 predictions, gg and over 2.5 tips, match result and both teams to score',
    canonicalPath: '/both-teams-to-score-and-win-predictions',
  },
  '/anytime-goalscorer-predictions': {
    title: 'Anytime Goalscorer Predictions: Player xG & Shots',
    description:
      'Free Anytime Goalscorer, First Goalscorer, and Player Shots on Target predictions today. Backed by xG per 90, penalty duties, and defensive xGA.',
    keywords:
      'anytime goalscorer predictions today, first goalscorer tips, player shots on target predictions, football player props today, striker xg per 90 stats',
    canonicalPath: '/anytime-goalscorer-predictions',
  },
  '/parlay-calculator': {
    title: 'Parlay & Accumulator Odds Calculator: Multi Payouts',
    description:
      'Free Parlay and Football Accumulator (Acca) odds calculator. Add up to 15 legs to calculate combined decimal odds, true hit probability, and net profit.',
    keywords:
      'parlay calculator, accumulator odds calculator, football acca calculator, multi bet payout calculator, parlay implied probability',
    canonicalPath: '/parlay-calculator',
  },
  '/margin-calculator': {
    title: 'Bookmaker Margin & Fair Odds Calculator | PredictPro',
    description:
      'Free bookmaker margin, overround, and no-vig fair odds calculator. Remove sportsbook vig from 1X2 and Over/Under lines to find true market probabilities.',
    keywords:
      'bookmaker margin calculator, no vig fair odds calculator, overround calculator football, sportsbook juice calculator, remove vig calculator',
    canonicalPath: '/margin-calculator',
  },
  '/fa-cup-predictions': {
    title: 'FA Cup & Carabao Cup Predictions: English Cup AI Tips',
    description:
      'Free English FA Cup and Carabao EFL Cup AI football predictions today. Squad rotation xG models, cup upset alerts, BTTS, and Asian Handicap picks.',
    keywords:
      'fa cup predictions today, carabao cup predictions, efl cup betting tips, english fa cup accumulator tips, fa cup upset predictions',
    canonicalPath: '/fa-cup-predictions',
  },
  '/turkish-super-lig-predictions': {
    title: 'Turkish Süper Lig Predictions: Galatasaray & Fener',
    description:
      'Free Turkish Süper Lig AI football predictions today. High-confidence 1X2, Over 2.5 goals, and card booking picks for Galatasaray, Fenerbahçe & Beşiktaş.',
    keywords:
      'turkish super lig predictions, super lig tips today, galatasaray prediction today, fenerbahce betting tips, turkey football predictions',
    canonicalPath: '/turkish-super-lig-predictions',
  },
  '/belgian-pro-league-predictions': {
    title: 'Belgian Pro League AI Predictions | PredictPro',
    description:
      'Free Belgian Jupiler Pro League AI football predictions today. High-strike-rate BTTS, Over 2.5 goals, and 1X2 tips for Club Brugge & Anderlecht.',
    keywords:
      'belgian pro league predictions, jupiler pro league tips today, club brugge prediction, anderlecht betting tips, belgium football predictions',
    canonicalPath: '/belgian-pro-league-predictions',
  },
  '/argentina-primera-predictions': {
    title: 'Argentina Primera División Predictions: Liga Pro AI',
    description:
      'Free Argentina Liga Profesional AI football predictions today. Home-banker 1X2, Under 2.5, and Draw No Bet tips for River Plate & Boca Juniors.',
    keywords:
      'argentina primera division predictions, liga profesional argentina tips, river plate prediction today, boca juniors betting tips, argentine football predictions',
    canonicalPath: '/argentina-primera-predictions',
  },
  '/under-2-5-goals-predictions': {
    title: 'Under 2.5 Goals Predictions Today: Low-Scoring AI',
    description:
      'Free Under 2.5 goals football predictions today. Backed by Zero-Inflated Poisson models, combined xG under 2.10 filters, and elite defensive xGA stats.',
    keywords:
      'under 2.5 goals predictions today, under 2.5 tips, low scoring football predictions, under 2.5 goals stats, defensive football betting tips',
    canonicalPath: '/under-2-5-goals-predictions',
  },
  '/second-half-goals-predictions': {
    title: 'Second Half Goals Predictions: 2H xG | PredictPro',
    description:
      'Free Second Half Goals (2H Over 1.5) and Highest Scoring Half football predictions today. Powered by 60–90 minute fatigue xG spikes and bench impact data.',
    keywords:
      'second half goals predictions, 2nd half over 1.5 goals tips, highest scoring half predictions, late goals football tips, second half betting strategy',
    canonicalPath: '/second-half-goals-predictions',
  },
  '/handicap-1x2-predictions': {
    title: 'European Handicap (-1) Predictions: 3-Way Goal Tips',
    description:
      'Free European Handicap (-1 and +1) 3-Way football predictions today. Boost short 1.25 favorite odds to 2.10+ with AI 2+ goal margin xG forecasts.',
    keywords:
      'european handicap predictions, handicap -1 predictions today, 3 way handicap tips, team to win by 2 or more goals predictions, handicap 1x2 football tips',
    canonicalPath: '/handicap-1x2-predictions',
  },
  '/midweek-jackpot-predictions': {
    title: 'Midweek Jackpot Predictions: 13 & 15 Game AI Tips',
    description:
      'Free 13-game and 15-game Midweek Jackpot predictions for SportPesa, Betika & Mozzart. Get 6 AI Banker locks and Double Combination slips for bonus payouts.',
    keywords:
      'midweek jackpot predictions, sportpesa midweek jackpot predictions, betika midweek jackpot 15 games, 13 games jackpot tips today, midweek jackpot bonuses',
    canonicalPath: '/midweek-jackpot-predictions',
  },
  '/system-bet-calculator': {
    title: 'System Bet Calculator: Trixie, Yankee & Lucky 15',
    description:
      'Free System Bet Calculator for football betting. Calculate exact payouts for Trixie (4 bets), Patent (7), Yankee (11), and Lucky 15 (15) permutations.',
    keywords:
      'system bet calculator, trixie bet calculator, yankee calculator, patent bet calculator, lucky 15 calculator, round robin bet calculator',
    canonicalPath: '/system-bet-calculator',
  },
  '/hedge-bet-calculator': {
    title: 'Hedge Bet Calculator: Counter-Stake | PredictPro',
    description:
      'Free Hedge Stake & Cash-Out Comparison Calculator. Compute the exact counter-stake on the final leg of a multi-match slip to balance returns.',
    keywords:
      'hedge bet calculator, cash out vs hedge calculator, counter stake calculator, parlay hedge calculator, live hedge staking tool',
    canonicalPath: '/hedge-bet-calculator',
  },
  '/liga-mx-predictions': {
    title: 'Liga MX Predictions Today: América & Monterrey Tips',
    description:
      'Free Mexican Liga MX (Apertura & Clausura) AI football predictions today. Altitude home xG picks, BTTS, and Liguilla tips for Club América & Tigres.',
    keywords:
      'liga mx predictions today, mexican football predictions, club america prediction today, monterrey vs tigres betting tips, liga mx btts predictions',
    canonicalPath: '/liga-mx-predictions',
  },
  '/mls-predictions': {
    title: 'MLS Predictions Today: Inter Miami & LAFC AI Tips',
    description:
      'Free Major League Soccer (MLS) AI predictions today. Get Over 2.5 goals, BTTS, and Moneyline picks for Inter Miami, LA Galaxy, LAFC, and Columbus Crew.',
    keywords:
      'mls predictions today, major league soccer betting tips, inter miami prediction today, mls over 2.5 goals tips, mls parlay picks',
    canonicalPath: '/mls-predictions',
  },
  '/greek-super-league-predictions': {
    title: 'Greek Super League Predictions: Olympiacos & PAOK',
    description:
      'Free Greek Stoiximan Super League AI football predictions today. Home banker 1X2, Under 2.5, and Championship Playoff tips for Olympiacos & PAOK.',
    keywords:
      'greek super league predictions, super league greece tips today, olympiacos prediction today, paok vs aek athens betting tips, greek football predictions',
    canonicalPath: '/greek-super-league-predictions',
  },
  '/south-africa-psl-predictions': {
    title: 'South Africa PSL Predictions: Betway Premiership AI',
    description:
      'Free South Africa PSL (Betway Premiership) AI predictions today. Mamelodi Sundowns, Orlando Pirates & Kaizer Chiefs 1X2 and Under 2.5 forecasts.',
    keywords:
      'psl predictions today, betway premiership predictions, dstv premiership tips today, mamelodi sundowns prediction, orlando pirates vs kaizer chiefs tips',
    canonicalPath: '/south-africa-psl-predictions',
  },
  '/rollover-bets-predictions': {
    title: 'Rollover Bets Predictions: 7-Day 1.50 & 2.00 Odds',
    description:
      'Free daily Rollover football predictions today. Follow the 7-Day 1.50x & 2.00x Odds Challenge backed by 90%+ AI probability locks and compounding.',
    keywords:
      'rollover bets predictions today, daily 2 odds rollover, 1.50 odds rollover challenge, 7 days rollover betting tips, safe rollover football tips',
    canonicalPath: '/rollover-bets-predictions',
  },
  '/daily-2-odds-predictions': {
    title: 'Daily 2.00x, 3.00x & 5.00x Odds Combos | PredictPro',
    description:
      'Free 2.00, 3.00, and 5.00 combined odds football predictions today. High-consensus daily doubles and trebles backed by Bivariate Poisson and xG models.',
    keywords:
      '2 odds predictions today, daily 2 odds tips, 3 odds predictions, 5 odds predictions today, free 2 odds daily football tips',
    canonicalPath: '/daily-2-odds-predictions',
  },
  '/bet-builder-predictions': {
    title: 'Bet Builder Predictions: Same-Game Parlay AI Tips',
    description:
      'Free Football Bet Builder and Same-Game Parlay (SGP) predictions today. Correlated 4-leg combos across Goals, Corners, Cards & Shots on Target.',
    keywords:
      'bet builder predictions today, same game parlay soccer tips, football bet builder tips, sgp predictions today, bet365 bet builder tips',
    canonicalPath: '/bet-builder-predictions',
  },
  '/both-halves-predictions': {
    title: 'Score in Both Halves & Win Both Halves Predictions',
    description:
      'Free Team to Score in Both Halves (SBH) and Win Both Halves (WBH) football predictions today. Unlock 2.00+ value on heavy home favorites.',
    keywords:
      'score in both halves predictions, win both halves tips today, team to score in both halves tips, both halves over 0.5 goals predictions',
    canonicalPath: '/both-halves-predictions',
  },
  '/dutching-calculator': {
    title: 'Dutching Calculator: Equal-Return Scoreline Tool',
    description:
      'Free football Dutching Calculator. Split your total stake across multiple Correct Score or match outcomes to equalize net returns across selected outcomes.',
    keywords:
      'dutching calculator, correct score dutching calculator, dutch betting calculator, split stake calculator football, equal return staking tool',
    canonicalPath: '/dutching-calculator',
  },
  '/roi-yield-calculator': {
    title: 'Betting ROI & Yield Calculator: Break-Even Rate Tool',
    description:
      'Free Sports Betting ROI, Yield, and Break-Even Win Rate Calculator. Measure long-term profitability, turnover efficiency, and true mathematical edge.',
    keywords:
      'betting yield calculator, sports betting roi calculator, break even win rate calculator, football betting profit calculator',
    canonicalPath: '/roi-yield-calculator',
  },
  '/nigerian-npfl-predictions': {
    title: 'Nigeria NPFL Predictions: Enyimba & Remo Stars Tips',
    description:
      'Free Nigeria Premier Football League (NPFL) AI predictions today. Home-banker 1X2, Under 2.5, and Correct Score tips for Enyimba & Remo Stars.',
    keywords:
      'npfl predictions today, nigeria premier league predictions, enyimba prediction today, remo stars betting tips, sportybet npfl tips',
    canonicalPath: '/nigerian-npfl-predictions',
  },
  '/egyptian-premier-league-predictions': {
    title: 'Egyptian Premier League Predictions: Al Ahly & Zamalek',
    description:
      'Free Egyptian Premier League (Nile League) AI football predictions today. Win-to-Nil, 1X2, and Under 2.5 tips for Al Ahly, Zamalek, Pyramids FC & Al Masry.',
    keywords:
      'egyptian premier league predictions, al ahly prediction today, zamalek betting tips, egypt football predictions today, pyramids fc tips',
    canonicalPath: '/egyptian-premier-league-predictions',
  },
  '/j-league-predictions': {
    title: 'Japan J1 League Predictions: Early xG & Corners Tips',
    description:
      'Free Japanese J1 League AI football predictions today. Early-morning Over 2.5 goals, Corners Over 9.5, and BTTS picks for Vissel Kobe & Yokohama.',
    keywords:
      'j league predictions today, j1 league betting tips, japanese football predictions, vissel kobe prediction, yokohama f marinos tips',
    canonicalPath: '/j-league-predictions',
  },
  '/australian-a-league-predictions': {
    title: 'Australian A-League Predictions: Over 2.5 & Corners',
    description:
      'Free Australian A-League Men AI football predictions today. High-scoring Over 2.5 goals, BTTS, and Over 10.5 Corners picks for Sydney FC & Victory.',
    keywords:
      'a league predictions today, australian a league betting tips, sydney fc prediction, melbourne victory tips, a league over 2.5 goals',
    canonicalPath: '/australian-a-league-predictions',
  },
  '/today-predictions': {
    title: "Today's Football Predictions: Daily AI Tips & Odds",
    description:
      "Free football predictions for today's fixtures. Verified Expected Goals (xG) models, 1X2 win probabilities, BTTS tips, and banker picks updated hourly.",
    keywords:
      'todays football predictions, football predictions today, soccer tips today, high confidence forecasts today, match predictions today, banker bets today',
    canonicalPath: '/today-predictions',
  },
  '/2-odds-predictions': {
    title: 'Daily 2.00+ Combined Odds Predictions & Rollover',
    description:
      'Free 2.00 and 3.00 combined odds football predictions today. High-consensus 2-leg doubles and interactive 5-day rollover compounding calculator.',
    keywords:
      '2 odds predictions today, 2 odds predictions, daily 2 odds rollover tips, 2 odds double today',
    canonicalPath: '/2-odds-predictions',
  },
  '/5-odds-predictions': {
    title: 'Daily 5.00x & 10.00x Combined Odds Multi-Match Slips',
    description:
      'Free 5.00 and 10.00 combined odds football accumulator predictions today. Curated 4-fold and 5-fold multi-match tickets with high AI consensus.',
    keywords:
      '5 odds predictions today, daily 5 odds tips, 10 odds predictions, 5 odds accumulator tips, 10 odds slip today',
    canonicalPath: '/5-odds-predictions',
  },
  '/dashboard': {
    title: 'Saved Watchlist & Personal Feed | PredictPro Intelligence',
    description:
      'Manage your saved football clubs, leagues, and bookmarked educational articles in your personal PredictPro Intelligence workspace.',
    keywords: 'saved football watchlist, bookmarked analytics articles, club analytics dashboard',
    canonicalPath: '/dashboard',
    noIndex: true,
  },
  '/preferences': {
    title: 'Display Preferences & Language Settings | PredictPro',
    description:
      'Configure your PredictPro Intelligence language, timezone, league preferences, and optional notification controls.',
    keywords: 'predictpro preferences, language settings, notification preferences',
    canonicalPath: '/preferences',
    noIndex: true,
  },
  '/performance': {
    title: 'Football Betting Performance & ROI Tracker | PredictPro',
    description:
      'Verified PredictPro AI model performance analytics. Inspect historical strike rates, Brier calibration scores, league-by-league accuracy, and +EV yield.',
    keywords:
      'ai football model accuracy, prediction strike rate, football betting roi performance, brier score calibration',
    canonicalPath: '/performance',
  },
  '/teams': {
    title: 'Club Expected Goals (xG) & FDR Hub | PredictPro',
    description:
      'Explore rolling 5-match xG vs xGA trendlines, Home vs Away Poisson splits, 6-axis tactical DNA profiles, and 5-match Fixture Difficulty Ratings.',
    keywords:
      'club xg stats, fixture difficulty rating fdr, football team poisson ratings, club elo ratings, expected goals per 90',
    canonicalPath: '/teams',
  },
  '/slip-generator': {
    title: 'Smart Bet Slip Generator & Booking Code Converter',
    description:
      'Generate custom 2.00 to 50.00+ odds AI football accumulator slips and convert booking codes across SportyBet, 1xBet, Bet9ja, Betway, and Betika.',
    keywords:
      'smart bet slip generator, sportybet code converter, 1xbet booking code today, bet9ja booking code converter, ai football slip builder',
    canonicalPath: '/slip-generator',
  },
  '/booking-codes': {
    title: 'Daily Football Booking Codes & Slips | PredictPro',
    description:
      'Copy verified daily AI football booking codes for SportyBet, 1xBet, Bet9ja, Betway, and Betika with 1-click slip loading and Poisson probabilities.',
    keywords:
      'football booking codes today, sportybet booking code today, 1xbet coupon code today, bet9ja booking code today, free sure booking codes',
    canonicalPath: '/booking-codes',
  },
  '/code-converter': {
    title: 'Universal Bet Code Converter: SportyBet & Bet9ja',
    description:
      'Free universal football bet code converter. Instantly translate accumulator booking codes between SportyBet, 1xBet, Bet9ja, Betway, and Betika.',
    keywords:
      'bet code converter, convert sportybet to 1xbet, convert bet9ja to sportybet, universal booking code converter, football slip converter',
    canonicalPath: '/code-converter',
  },
  '/booking-code-converter': {
    title: 'Universal Bet Booking Code Converter: 7 Bookmakers',
    description:
      'Translate football booking codes across SportyBet, 1xBet, Bet9ja, Betway, Betika, SportPesa & Mozzart with 1-click market equivalence mapping.',
    keywords:
      'booking code converter, sportybet to 1xbet code converter, bet9ja booking code translator, convert bet codes free',
    canonicalPath: '/booking-code-converter',
  },
  '/referee-stats-predictions': {
    title: 'Referee Card Stats, VAR & Bookings Predictions Today',
    description:
      'Daily football referee card statistics, yellow/red card averages per 90, fouls-per-tackle ratios, and VAR penalty probabilities across 40+ leagues.',
    keywords:
      'referee card stats, referee yellow card averages, var penalty statistics, over 3.5 cards predictions today',
    canonicalPath: '/referee-stats-predictions',
  },
  '/jackpot-generator': {
    title: '17-Game Mega & Midweek Jackpot Generator | PredictPro',
    description:
      'Generate mathematical 3^D × 2^T double and triple wheeling combinations for 17-game Mega and 13/15-game Midweek Jackpots on SportPesa, Betika & Mozzart.',
    keywords:
      'mega jackpot combination generator, 17 games jackpot solver, sportpesa jackpot generator, betika midweek jackpot combinations',
    canonicalPath: '/jackpot-generator',
  },
  '/in-play-predictions': {
    title: 'Live In-Play Football Predictions & Next-Goal Radar',
    description:
      'Real-time in-play football predictions, Attacking Pressure Per Minute (APPM) momentum spikes, and live next-goal Poisson probabilities.',
    keywords:
      'in-play football predictions, live next goal predictor, live soccer momentum radar, in-play betting tips',
    canonicalPath: '/in-play-predictions',
  },
  '/live-multiview': {
    title: 'Multi-Match Live Command Grid | 2x2 Pitch Tracker',
    description:
      'Monitor up to 4 live football matches simultaneously in a 2×2 tactical grid with real-time xG, momentum swings, and instant odds alerts.',
    keywords:
      'live football multiview, 4 match live scoreboard, in-play xG command center, multi match tracker',
    canonicalPath: '/live-multiview',
  },
  '/closing-line-value': {
    title: 'Closing Line Value (CLV) & Steam Move Radar | PredictPro',
    description:
      'Track opening vs current bookmaker odds, sharp syndicate steam moves, and positive Closing Line Value (CLV%) across global football markets.',
    keywords:
      'closing line value clv scanner, sharp steam moves football, pinnacle closing line odds, beat closing line',
    canonicalPath: '/closing-line-value',
  },
  '/sgp-builder': {
    title: 'Same-Game Parlay (SGP) Copula Lab | PredictPro',
    description:
      'Build mathematically correlated Same-Game Parlays (SGP) using Gaussian Copula joint probability pricing to expose bookmaker Bet Builder mispricings.',
    keywords:
      'same game parlay sgp builder, gaussian copula bet builder, correlated parlay calculator, football sgp fair odds',
    canonicalPath: '/sgp-builder',
  },
  '/pitch-telemetry': {
    title: '2D Pitch Shot Map, xT Grid & Pass Network Telemetry',
    description:
      'Interactive 2D football pitch telemetry featuring shot-quality xG maps, 12×8 Expected Threat (xT) zone grids, and PPDA pressing lines.',
    keywords:
      '2d football shot map, expected threat xt grid, passing network soccer, ppda pressing stats',
    canonicalPath: '/pitch-telemetry',
  },
  '/xpts-standings': {
    title: 'Expected Points (xPTS) Justice & Regression Radar',
    description:
      'Compare actual league points against simulated Expected Points (xPTS) and Expected Goal Difference (xGD) to spot mean-reversion value.',
    keywords:
      'expected points xpts table, premier league justice table, understat xpts standings, xg regression teams',
    canonicalPath: '/xpts-standings',
  },
  '/bracket-simulator': {
    title: 'Tournament Knockout Bracket & Title Odds Simulator',
    description:
      'Simulate full Round of 16, Quarter-Final, Semi-Final, and Final knockout brackets using Bivariate Poisson and ELO tie progression probabilities.',
    keywords:
      'champions league bracket simulator, world cup knockout bracket predictor, tournament tree simulator',
    canonicalPath: '/bracket-simulator',
  },
  '/in-play-edge': {
    title: 'In-Play Momentum & Late-Goal Radar | Live xG Pressure',
    description:
      "Scan live football matches in the 70'–90'+ window with surging Attacking Pressure Index, corners, and shots on target for late-goal edges.",
    keywords:
      'late goal scanner 75 minute, in-play late goal predictions, live momentum radar football, over 0.5 late goals',
    canonicalPath: '/in-play-edge',
  },
  '/social-card-studio': {
    title: 'Social Slip & Match Card Studio | High-DPI PNG Exporter',
    description:
      'Create high-resolution 1080×1350 and 1080×1920 social media prediction and winning slip cards for WhatsApp, Telegram, and X.',
    keywords:
      'social bet slip generator, football prediction card maker, telegram bet slip png studio',
    canonicalPath: '/social-card-studio',
  },
  '/tournament-simulator': {
    title: 'Monte Carlo Tournament Group Simulator | 10,000 Runs',
    description:
      'Run 10,000 Monte Carlo group stage simulations to calculate exact Top-2 qualification, group winner, and wildcard advancement probabilities.',
    keywords:
      'tournament group simulator, monte carlo football group predictor, qualification probability calculator',
    canonicalPath: '/tournament-simulator',
  },
  '/bet-tracker': {
    title: 'Bet Tracker & ROI Ledger | ESPN Auto-Grade | PredictPro',
    description:
      'Track your football bets, bankroll equity curve, ROI%, Yield%, and Closing Line Value with 1-click live ESPN scoreboard auto-settlement.',
    keywords:
      'personal bet tracker, sports betting roi ledger, bankroll equity curve tracker, auto settle football bets',
    canonicalPath: '/bet-tracker',
  },
  '/set-piece-specialists': {
    title: 'Penalty Takers, Free-Kick & Corner Threat Hub | PredictPro',
    description:
      'Club-by-club directory of primary penalty takers, direct free-kick specialists, corner delivery accuracy, and center-back aerial xG threat.',
    keywords:
      'football penalty takers list, direct free kick specialists, corner header threat stats, set piece xg',
    canonicalPath: '/set-piece-specialists',
  },
  '/sharp-money-splits': {
    title: 'Sharp Money, Public Splits & Reverse Line Movement',
    description:
      'Compare public ticket % vs actual money handle % to detect Reverse Line Movement (RLM) and professional syndicate positions.',
    keywords:
      'sharp money splits football, public betting percentages soccer, reverse line movement rlm scanner',
    canonicalPath: '/sharp-money-splits',
  },
  '/injury-lineup-impact': {
    title: 'Confirmed Lineups, Key Injuries & xG Impact Analyzer',
    description:
      'Quantify how confirmed starting XI rotations, key player injuries, and red-card suspensions shift team Expected Goals (xG) and fair odds.',
    keywords:
      'confirmed football lineups today, injury suspension xg impact, missing players betting impact',
    canonicalPath: '/injury-lineup-impact',
  },
  '/stadium-altitude-weather': {
    title: 'Stadium Altitude, Weather & Fatigue xG Modifiers',
    description:
      'Analyze how high stadium elevation, heavy precipitation, wind speed, turf surface, and air travel distance impact match goal totals.',
    keywords:
      'stadium altitude football stats, weather impact on over under 2.5 goals, travel fatigue soccer',
    canonicalPath: '/stadium-altitude-weather',
  },
  '/tactical-mismatch-matrix': {
    title: 'Tactical Style Mismatch, PPDA & Coaching DNA Matrix',
    description:
      'Evaluate tactical matchups between High-Press (PPDA), Low-Block Counter, Possession Build-Up, and Direct Transition football systems.',
    keywords:
      'football tactical mismatch matrix, ppda pressing stats, high press vs low block analysis',
    canonicalPath: '/tactical-mismatch-matrix',
  },
  '/referrals': {
    title: 'Viral Referral Hub & VIP Coin Rewards | PredictPro',
    description:
      'Share your referral code or prediction slips on WhatsApp and Telegram to unlock milestone badges and Pro analytical features for free.',
    keywords:
      'predictpro referrals, earn free vip football predictions, share bet slips rewards',
    canonicalPath: '/referrals',
  },
  '/community-slips': {
    title: 'Community Copy-Bet Feed & Verified Slip Leaderboard',
    description:
      'Browse and 1-click copy the highest-rated community accumulator slips and verified multi-bookmaker booking codes.',
    keywords:
      'community football bet slips, copy winning accumulator codes, upvoted soccer slips today',
    canonicalPath: '/community-slips',
  },
  '/pick-em-challenge': {
    title: "Daily 5-Match Pick'em Challenge & Coin Leaderboard",
    description:
      "Lock in your daily 5-match football predictions for free, build winning streaks, and climb the seasonal Pick'em leaderboard.",
    keywords:
      'free football pick em challenge, daily 5 match prediction game, soccer prediction contest',
    canonicalPath: '/pick-em-challenge',
  },
  '/alert-center': {
    title: 'Match Notification Preferences | PredictPro Intelligence',
    description:
      'Configure optional browser alerts for scheduled match kickoffs and data updates on PredictPro Intelligence.',
    keywords: 'match notifications, browser alert settings, predictpro alerts',
    canonicalPath: '/alert-center',
    noIndex: true,
  },
  '/cashout-calculator': {
    title: 'Acca Cash-Out & Live Hedge Calculator | Equity Auditor',
    description:
      'Calculate the exact live counter-hedge stake on the final leg of your accumulator to equalize net return across outcomes.',
    keywords:
      'acca cash out calculator, hedge final leg parlay calculator, counter hedge stake calculator',
    canonicalPath: '/cashout-calculator',
  },
  '/arbitrage-finder': {
    title: 'Multi-Bookmaker Pricing & Margin Matrix | PredictPro',
    description:
      'Compare 2-way and 3-way cross-market implied probability margins with proportional stake rounding (Nearest 1, 5, 10, 50, 100).',
    keywords:
      'implied probability finder, football margin matrix, 3 way odds comparison, proportional stake rounding',
    canonicalPath: '/arbitrage-finder',
  },
  '/player-props': {
    title: 'Player Shots on Target & Referee Cards | PredictPro',
    description:
      'Quantitative football player prop models covering 1+ and 2+ Shots on Target (SOT), Fouls Committed per 90, To Be Booked, and Referee strictness.',
    keywords:
      'player shots on target predictions, player fouls per 90 stats, player to be booked tips, custom sot poisson calculator',
    canonicalPath: '/player-props',
  },
  '/rollover-challenge': {
    title: 'Compound Rollover & Profit-Skim Simulator | PredictPro',
    description:
      'Plan a 3-to-14 day compound rollover challenge with automated daily profit skimming to protect your starting bankroll while scaling returns.',
    keywords:
      'compound rollover calculator, profit skim betting ladder, 7 day 1.50 odds rollover planner',
    canonicalPath: '/rollover-challenge',
  },
  '/asian-handicap-calculator': {
    title: 'Quarter-Ball Asian Handicap Split Matrix | PredictPro',
    description:
      'Calculate exact half-win, half-push, half-loss, and full-payout scenarios across ±0.25, ±0.50, ±0.75, and ±1.25 Asian Handicap lines.',
    keywords:
      'quarter ball asian handicap calculator, -0.25 -0.75 asian handicap explained, split stake handicap matrix',
    canonicalPath: '/asian-handicap-calculator',
  },
  '/syndicate-pools': {
    title: '17-Game Jackpot Syndicate & Mini-Leagues | PredictPro',
    description:
      'Join or create collaborative 17-game Mega Jackpot wheeling syndicates to fund multi-double and triple permutations with proportional payouts.',
    keywords:
      'jackpot syndicate pools, 17 game mega jackpot syndicate, group football prediction pools',
    canonicalPath: '/syndicate-pools',
  },
  '/corner-stats-scanner': {
    title: 'Corner Tempo & 1st-Half Corners Scanner | PredictPro',
    description:
      'Model match corner totals (Over 8.5, 9.5, 10.5, 11.5), 1st-half vs 2nd-half corner splits, and Asian Team Corner handicaps.',
    keywords:
      'corner kick stats scanner, over 9.5 corners poisson model, 1st half corners predictions, wing attack width stats',
    canonicalPath: '/corner-stats-scanner',
  },
  '/cash-out-calculator': {
    title: 'Cash-Out Equity & Live Hedge Optimizer | PredictPro',
    description:
      'Audit any bookmaker cash-out offer against true mathematical ticket equity and optimal partial/full lay hedge sizing.',
    keywords:
      'cash out equity calculator, bookmaker cash out margin auditor, hold vs cash out expected value',
    canonicalPath: '/cash-out-calculator',
  },
  '/referee-stats-scanner': {
    title: 'Referee Discipline, Yellow/Red Card & Booking Matrix',
    description:
      'Analyze referee yellow/red card averages, fouls-per-card thresholds, derby hostility multipliers, and Over 3.5 / 4.5 booking points EV.',
    keywords:
      'referee stats scanner, yellow cards per game referee, booking points calculator football, derby card predictions',
    canonicalPath: '/referee-stats-scanner',
  },
  '/player-props-lab': {
    title: 'Player Shots on Target & Goal Lab | PredictPro',
    description:
      'Calculate true Poisson probabilities and fair odds for Player 1+, 2+, and 3+ Shots on Target, Anytime Goalscorer, and 1+ Assist props.',
    keywords:
      'player shots on target lab, 1+ 2+ sot poisson calculator, anytime goalscorer fair odds, player prop +ev scanner',
    canonicalPath: '/player-props-lab',
  },
  '/trixie-yankee-calculator': {
    title: 'System Bet & Permutation Simulator: Trixie & Yankee',
    description:
      'Simulate every winning/losing leg scenario across Trixie (4 bets), Patent (7), Yankee (11), Lucky 15 (15), Canadian (26), and Heinz (57).',
    keywords:
      'trixie yankee calculator, lucky 15 system bet simulator, heinz bet permutation table, round robin football calculator',
    canonicalPath: '/trixie-yankee-calculator',
  },
  '/tanzania-premier-league-predictions': {
    title: 'Tanzania NBC Premier League Predictions: Simba & Yanga',
    description:
      'Daily Tanzania NBC Premier League (Ligi Kuu Bara) AI football predictions, xG stats, and H2H odds for Simba SC, Young Africans (Yanga) & Azam FC.',
    keywords:
      'tanzania premier league predictions, ligi kuu bara tips today, simba sc vs yanga prediction, nbc premier league odds',
    canonicalPath: '/tanzania-premier-league-predictions',
  },
  '/ghana-premier-league-predictions': {
    title: 'Ghana Premier League Predictions: Kotoko & Hearts',
    description:
      'Daily Ghana Premier League (GPL) AI football predictions, home fortress xG models, and Under 2.5 tips for Asante Kotoko, Hearts of Oak & Medeama.',
    keywords:
      'ghana premier league predictions, gpl betting tips today, asante kotoko vs hearts of oak prediction',
    canonicalPath: '/ghana-premier-league-predictions',
  },
  '/morocco-botola-pro-predictions': {
    title: 'Morocco Botola Pro Predictions: Raja, Wydad & FAR',
    description:
      'Daily Morocco Botola Pro Inwi AI football predictions, defensive xGA models, and Casablanca derby tips for Raja CA, Wydad AC & AS FAR.',
    keywords:
      'morocco botola pro predictions, raja vs wydad casablanca tips, botola pro betting tips today',
    canonicalPath: '/morocco-botola-pro-predictions',
  },
  '/caf-champions-league-predictions': {
    title: 'CAF Champions League Predictions: Al Ahly & Sundowns',
    description:
      'CAF Champions League and Confederation Cup AI predictions, home altitude/travel xG modifiers, and knockout odds for Al Ahly, Sundowns & Esperance.',
    keywords:
      'caf champions league predictions, african club football tips, al ahly mamelodi sundowns prediction',
    canonicalPath: '/caf-champions-league-predictions',
  },
  '/uganda-premier-league-predictions': {
    title: 'Uganda Premier League Predictions: Vipers & KCCA FC',
    description:
      'Daily StarTimes Uganda Premier League (UPL) AI football predictions, 1X2 banker picks, and Under 2.5 stats for Vipers SC, KCCA FC & SC Villa.',
    keywords:
      'uganda premier league predictions, upl betting tips today, vipers sc vs kcca prediction',
    canonicalPath: '/uganda-premier-league-predictions',
  },
  '/k-league-predictions': {
    title: 'South Korea K League 1 Predictions: Ulsan & FC Seoul',
    description:
      'Daily South Korea Hana 1Q K League 1 AI football predictions, early-kickoff Over 2.5 goals, BTTS, and corner projections for Ulsan HD & Jeonbuk.',
    keywords:
      'k league 1 predictions, korean football betting tips, ulsan hd fc seoul prediction today',
    canonicalPath: '/k-league-predictions',
  },
  '/tipsters': {
    title: 'Verified Football Tipsters & ROI Leaderboard | PredictPro',
    description:
      'Follow verified quantitative football analysts and community tipsters ranked by transparent strike rate, yield, and Closing Line Value (CLV).',
    keywords: 'verified football tipsters, roi leaderboard, clv sports analysts',
    canonicalPath: '/tipsters',
  },
  '/ahrefs-opportunities': {
    title: 'Ahrefs 12-Pillar Organic Search & Technical SEO Hub',
    description:
      'Complete 12-pillar organic search intelligence, competitor keyword gap benchmarks, and live IndexNow verification.',
    keywords: 'ahrefs seo audit, organic search intelligence, indexnow verification',
    canonicalPath: '/ahrefs-opportunities',
  },
  '/auth': {
    title: 'Sign In or Create Account — PredictPro AI Football Hub',
    description:
      'Sign in to your PredictPro account to sync custom accumulators, favorite leagues, bankroll tracking, and real-time AI match alerts across devices.',
    keywords: 'predictpro login, sign in predictpro, football predictions account',
    canonicalPath: '/auth',
    noIndex: true,
  },
  '/admin-dashboard': {
    title: 'PredictPro Admin Dashboard Console',
    description: 'Internal administrative dashboard for PredictPro user telemetry, prediction settlement, and live operations.',
    keywords: 'predictpro admin dashboard',
    canonicalPath: '/admin-dashboard',
    noIndex: true,
  },
  '/admin-panel': {
    title: 'PredictPro Admin Control Panel',
    description: 'Internal administrative control panel for PredictPro platform governance, match ingestion, and diagnostics.',
    keywords: 'predictpro admin panel',
    canonicalPath: '/admin-panel',
    noIndex: true,
  },
  '/admin/users': {
    title: 'PredictPro User Telemetry & Role Audit',
    description: 'Internal administrative user telemetry and role management view for PredictPro operators.',
    keywords: 'predictpro admin users',
    canonicalPath: '/admin/users',
    noIndex: true,
  },
  '/admin': {
    title: 'PredictPro Admin & Model Telemetry Console',
    description:
      'Administrative control center for PredictPro model calibration, fixture ingestion, and platform telemetry.',
    keywords: 'predictpro admin',
    canonicalPath: '/admin',
    noIndex: true,
  },
  '/adsense-policy-checker': {
    title: 'AdSense Policy & Build Compliance Checker | PredictPro',
    description:
      'Real-time Google AdSense Program Policy compliance checker auditing prohibited content, ad placement density, and pop-up governance on PredictPro.',
    keywords: 'adsense policy checker, predictpro compliance audit',
    canonicalPath: '/adsense-policy-checker',
    noIndex: true,
  },
  '/pro-command-center': {
    title: 'Pro Matchday Command Center & SGP Builder | PredictPro',
    description:
      'Unified football intelligence command center combining 2D pitch shot maps, 12-zone xT, referee card matrices, SGP Copula builders, and steam alerts.',
    keywords: 'pro matchday command center, 2d pitch shot map, same game parlay builder',
    canonicalPath: '/pro-command-center',
  },
  '/btts-no-predictions': {
    title: 'BTTS No (NG) Predictions & Clean Sheet Picks | PredictPro',
    description:
      'Daily Both Teams Not to Score (BTTS No / NG) football predictions powered by Poisson clean sheet probabilities and defensive xGA rankings.',
    keywords: 'btts no predictions today, ng football tips, both teams not to score, clean sheet predictions',
    canonicalPath: '/btts-no-predictions',
  },
  '/multigoals-predictions': {
    title: 'Multigoals Predictions (1-3, 2-4 & 2-5) | PredictPro',
    description:
      'Daily Multigoals 1-3, 2-4, and 2-5 football predictions summing exact Bivariate Poisson goal bands across 40+ domestic and continental leagues.',
    keywords: 'multigoals predictions today, 1-3 multigoals tips, 2-4 goals predictions, poisson goal bands',
    canonicalPath: '/multigoals-predictions',
  },
  '/under-3-5-goals-predictions': {
    title: 'Under 3.5 Goals Predictions & Safe Acca Picks | PredictPro',
    description:
      'High-probability Under 3.5 goals football predictions isolating low-tempo fixtures under 2.45 combined Expected Goals (xG) for multi-match slips.',
    keywords: 'under 3.5 goals predictions today, under 3.5 tips, safe goal ceiling accumulator picks',
    canonicalPath: '/under-3-5-goals-predictions',
  },
  '/home-win-predictions': {
    title: 'Home Win (1) Predictions & Fortress Picks | PredictPro',
    description:
      'Daily Home Win (1) football predictions identifying strong home advantage favorites backed by rolling npxG differentials and Elo ratings.',
    keywords: 'home win predictions today, home team to win tips, 1x2 home banker predictions',
    canonicalPath: '/home-win-predictions',
  },
  '/away-win-predictions': {
    title: 'Away Win (2) Predictions & Road Value Picks | PredictPro',
    description:
      'Daily Away Win (2) football predictions isolating superior road favorites and mispriced +EV away odds across 40+ leagues.',
    keywords: 'away win predictions today, away team to win tips, road favorite predictions, +ev away odds',
    canonicalPath: '/away-win-predictions',
  },
  '/win-and-over-1-5-predictions': {
    title: 'Win & Over 1.5 Goals Combo Predictions | PredictPro',
    description:
      'Daily Home or Away Win & Over 1.5 Goals football combo predictions calculated by excluding narrow 1-0 scorelines in the Poisson matrix.',
    keywords: 'win and over 1.5 goals predictions, home win over 1.5 tips, away win over 1.5 combo picks',
    canonicalPath: '/win-and-over-1-5-predictions',
  },
  '/laliga-2-predictions': {
    title: 'Spanish LaLiga 2 Predictions & Segunda xG | PredictPro',
    description:
      'Daily Spanish LaLiga 2 (Segunda División) predictions, Under 2.5 defensive models, and 1X2 value odds filtered strictly by competition ID.',
    keywords: 'laliga 2 predictions, spanish segunda division tips, laliga 2 under 2.5 predictions',
    canonicalPath: '/laliga-2-predictions',
  },
  '/efl-league-one-predictions': {
    title: 'EFL League One Predictions & English Tips | PredictPro',
    description:
      'Daily English EFL League One predictions, home fortress xG projections, and BTTS tips across all 24 League One clubs.',
    keywords: 'efl league one predictions, english league 1 tips, league one accumulator picks today',
    canonicalPath: '/efl-league-one-predictions',
  },
  '/afc-champions-league-predictions': {
    title: 'AFC Champions League Elite AI Predictions | PredictPro',
    description:
      'AFC Champions League Elite predictions with Asian club xG models, travel modifiers, and knockout odds for Al Hilal, Al Nassr & Yokohama.',
    keywords: 'afc champions league predictions, asian champions league tips, acl elite odds today',
    canonicalPath: '/afc-champions-league-predictions',
  },
  '/copa-del-rey-predictions': {
    title: 'Copa del Rey Predictions & Spanish Cup Odds | PredictPro',
    description:
      'Spanish Copa del Rey match predictions factoring squad rotation xG, upset risk alerts, and knockout qualification probabilities.',
    keywords: 'copa del rey predictions, spanish cup betting tips, copa del rey knockout odds',
    canonicalPath: '/copa-del-rey-predictions',
  },
  '/dfb-pokal-predictions': {
    title: 'DFB-Pokal Predictions & German Cup AI Tips | PredictPro',
    description:
      'German DFB-Pokal knockout predictions combining Bundesliga vs 2. Bundesliga xG mismatches, Over 2.5 goal trends, and cup upset angles.',
    keywords: 'dfb pokal predictions, german cup betting tips, dfb pokal over 2.5 goals picks',
    canonicalPath: '/dfb-pokal-predictions',
  },
  '/coppa-italia-predictions': {
    title: 'Coppa Italia Predictions & Italian Cup Tips | PredictPro',
    description:
      'Italian Coppa Italia football predictions analyzing defensive xGA, tactical low blocks, and 90-minute vs extra-time progression probabilities.',
    keywords: 'coppa italia predictions, italian cup betting tips, coppa italia knockout odds',
    canonicalPath: '/coppa-italia-predictions',
  },
  '/uefa-nations-league-predictions': {
    title: 'UEFA Nations League Predictions & xG Tips | PredictPro',
    description:
      'Daily UEFA Nations League international match predictions, tactical Elo ratings, xG models, and Poisson goal distributions across Leagues A–D.',
    keywords: 'uefa nations league predictions, nations league betting tips, international football xg picks',
    canonicalPath: '/uefa-nations-league-predictions',
  },
  '/2-bundesliga-predictions': {
    title: '2. Bundesliga Predictions, Standings & xG | PredictPro',
    description:
      'German 2. Bundesliga football predictions, high-scoring Over 2.5 trends, promotion race xPTS standings, and Poisson BTTS probabilities.',
    keywords: '2 bundesliga predictions, german bundesliga 2 tips, 2 bundesliga over 2.5 btts picks',
    canonicalPath: '/2-bundesliga-predictions',
  },
  '/serie-b-predictions': {
    title: 'Italian Serie B Predictions, Tables & xG | PredictPro',
    description:
      'Italian Serie B football predictions, tight Under 2.5 defensive profiles, promotion playoff xPTS models, and 1X2 value odds.',
    keywords: 'serie b predictions, italian serie b betting tips, serie b under 2.5 goals picks',
    canonicalPath: '/serie-b-predictions',
  },
  '/ligue-2-predictions': {
    title: 'French Ligue 2 Predictions & Under 2.5 xG | PredictPro',
    description:
      'French Ligue 2 football predictions, defensive clean-sheet models, Under 2.5 goal expectancy ratings, and 1X2 statistical picks.',
    keywords: 'ligue 2 predictions, french ligue 2 tips, ligue 2 under 2.5 goals predictions',
    canonicalPath: '/ligue-2-predictions',
  },
  '/efl-league-two-predictions': {
    title: 'EFL League Two Predictions & English Tips | PredictPro',
    description:
      'English EFL League Two predictions across all 24 clubs, home fortress xG models, set-piece ratings, and weekend accumulator tips.',
    keywords: 'efl league two predictions, english league 2 tips, league two accumulator picks',
    canonicalPath: '/efl-league-two-predictions',
  },
  '/over-0-5-goals-predictions': {
    title: 'Over 0.5 Goals Predictions & Acca Anchors | PredictPro',
    description:
      'High-probability Over 0.5 Goals football predictions ranked by 6x6 Bivariate Poisson scoreline probabilities and non-0-0 shot metrics.',
    keywords: 'over 0.5 goals predictions, over 0.5 goals tips today, rollover over 0.5 football picks',
    canonicalPath: '/over-0-5-goals-predictions',
  },
  '/double-chance-and-under-3-5-predictions': {
    title: 'Double Chance & Under 3.5 Goals Picks | PredictPro',
    description:
      'Quantitative 1X & Under 3.5 and X2 & Under 3.5 combo predictions computed from bivariate Poisson score matrices for balanced odds.',
    keywords: 'double chance and under 3.5 predictions, 1x and under 3.5 tips, x2 and under 3.5 picks',
    canonicalPath: '/double-chance-and-under-3-5-predictions',
  },
  '/home-over-1-5-goals-predictions': {
    title: 'Home Team Over 1.5 Goals Predictions & xG | PredictPro',
    description:
      'Daily Home Over 1.5 Goals team total predictions backed by attacking home xG, opponent away xGA, and 6x6 Poisson scoring curves.',
    keywords: 'home team over 1.5 goals predictions, home over 1.5 tips, team goals football picks',
    canonicalPath: '/home-over-1-5-goals-predictions',
  },
};


/**
 * Normalizes page <title> to strictly <= 70 characters for SERP & OpenGraph display.
 */
export function normalizeSEOTitle(raw: string): string {
  const text = (raw || '').trim();
  if (text.length <= 70) return text;
  const withoutBrand = text.replace(/\s*[|—-]\s*PredictPro.*$/i, '').trim();
  if (withoutBrand.length <= 70 && withoutBrand.length >= 10) {
    if (withoutBrand.length + 13 <= 70) {
      return `${withoutBrand} | PredictPro`;
    }
    return withoutBrand;
  }
  let truncated = text.slice(0, 67);
  const lastSpace = truncated.lastIndexOf(' ');
  if (lastSpace > 30) {
    truncated = truncated.slice(0, lastSpace).replace(/[,:&|—-]+$/, '');
  }
  return truncated.trim();
}

/**
 * Normalizes meta & WebPage schema description to 120–155 chars (strictly <= 155 chars for Ahrefs Site Audit).
 */
export function normalizeSEODescription(raw: string, lang: SupportedLanguage = 'en'): string {
  let text = (raw || '').trim();

  if (text.length > 155) {
    let truncated = text.slice(0, 152);
    const lastSpace = truncated.lastIndexOf(' ');
    if (lastSpace > 120) {
      truncated = truncated.slice(0, lastSpace).replace(/[,:;]+$/, '');
    }
    text = `${truncated}...`;
  } else if (text.length < 115) {
    const cleanBase = text.replace(/[.\s]+$/, '');
    const suffixes: Record<SupportedLanguage, string> = {
      es: ' Predicciones de fútbol con IA, estadísticas xG y cuotas H2H.',
      fr: ' Pronostics foot quotidiens IA, stats xG et cotes H2H en direct.',
      pt: ' Palpites diários de futebol com IA, estatísticas xG e cotes H2H.',
      sw: ' Utabiri wa kila siku wa mpira kwa AI, takwimu za xG na odds.',
      ar: ' توقعات يومية بالذكاء الاصطناعي وإحصائيات xG ونسب H2H.',
      de: ' Tägliche KI Fußball-Vorhersagen, Poisson xG-Statistiken & H2H-Quoten.',
      en: ' Daily AI football predictions, Poisson xG stats & H2H odds.',
    };
    const suffix = suffixes[lang] || suffixes.en;
    const combined = `${cleanBase}.${suffix}`;
    text = combined.length > 155 ? `${combined.slice(0, 152)}...` : combined;
  }

  return text;
}

/**
 * Builds structured BreadcrumbList items from a canonical path and page title.
 */
export function deriveRouteBreadcrumbs(
  canonicalPath: string,
  pageTitle: string
): SEOBreadcrumbItem[] {
  const clean = canonicalPath.replace(/^\/+/, '').replace(/\/+$/, '');
  if (!clean) {
    return [{ name: 'Home', item: '/' }];
  }

  const parts = clean.split('/');
  const list: SEOBreadcrumbItem[] = [{ name: 'Home', item: '/' }];
  let acc = '';

  for (let i = 0; i < parts.length; i++) {
    const part = parts[i];
    acc += `/${part}`;

    if (i === parts.length - 1 && pageTitle) {
      const cleanName = pageTitle.replace(/\s*\|\s*PredictPro.*$/i, '').trim();
      list.push({
        name: cleanName.length <= 42 ? cleanName : `${cleanName.slice(0, 39)}...`,
        item: acc,
      });
    } else {
      const readable = part
        .replace(/-/g, ' ')
        .replace(/\b\w/g, (c) => c.toUpperCase())
        .replace(/\bBtts\b/i, 'BTTS')
        .replace(/\bH2h\b/i, 'H2H')
        .replace(/\bEpl\b/i, 'EPL')
        .replace(/\bKpl\b/i, 'KPL')
        .replace(/\bUcl\b/i, 'UCL')
        .replace(/\bSeo\b/i, 'SEO')
        .replace(/\bAi\b/i, 'AI')
        .replace(/\bUs\b/i, 'US');
      list.push({ name: readable, item: acc });
    }
  }

  return list;
}

const BLOG_SEO_TITLE_MAP: Record<string, string> = {
  'universal-bet-code-converter-sportybet-1xbet-bet9ja': 'Universal Football Booking Code Converter Guide',
  'bivariate-poisson-dixon-coles-score-matrix-guide': 'Bivariate Poisson & Dixon-Coles Score Matrix Guide',
  '2-score-correct-score-dutching-strategy': '2-Score Correct Score Dutching Strategy | PredictPro',
  'referee-cards-corners-prop-modeling': 'Referee Cards & Wing Corners Prop Modeling | PredictPro',
  'how-to-read-football-predictions': 'How to Read AI Football Predictions | PredictPro',
  'expected-goals-xg-betting-model-explained': 'Expected Goals (xG) & xGA Betting Model Explained',
  'halftime-fulltime-ht-ft-predictions-strategy': 'Half-Time / Full-Time (HT/FT) Strategy | PredictPro',
  'value-betting-explained': 'Value Betting in Football: +EV Guide | PredictPro',
  'asian-handicap-betting-explained': 'Asian Handicap Betting: -0.5 & -0.75 Lines Guide',
  'draw-no-bet-vs-double-chance-strategy': 'Draw No Bet vs Double Chance: Mathematical ROI Guide',
  'closing-line-value-clv-dropping-odds': 'Closing Line Value (CLV) & Dropping Odds Strategy',
  'bankroll-management-football': 'Bankroll Management & Kelly Criterion | PredictPro',
  'premier-league-prediction-guide-2026': 'Premier League 2026/27 AI Prediction & xG Guide',
  'champions-league-group-stage-tips': 'Champions League 36-Team Swiss Phase Betting Guide',
  'btts-over-under-strategy': 'BTTS & Over/Under 2.5 Poisson Stats | PredictPro',
  'kpl-betting-guide-kenya': 'Kenya Premier League (FKF) Guide 2026/27 | PredictPro',
  'accumulator-building-strategy': 'How to Build a 5-Fold Football Acca | PredictPro',
  'correct-score-prediction-tips': 'Correct Score Betting: Poisson Matrix Strategy Guide',
  'sportpesa-mega-jackpot-prediction-17-games': 'SportPesa Mega Jackpot 17-Game AI Strategy Guide',
  'us-soccer-betting-guide-mls-odds': 'US Soccer & MLS Betting Guide: Moneyline & Spreads',
  'european-second-division-xg-under-2-5-strategy': 'European 2nd Division xG & Under 2.5 Strategy | PredictPro',
  'double-chance-and-under-3-5-combo-betting-guide': 'Double Chance & Under 3.5 Combo Betting Guide | PredictPro',
};

/**
 * Resolves dynamic routes such as /predict/:matchSlug, /match/:matchSlug, and /blog/:slug
 */
function resolveDynamicRouteConfig(pathname: string): RouteSEOConfig {
  const cleanPath = pathname.replace(/\/+$/, '') || '/';

  if (ROUTE_SEO_REGISTRY[cleanPath]) {
    return ROUTE_SEO_REGISTRY[cleanPath];
  }

  // Dynamic Match Prediction Route: /predict/:matchSlug, /match/:matchSlug, or /matches/:matchSlug
  const matchRoute = cleanPath.match(/^\/(?:predict|matches?)\/([^/]+)$/i);
  if (matchRoute) {
    const slug = matchRoute[1];
    const withoutDate = slug.replace(/-\d{4}-\d{2}-\d{2}$/, '');
    const teams = withoutDate.split('-vs-');
    const formatTeam = (raw: string) =>
      raw
        .split('-')
        .map((w) => (w.length <= 3 && /^(fc|sc|ac|as|cf|fk|us|psg|ny|afc|tp|apr|kcb|kpl|rs|es|cr|mc|js|cs|far)$/i.test(w) ? w.toUpperCase() : w.charAt(0).toUpperCase() + w.slice(1)))
        .join(' ');

    if (teams.length === 2) {
      const home = formatTeam(teams[0]);
      const away = formatTeam(teams[1]);
      const primary = `${home} vs ${away} Match Analysis & xG`;
      const titleCandidate = primary.length <= 70 ? primary : `${home} vs ${away} Analysis & xG`;
      return {
        title: normalizeSEOTitle(titleCandidate),
        description: `${home} vs ${away} football match analysis: bivariate Poisson score probabilities, Expected Goals (xG), head-to-head form, and tactical metrics.`,
        keywords: `${home} vs ${away} stats, ${home} vs ${away} match analysis, ${home} ${away} xg, ${home} ${away} h2h`,
        // Always canonicalize /match/:slug to /predict/:slug to eliminate duplicate content
        canonicalPath: `/predict/${withoutDate}`,
        type: 'sports.event',
      };
    }
  }

  // Dynamic Beyond the Scoreline Episode Route: /beyond-the-scoreline/:episodeSlug
  const episodeRoute = cleanPath.match(/^\/beyond-the-scoreline\/([^/]+)$/i);
  if (episodeRoute) {
    const slug = episodeRoute[1];
    const humanized = slug
      .replace(/-/g, ' ')
      .replace(/\b\w/g, (c) => c.toUpperCase());
    return {
      title: normalizeSEOTitle(`${humanized} | Beyond the Scoreline`),
      description: `Educational football analytics briefing on ${humanized} from PredictPro Intelligence's Beyond the Scoreline series.`,
      keywords: `${slug.replace(/-/g, ' ')}, beyond the scoreline, football analytics education, expected goals`,
      canonicalPath: `/beyond-the-scoreline/${slug}`,
      type: 'article',
    };
  }

  // Dynamic Blog Post Route: /blog/:slug
  const blogRoute = cleanPath.match(/^\/blog\/([^/]+)$/i);
  if (blogRoute) {
    const slug = blogRoute[1];
    const humanized = slug
      .replace(/-/g, ' ')
      .replace(/\b\w/g, (c) => c.toUpperCase());
    return {
      title: normalizeSEOTitle(BLOG_SEO_TITLE_MAP[slug] || `${humanized} | Research Guide`),
      description: `Educational football analytics guide on ${humanized}. Explore Poisson goal modeling, Expected Goals (xG), and statistical evaluation.`,
      keywords: `${slug.replace(/-/g, ' ')}, football analytics guide, expected goals research`,
      canonicalPath: `/blog/${slug}`,
      type: 'article',
    };
  }

  // Dynamic Club Analytics Route: /teams/:teamSlug or /team/:teamSlug
  const teamRoute = cleanPath.match(/^\/teams?\/([^/]+)$/i);
  if (teamRoute) {
    const slug = teamRoute[1].toLowerCase();
    const humanized = slug
      .split('-')
      .filter(Boolean)
      .map((w) => (/^(fc|sc|ac|as|cf|psg)$/i.test(w) ? w.toUpperCase() : w.charAt(0).toUpperCase() + w.slice(1)))
      .join(' ');
    const withPredictPro = `${humanized} xG Stats & FDR | PredictPro`;
    const teamTitle = withPredictPro.length <= 70 ? withPredictPro : `${humanized} xG Stats & Poisson FDR`;
    return {
      title: normalizeSEOTitle(teamTitle),
      description: `${humanized} quantitative football profile: Expected Goals (xG/90), Bivariate Poisson attack & defense ratings, ELO strength, and 5-match FDR schedule.`,
      keywords: `${humanized.toLowerCase()} xg stats, ${humanized.toLowerCase()} fixture difficulty, ${humanized.toLowerCase()} poisson rating`,
      canonicalPath: `/teams/${slug}`,
    };
  }

  // Dynamic Player Profile Route: /players/:playerSlug
  const playerRoute = cleanPath.match(/^\/players\/([^/]+)$/i);
  if (playerRoute) {
    const slug = playerRoute[1].toLowerCase();
    const playerName = slug
      .split('-')
      .filter(Boolean)
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(' ');
    const rawTitle = `${playerName} Stats, xG & Form | PredictPro`;
    const playerTitle = rawTitle.length <= 70 ? rawTitle : `${playerName} xG & Performance Stats`;
    return {
      title: normalizeSEOTitle(playerTitle),
      description: `${playerName} football performance profile: xG/90 stats, shot volume, assists, form trajectory, and positional radar telemetry.`,
      keywords: `${playerName.toLowerCase()} player stats, ${playerName.toLowerCase()} xg stats, ${playerName.toLowerCase()} performance`,
      canonicalPath: `/players/${slug}`,
    };
  }

  // Fallback for any other route - generate distinctive, non-identical metadata
  const readableName = cleanPath
    .replace(/^\/+/, '')
    .replace(/[-/]/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .replace(/\bBtts\b/i, 'BTTS')
    .replace(/\bH2h\b/i, 'H2H')
    .replace(/\bEpl\b/i, 'EPL')
    .replace(/\bKpl\b/i, 'KPL')
    .replace(/\bUcl\b/i, 'UCL')
    .replace(/\bAi\b/i, 'AI');

  const fallbackTitle =
    cleanPath === '/'
      ? ROUTE_SEO_REGISTRY['/'].title
      : `${readableName} | PredictPro AI`;

  const fallbackDescription =
    cleanPath === '/'
      ? ROUTE_SEO_REGISTRY['/'].description
      : `Explore ${readableName} on PredictPro. Quantitative AI football predictions, Poisson match probabilities, Expected Goals (xG), and tactical betting insights.`;

  return {
    title: fallbackTitle,
    description: fallbackDescription,
    keywords: `${readableName.toLowerCase()}, football predictions, ai soccer tips, predictpro`,
    canonicalPath: cleanPath,
    type: 'website',
  };
}

export type SupportedLanguage = 'en' | 'sw' | 'fr' | 'es' | 'pt' | 'ar' | 'de';

export interface LocalizedRouteInfo {
  title?: string;
  description?: string;
  keywords?: string;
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
  'de',
  'de-DE',
  'de-AT',
  'de-CH',
  'it-IT',
  'nl-NL',
  'ar',
  'ar-EG',
  'ar-SA',
  'ar-AE',
  'ar-MA',
];

/**
 * Builds valid canonicalized or language-targeted URL for hreflang injection.
 * For x-default and default English, returns the clean canonical URL.
 * For regional/language versions, appends ?lang={code}.
 */
export function buildHreflangUrl(canonicalUrl: string, langOrLocale: string): string {
  if (langOrLocale === 'x-default' || langOrLocale === 'en') {
    return canonicalUrl;
  }
  try {
    const parsed = new URL(canonicalUrl);
    parsed.searchParams.set('lang', langOrLocale);
    return parsed.toString();
  } catch {
    const sep = canonicalUrl.includes('?') ? '&' : '?';
    return `${canonicalUrl}${sep}lang=${encodeURIComponent(langOrLocale)}`;
  }
}

/**
 * Prunes orphaned alternate hreflang links from document.head to prevent DOM pollution
 */
export function pruneAlternateHreflangTags(validHreflangs: Set<string>) {
  if (typeof document === 'undefined') return;
  const allAlternates = Array.from(
    document.head.querySelectorAll('link[rel="alternate"][hreflang]')
  ) as HTMLLinkElement[];
  for (const link of allAlternates) {
    const lang = link.getAttribute('hreflang');
    if (lang && !validHreflangs.has(lang)) {
      link.remove();
    }
  }
}

export const LOCALIZED_ROUTE_METADATA: Record<string, Partial<Record<SupportedLanguage, LocalizedRouteInfo>>> = {
  '/': {
    es: {
      title: 'PredictPro Intelligence | Estadísticas y Analítica Global de Fútbol',
      description: 'Explora el fútbol internacional con estadísticas de equipos, rendimiento de jugadores, goles esperados (xG), análisis de partidos y educación con IA.',
      keywords: 'estadisticas futbol, goles esperados xg, analisis de partidos, rendimiento jugadores, analitica deportiva',
    },
    fr: {
      title: 'PredictPro Intelligence | Statistiques et Analytique Football Mondial',
      description: 'Explorez le football international via les statistiques d’équipe, la performance des joueurs, les buts attendus (xG), l’analyse de match et l’éducation IA.',
      keywords: 'statistiques football, buts attendus xg, analyse de match, performance joueurs, analytique sportive',
    },
    pt: {
      title: 'PredictPro Intelligence | Estatísticas e Analítica Global de Futebol',
      description: 'Explore o futebol internacional com estatísticas de equipas, desempenho de jogadores, golos esperados (xG), análise de jogos e educação por IA.',
      keywords: 'estatisticas futebol, golos esperados xg, analise de jogos, desempenho jogadores, analitica esportiva',
    },
    sw: {
      title: 'PredictPro Intelligence | Takwimu na Uchambuzi wa Soka Duniani',
      description: 'Chunguza soka la kimataifa kupitia takwimu za timu, ufanisi wa wachezaji, mabao yanayotarajiwa (xG), uchambuzi wa mechi na elimu ya soka kwa AI.',
      keywords: 'takwimu za soka, expected goals xg, uchambuzi wa mechi, ufanisi wa wachezaji, elimu ya soka',
    },
    ar: {
      title: 'PredictPro Intelligence | إحصائيات وتحليلات كرة القدم العالمية',
      description: 'استكشف كرة القدم الدولية عبر إحصائيات الفرق، أداء اللاعبين، الأهداف المتوقعة (xG)، تحليل المباريات والتعليم الرياضي المدعوم بالذكاء الاصطناعي.',
      keywords: 'إحصائيات كرة القدم، الأهداف المتوقعة xG، تحليل المباريات، أداء اللاعبين، تحليلات رياضية',
    },
    de: {
      title: 'PredictPro Intelligence | Globale Fußballstatistiken & Analysen',
      description: 'Entdecken Sie internationalen Fußball mit Teamstatistiken, Spielerleistungen, Expected Goals (xG), Spielanalysen und KI-gestützter Fußballbildung.',
      keywords: 'fußball statistiken, expected goals xg, spielanalyse, spielerdaten, fußball analytik',
    },
  },
  '/best-bets': {
    es: {
      title: 'Mejores Apuestas de Fútbol y Consejos Banker Hoy | PredictPro',
      description: 'Pronósticos diarios verificados de fútbol banker y consejos seguros 1X2 con 75% a 92% de confianza IA. Filtra selecciones de alta probabilidad.',
      keywords: 'mejores apuestas futbol hoy, apuestas seguras hoy, banker bet del dia, pronosticos alta confianza',
    },
    fr: {
      title: 'Meilleurs Paris Foot du Jour et Pronostics Sûrs | PredictPro',
      description: 'Prédictions quotidiennes vérifiées de football banker et conseils sûrs 1X2 avec 75% à 92% de confiance IA. Filtrez les vainqueurs à haute probabilité.',
      keywords: 'meilleurs paris foot aujourdhui, paris surs foot, banker du jour, pronostics haute confiance',
    },
    pt: {
      title: 'Melhores Palpites de Futebol e Apostas Seguras | PredictPro',
      description: 'Palpites diários verificados de futebol banker e dicas seguras 1X2 com 75% a 92% de confiança IA. Filtre jogos de alta probabilidade.',
      keywords: 'melhores palpites futebol hoje, apostas seguras hoje, aposta banker do dia, palpites alta confianca',
    },
    sw: {
      title: 'Utabiri wa Uhakika wa Mpira Leo (Banker Bets) | PredictPro',
      description: 'Utabiri wa uhakika wa mechi za mpira wa miguu leo na vidokezo vya 1X2 vyenye usahihi wa 75% hadi 92%. Chagua mechi zenye uhakika mkubwa.',
      keywords: 'utabiri wa uhakika leo, mechi za uhakika, banker bets leo, vidokezo salama vya soka',
    },
    ar: {
      title: 'أفضل رهانات كرة القدم الموثوقة وتوقعات البانكر اليوم | PredictPro',
      description: 'توقعات كرة القدم اليومية الموثوقة ونصائح 1X2 الآمنة بنسبة ثقة 75% إلى 92% بالذكاء الاصطناعي. تصفية الرهانات عالية الاحتمال.',
      keywords: 'أفضل رهانات كرة القدم اليوم, رهانات مؤكدة, نصائح 1X2 موثوقة, توقعات عالية الثقة',
    },
    de: {
      title: 'Beste Fußball-Tipps & Sichere Banker-Wetten Heute | PredictPro',
      description: 'Verifizierte tägliche Fußball-Banker-Vorhersagen und sichere 1X2-Tipps mit 75% bis 92% KI-Konfidenz. Filtern Sie Top-Gewinner und Absicherungen.',
      keywords: 'beste fussball tipps heute, sichere wetten heute, banker tipp des tages, hohe konfidenz',
    },
  },
  '/value-bets': {
    es: {
      title: 'Apuestas de Valor (+EV) Hoy: Supera las Cuotas | PredictPro',
      description: 'Apuestas diarias de valor esperado positivo (+EV) en fútbol. Compara probabilidades de IA Poisson vs cuotas de casas de apuestas para ganar ventaja.',
      keywords: 'apuestas de valor hoy, value bets ev, cuotas desajustadas futbol, superar a las casas de apuestas',
    },
    fr: {
      title: 'Paris de Valeur (+EV) Foot Aujourd\'hui | PredictPro',
      description: 'Paris à espérance positive (+EV) quotidiens sur le football. Comparez les probabilités Poisson de l\'IA aux cotes des bookmakers pour créer un avantage.',
      keywords: 'paris de valeur foot, value bets ev, cotes mal ajustees, battre les bookmakers',
    },
    pt: {
      title: 'Apostas de Valor (+EV) Hoje: Bata as Casas | PredictPro',
      description: 'Apostas diárias com valor esperado positivo (+EV) no futebol. Compare probabilidades Poisson da IA contra cotes das casas e ache desregulagens.',
      keywords: 'apostas de valor hoje, value bets ev futebol, cotes desajustadas, bater as casas de apostas',
    },
    sw: {
      title: 'Odds Zenye Faida Kubwa (+EV) Leo | PredictPro',
      description: 'Odds za mpira zenye thamani chanya (+EV) leo. Linganisha uwezekano wa AI dhidi ya odds za bookmakers kugundua makosa ya bei na kushinda.',
      keywords: 'odds zenye faida, value bets soka, faida ya bookmaker, mkakati wa kushinda ubashiri',
    },
    ar: {
      title: 'رهانات القيمة اليوم (+EV): تغلب على مكاتب المراهنات | PredictPro',
      description: 'رهانات كرة القدم ذات القيمة الإيجابية المتوقعة (+EV) يومياً. قارن احتمالات الذكاء الاصطناعي بأسعار السوق لتحقيق عوائد مستدامة.',
      keywords: 'رهانات القيمة اليوم, توقعات ذات قيمة ايجابية, التغلب على احتمالات المراهنات',
    },
    de: {
      title: 'Tägliche Value Bets (+EV) & Quoten-Fehler | PredictPro',
      description: 'Tägliche Fußball-Wetten mit positivem Erwartungswert (+EV). Vergleichen Sie KI-Wahrscheinlichkeiten mit Buchmacherquoten für mathematische Vorteile.',
      keywords: 'value bets heute, positiver erwartungswert, buchmacher quoten fehler, quotenvergleich',
    },
  },
  '/btts': {
    es: {
      title: 'Pronósticos Ambos Equipos Marcan (BTTS) y Más 2.5 | PredictPro',
      description: 'Pronósticos verificados de Ambos Equipos Marcan (BTTS / Marcan Ambos) hoy con 79% de acierto. Consejos de Más de 2.5 goles con expectativa xG.',
      keywords: 'ambos equipos marcan btts hoy, marcan ambos futbol, mas de 2.5 goles pronosticos',
    },
    fr: {
      title: 'Pronostics Les Deux Équipes Marquent (BTTS) & +2.5 | PredictPro',
      description: 'Pronostics vérifiés Les Deux Équipes Marquent (BTTS) aujourd\'hui avec 79% de réussite. Conseils Plus de 2.5 buts et espérance de buts xG.',
      keywords: 'les deux equipes marquent btts, pronostics plus de 2.5 buts, btts foot aujourdhui',
    },
    pt: {
      title: 'Palpites Ambas Marcam (BTTS) e Mais de 2.5 Gols | PredictPro',
      description: 'Palpites verificados de Ambas Equipes Marcam (BTTS) hoje com 79% de acerto. Dicas de Mais de 2.5 gols com expectativa de gols matemáticos.',
      keywords: 'ambas marcam btts hoje, palpites mais de 2.5 gols, ambas equipes marcam futebol',
    },
    sw: {
      title: 'Utabiri wa Timu Zote Kufunga (GG / BTTS) na Magoli 2.5 | PredictPro',
      description: 'Utabiri wa uhakika wa Timu Zote Kufunga (Both Teams to Score - GG) leo na Zaidi ya Magoli 2.5 kwa uchambuzi wa takwimu za ufungaji magoli.',
      keywords: 'timu zote kufunga gg, utabiri wa gg leo, zaidi ya magoli 2.5, btts soka leo',
    },
    ar: {
      title: 'توقعات كلا الفريقين يسجلان (BTTS / GG) وأكثر من 2.5 هدف | PredictPro',
      description: 'توقعات موثوقة لكلا الفريقين يسجلان (BTTS) اليوم بنسبة نجاح 79%. نصائح أكثر من 2.5 هدف مع توزيع احتمالات الأهداف المتوقعة.',
      keywords: 'كلا الفريقين يسجلان btts, توقعات اكثر من 2.5 هدف, توقعات اهداف المباريات',
    },
    de: {
      title: 'Beide Teams Treffen (BTTS) & Über 2.5 Tore Tipps | PredictPro',
      description: 'Verifizierte Beide Teams Treffen (BTTS) Tipps heute mit 79% Trefferquote. Tägliche Über 2.5 Tore Vorhersagen mit Poisson-Torverteilung.',
      keywords: 'beide teams treffen btts, uber 2.5 tore tipps, torstatistiken fussball',
    },
  },
  '/correct-score': {
    es: {
      title: 'Pronósticos de Resultado Exacto Hoy (Poisson) | PredictPro',
      description: 'Predicciones exactas de resultados de 90 minutos mediante matrices de Poisson bivariadas. Selecciones de alto valor para 1-0, 2-1 y 1-1.',
      keywords: 'resultado exacto futbol hoy, pronosticos marcador exacto, matriz poisson futbol',
    },
    fr: {
      title: 'Pronostics Score Exact Foot Aujourd\'hui | PredictPro',
      description: 'Prédictions de scores exacts à 90 minutes propulsées par des matrices de Poisson bivariées. Trouvez des scores à fortes cotes 1-0, 2-1 et 1-1.',
      keywords: 'score exact foot aujourdhui, pronostic score exact, matrice poisson score',
    },
    pt: {
      title: 'Palpites de Placar Exato de Futebol Hoje | PredictPro',
      description: 'Previsões exatas de placar de 90 minutos geradas por matrizes de Poisson bivariadas. Encontre palpites de alto valor para 1-0, 2-1 e 1-1.',
      keywords: 'placar exato futebol hoje, palpites resultado exato, matriz poisson placar',
    },
    sw: {
      title: 'Utabiri wa Matokeo Sahihi (Correct Score) Leo | PredictPro',
      description: 'Utabiri wa matokeo kamili ya dakika 90 kwa hesabu za matriki ya Poisson. Pata machaguo ya odds kubwa ya 1-0, 2-1 na 1-1.',
      keywords: 'matokeo sahihi leo, correct score soka, ubashiri wa goli kamili',
    },
    ar: {
      title: 'توقعات النتيجة الدقيقة لمباريات كرة القدم اليوم | PredictPro',
      description: 'توقعات دقيقة للنتيجة النهائية لمباريات 90 دقيقة بنماذج بواسون ثنائية المتغير. اكتشف رهانات النتيجة الدقيقة 1-0 و2-1 و1-1 ذات العوائد العالية.',
      keywords: 'النتيجة الدقيقة لكرة القدم اليوم, توقعات النتائج الدقيقة, نموذج بواسون للنتائج',
    },
    de: {
      title: 'Genaue Ergebnis-Tipps & Poisson-Matrix Heute | PredictPro',
      description: 'Genaue 90-Minuten Ergebnis-Vorhersagen powered by bivariate Poisson-Matrizen. Finden Sie Value-Picks für 1:0, 2:1 und 1:1 mit hohen Quoten.',
      keywords: 'genaues ergebnis fussball heute, ergebnis tipps, poisson matrix ergebnis',
    },
  },
  '/live': {
    es: {
      title: 'Resultados de Fútbol en Vivo, xG y Cuotas en Directo | PredictPro',
      description: 'Sigue resultados de fútbol en vivo minuto a minuto, xG en tiempo real, probabilidades de IA en directo y alertas de goles en todo el mundo.',
      keywords: 'resultados de futbol en vivo, marcadores en directo, xg en vivo, cuotas en directo',
    },
    fr: {
      title: 'Scores Foot en Direct, xG et Cotes en Direct | PredictPro',
      description: 'Suivez les scores de football en direct minute par minute, l\'élan du match, les probabilités IA en temps réel et les alertes buts mondiales.',
      keywords: 'scores foot en direct, live score football, xg en temps reel, cotes en direct',
    },
    pt: {
      title: 'Resultados de Futebol Ao Vivo, xG e Cotes em Tempo Real | PredictPro',
      description: 'Acompanhe placar ao vivo de futebol minuto a minuto, xG em tempo real, probabilidades de IA ao vivo e alertas de gols em competições globais.',
      keywords: 'futebol ao vivo, placar ao vivo, resultados em tempo real, cotes ao vivo',
    },
    sw: {
      title: 'Matokeo ya Moja kwa Moja (Live Scores) na Odds za Papo Hapo | PredictPro',
      description: 'Fuatilia matokeo ya moja kwa moja ya soka dakika kwa dakika, takwimu za xG papo hapo na uwezekano wa kushinda wa AI kwenye ligi za kimataifa.',
      keywords: 'matokeo ya moja kwa moja, live scores mpira, matokeo ya soka sasa hivi',
    },
    ar: {
      title: 'نتائج مباريات كرة القدم المباشرة والفرص اللحظية | PredictPro',
      description: 'تابع نتائج كرة القدم المباشرة لحظة بلحظة، إحصائيات الأهداف المتوقعة المباشرة (xG)، وفرص الفوز بالذكاء الاصطناعي مع تنبيهات الأهداف.',
      keywords: 'نتائج مباشرة كرة القدم, لايف سكور, اهداف المباريات مباشر, توقعات حية',
    },
    de: {
      title: 'Live Fußball-Ergebnisse, In-Play xG & Live-Quoten | PredictPro',
      description: 'Verfolgen Sie Live-Fußballergebnisse Minute für Minute, In-Play KI-Siegwahrscheinlichkeiten, Echtzeit-xG und Toralarme weltweit.',
      keywords: 'live fussball ergebnisse, live ticker, live xg, in-play quoten',
    },
  },
  '/upcoming': {
    es: {
      title: 'Próximos Partidos y Pronósticos de Fútbol a 7 Días | PredictPro',
      description: 'Consulta los próximos partidos de fútbol en más de 40 ligas con probabilidades de victoria de IA tempranas, xG proyectado y cuotas justas.',
      keywords: 'proximos partidos futbol, calendario futbol predicciones, cuotas tempranas',
    },
    fr: {
      title: 'Prochains Matchs et Pronostics Foot sur 7 Jours | PredictPro',
      description: 'Consultez les matchs de football à venir sur plus de 40 ligues avec probabilités IA précoces, projections xG et cotes équitables.',
      keywords: 'prochains matchs foot, calendrier pronostics football, cotes anticipees',
    },
    pt: {
      title: 'Próximos Jogos e Palpites de Futebol em 7 Dias | PredictPro',
      description: 'Veja os próximos jogos de futebol em mais de 40 ligas com probabilidades antecipadas de IA, projeções de xG e cotes calculadas.',
      keywords: 'proximos jogos futebol, calendario palpites futebol, cotes antecipadas',
    },
    sw: {
      title: 'Mechi Zinazokuja na Utabiri wa Siku 7 | PredictPro',
      description: 'Tazama ratiba ya mechi zinazokuja kwenye ligi 40+ na viwango vya ushindi vya AI, makadirio ya xG na odds halisi.',
      keywords: 'mechi zinazokuja, ratiba ya mpira, ubashiri wa wiki hii',
    },
    ar: {
      title: 'المباريات القادمة وتوقعات كرة القدم لـ 7 أيام | PredictPro',
      description: 'استعرض جدول مباريات كرة القدم القادمة في أكثر من 40 دوري مع احتمالات الفوز المبكرة بالذكاء الاصطناعي والأهداف المتوقعة.',
      keywords: 'مباريات كرة القدم القادمة, جدول المباريات, توقعات الاسبوع كرة القدم',
    },
    de: {
      title: 'Kommende Fußball-Spiele & 7-Tage KI-Quoten | PredictPro',
      description: 'Kommende Fußballspiele aus über 40 Ligen mit frühen KI-Wahrscheinlichkeiten, xG-Projektionen und fairen Dezimalquoten.',
      keywords: 'kommende fussball spiele, spielplan vorhersagen, fruhe quoten',
    },
  },
  '/predict': {
    es: {
      title: 'Simulador y Predictor de Partidos de Fútbol con IA | PredictPro',
      description: 'Simula cualquier partido de fútbol con el Predictor de IA de PredictPro. Compara forma, H2H y probabilidades de goles de Poisson.',
      keywords: 'simulador de partidos futbol, predictor futbol ia, simulacion poisson futbol',
    },
    fr: {
      title: 'Simulateur et Prédicteur de Matchs de Foot IA | PredictPro',
      description: 'Simulez n\'importe quel match de football avec le prédicteur IA de PredictPro. Comparez forme, H2H et probabilités de buts de Poisson.',
      keywords: 'simulateur match foot, predicteur ia football, simulation poisson foot',
    },
    pt: {
      title: 'Simulador e Preditor de Jogos de Futebol com IA | PredictPro',
      description: 'Simule qualquer confronto de futebol com o simulador de IA da PredictPro. Compare retrospecto, H2H e probabilidades de gols Poisson.',
      keywords: 'simulador de jogos futebol, preditor ia futebol, simulador poisson futebol',
    },
    sw: {
      title: 'Kifanisi cha Mechi za Soka kwa AI (Match Simulator) | PredictPro',
      description: 'Fanya simulizi ya mechi yoyote ya mpira kwa injini ya AI ya PredictPro. Linganisha ubora wa timu, H2H na uwezekano wa magoli.',
      keywords: 'kifanisi cha mechi, simulator ya mpira, utabiri maalum wa timu',
    },
    ar: {
      title: 'محاكي وتوقعات مباريات كرة القدم بالذكاء الاصطناعي | PredictPro',
      description: 'قم بمحاكاة أي مباراة كرة قدم باستخدام محرك الذكاء الاصطناعي في PredictPro. قارن مستوى الفريقين وسجلات المواجهات المباشرة ونسب بواسون.',
      keywords: 'محاكي مباريات كرة القدم, التنبؤ بالمباريات بالذكاء الاصطناعي, محاكاة نتائج كرة القدم',
    },
    de: {
      title: 'KI Fußball-Match-Predictor & xG-Simulator | PredictPro',
      description: 'Simulieren Sie jedes Fußballspiel mit dem benutzerdefinierten KI Match Predictor. Vergleichen Sie Form, H2H-Historie und Poisson-Tore.',
      keywords: 'fussball match simulator, ki spiel vorhersage, poisson simulation fussball',
    },
  },
  '/standings': {
    es: {
      title: 'Clasificaciones de Fútbol, Tablas de Forma y xG | PredictPro',
      description: 'Tablas de clasificación de ligas en vivo temporada 2026/27, forma local/visitante, diferenciales de goles y zonas de clasificación.',
      keywords: 'tablas de clasificacion futbol, tabla de posiciones la liga premier, forma equipos futbol',
    },
    fr: {
      title: 'Classements Foot, Tableaux de Forme et xG | PredictPro',
      description: 'Classements officiels de football saison 2026/27 en direct, forme domicile/extérieur, différence de buts et zones de qualification.',
      keywords: 'classement football en direct, tableau de forme foot, statistiques ligue 1 premier league',
    },
    pt: {
      title: 'Classificação de Ligas de Futebol, Tabelas e xG | PredictPro',
      description: 'Tabela de classificação de futebol ao vivo 2026/27, forma mandante/visitante, saldo de gols e zonas de classificação.',
      keywords: 'tabela brasileirao classificacao, classificacao futebol ao vivo, tabela premier league',
    },
    sw: {
      title: 'Msimamo wa Ligi za Soka na Majedwali ya xG | PredictPro',
      description: 'Msimamo wa ligi za soka 2026/27 moja kwa moja, matokeo ya nyumbani na ugenini, tofauti ya magoli na nafasi za kufuzu.',
      keywords: 'msimamo wa ligi kuu, msimamo wa epl, jedwali la pointi soka',
    },
    ar: {
      title: 'ترتيب دوريات كرة القدم وجداول الأداء ومعدل xG | PredictPro',
      description: 'جدول ترتيب دوريات كرة القدم لموسم 2026/27 مباشرة، أداء المباريات على الأرض وخارجها، فارق الأهداف والمراكز المؤهلة للبطولات القارية.',
      keywords: 'جدول ترتيب الدوري, ترتيب دوريات كرة القدم, ترتيب الدوري الانجليزي ودوري الابطال',
    },
    de: {
      title: 'Fußball-Tabellen, Formkurven & xG-Statistiken | PredictPro',
      description: 'Live Fußballtabellen 2026/27, Heim-/Auswärts-Form, Tordifferenzen und Qualifikationsplätze für Bundesliga, Premier League & mehr.',
      keywords: 'fussball tabellen live, bundesliga tabelle, formkurve fussball',
    },
  },
  '/accumulator': {
    es: {
      title: 'Creador de Apuestas Combinadas y Parlays de Fútbol | PredictPro',
      description: 'Crea apuestas acumuladas y combinadas de 3 a 5 selecciones con IA. Filtros de alta confianza, doble oportunidad y gestión Kelly.',
      keywords: 'apuestas combinadas futbol, parlay futbol hoy, combinada 5 selecciones, generador acca futbol',
    },
    fr: {
      title: 'Générateur de Combinés Foot & Multibet Intelligent | PredictPro',
      description: 'Créez des combinés foot intelligents de 3 à 5 sélections avec l\'IA. Filtres de haute confiance, double chance et espérance mathématique.',
      keywords: 'combine foot du jour, multibet pronostic, createur de combine foot, pari combine ia',
    },
    pt: {
      title: 'Criador de Apostas Múltiplas e Acumuladores de Futebol | PredictPro',
      description: 'Monte acumuladores inteligentes de 3 a 5 seleções com IA. Filtros de alta probabilidade, dupla chance e critério de Kelly para palpites.',
      keywords: 'acumulador de futebol hoje, aposta multipla futebol, bilhete pronto futebol, palpites multiplas',
    },
    sw: {
      title: 'Muundaji wa Treni za Ubashiri (Acca & Multibet) | PredictPro',
      description: 'Tengeneza treni za uhakika za mechi 3 hadi 5 kwa kutumia AI. Vidokezo vya Double Chance, viwango vya juu vya ushindi na usimamizi wa mtaji.',
      keywords: 'treni za kubeti leo, multibet ya uhakika, mkeka wa leo, utabiri wa treni ya soka',
    },
    ar: {
      title: 'أداة بناء الرهانات التراكمية (أكواد الأكّا) بالذكاء الاصطناعي | PredictPro',
      description: 'قم ببناء رهانات تراكمية ذكية من 3 إلى 5 مباريات باستخدام مصافي الثقة بالذكاء الاصطناعي والفرصة المزدوجة ومعادلة كيلي لتعظيم الأرباح.',
      keywords: 'رهانات تراكمية كرة القدم, بناء كود المراهنة, توقعات متعددة مباريات اليوم',
    },
    de: {
      title: 'Intelligenter Fußball-Kombiwetten-Builder & Akkumulator | PredictPro',
      description: 'Bauen Sie smarte 3er- und 5er-Kombiwetten mit KI-Konfidenzfiltern, Doppelter Chance und Kelly-Kriterium für maximale Rendite.',
      keywords: 'kombiwetten tipps heute, fussball akkumulator, mehrfachwette vorhersage, acca tipps',
    },
  },
  '/streaks': {
    es: {
      title: 'Rachas de Victorias de Fútbol y Radar Más de 2.5 / BTTS | PredictPro',
      description: 'Detecta equipos con rachas activas de victorias, partidos invictos y tendencias consecutivas de Ambos Marcan o Más de 2.5 goles.',
      keywords: 'rachas de victorias futbol, equipos invictos, tendencias goles futbol, racha ambos marcan',
    },
    fr: {
      title: 'Séries de Victoires Foot & Radar Tendances BTTS / +2.5 | PredictPro',
      description: 'Identifiez les équipes sur des séries de victoires, d\'invincibilité et de tendances consécutives Plus de 2.5 buts ou Les Deux Équipes Marquent.',
      keywords: 'series de victoires foot, equipes invaincues, tendances btts foot, series de buts',
    },
    pt: {
      title: 'Sequências de Vitórias e Radar de Tendências BTTS / +2.5 | PredictPro',
      description: 'Identifique times em sequências ativas de vitórias, invencibilidade e tendências consecutivas de Ambas Marcam ou Mais de 2.5 gols.',
      keywords: 'sequencia de vitorias futebol, times invictos, tendencias de gols, radar btts futebol',
    },
    sw: {
      title: 'Mfululizo wa Ushindi (Streaks) na Mwenendo wa Magoli | PredictPro',
      description: 'Gundua vilabu vilivyo kwenye mfululizo wa kushinda bila kufungwa, na mienendo ya mfululizo ya GG (BTTS) au Zaidi ya Magoli 2.5.',
      keywords: 'mfululizo wa ushindi soka, timu zisizofungwa, mwenendo wa magoli mengi, rekodi za timu',
    },
    ar: {
      title: 'سلسلة انتصارات الفرق ورادار اتجاهات الأهداف BTTS و+2.5 | PredictPro',
      description: 'اكتشف الأندية في سلاسل الانتصارات النشطة ومباريات عدم الهزيمة والاتجاهات المتتالية لتسجيل كلا الفريقين أو أكثر من 2.5 هدف.',
      keywords: 'سلسلة انتصارات الفرق, اندية بدون هزيمة, اتجاهات اهداف المباريات, رادار كلا الفريقين يسجلان',
    },
    de: {
      title: 'Fußball-Siegesserien & Über 2.5 / BTTS Trend-Radar | PredictPro',
      description: 'Identifizieren Sie Clubs mit aktiven Siegesserien, ungeschlagenen Läufen und Trends zu Über 2.5 Toren oder Beide Teams Treffen.',
      keywords: 'fussball siegesserien, ungeschlagen serien, form trends btts, tor serien radar',
    },
  },
  '/dropping-odds': {
    es: {
      title: 'Radar de Cuotas a la Baja y Movimientos de Dinero Inteligente | PredictPro',
      description: 'Monitoriza cuotas de fútbol en caída libre y movimientos de volumen sharp. Detecta valor de línea de cierre positivo (CLV).',
      keywords: 'cuotas a la baja futbol, dropping odds, dinero inteligente apuestas, clv futbol',
    },
    fr: {
      title: 'Radar de Chute des Cotes & Mouvements Sharp Money | PredictPro',
      description: 'Surveillez en temps réel les cotes de football en baisse et les flux d\'argent professionnel. Capturez une valeur positive de clôture (CLV).',
      keywords: 'chute des cotes foot, dropping odds en direct, argent intelligent paris, valeur de cloture clv',
    },
    pt: {
      title: 'Radar de Cotes em Queda e Movimento de Dinheiro Inteligente | PredictPro',
      description: 'Monitore em tempo real cotes de futebol em queda e movimentações de apostadores profissionais. Capture valor positivo de Closing Line (CLV).',
      keywords: 'cotes em queda futebol, dropping odds brasil, dinheiro inteligente apostas, closing line value',
    },
    sw: {
      title: 'Mwenendo wa Kushuka kwa Odds (Dropping Odds) | PredictPro',
      description: 'Fuatilia odds za mpira zinazoshuka haraka sokoni kwa wakati halisi. Gundua mwelekeo wa pesa za wataalamu na faida ya thamani (CLV).',
      keywords: 'odds zinazoshuka, dropping odds soka, mabadiliko ya odds, faida ya mapema betting',
    },
    ar: {
      title: 'رادار هبوط الاحتمالات وتحركات السيولة الذكية (Dropping Odds) | PredictPro',
      description: 'راقب هبوط احتمالات كرة القدم في الوقت الفعلي وحركات السيولة الذكية للمراهنين المحترفين لاقتناص قيمة خط الإغلاق الإيجابية (CLV).',
      keywords: 'هبوط الاحتمالات كرة القدم, تحركات السيولة الذكية, دروبينج اودز مباشر, اقتناص فروق الاسعار',
    },
    de: {
      title: 'Fallende Quoten Radar & Sharp Money Bewegungen | PredictPro',
      description: 'Echtzeit-Überwachung fallender Fußball-Quoten und Marktbewegungen. Sichern Sie sich Closing Line Value (CLV) vor dem Anpfiff.',
      keywords: 'fallende quoten fussball, dropping odds radar, sharp money wetten, closing line value',
    },
  },
  '/screener': {
    es: {
      title: 'Filtro Cuantitativo de Partidos y Escáner Multi-Factor | PredictPro',
      description: 'Filtra partidos diarios por confianza IA, Expected Goals (xG), probabilidad BTTS, Más de 2.5 y valor esperado positivo (+EV).',
      keywords: 'filtro de partidos futbol, escaner apuestas futbol, buscador de valor futbol, xg screener',
    },
    fr: {
      title: 'Scanner Quantitatif de Matchs de Foot Multi-Facteurs | PredictPro',
      description: 'Filtrez les matchs quotidiens par confiance IA, Expected Goals (xG), probabilité BTTS, Plus de 2.5 et espérance de valeur (+EV).',
      keywords: 'scanner matchs foot, filtre quantitatif paris, xg finder foot, detecteur de valeur',
    },
    pt: {
      title: 'Scanner Quantitativo de Jogos de Futebol Multi-Fator | PredictPro',
      description: 'Filtre partidas diárias por confiança da IA, Expected Goals (xG), probabilidade de BTTS, Mais de 2.5 e valor esperado positivo (+EV).',
      keywords: 'scanner de jogos futebol, filtro de apostas valor, buscador xg futebol, screener apostas',
    },
    sw: {
      title: 'Kichujio cha Kina cha Mechi za Soka (Match Screener) | PredictPro',
      description: 'Chuja mechi za soka za kila siku kwa uwezo wa AI, takwimu za Expected Goals (xG), uwezekano wa GG na magoli zaidi ya 2.5.',
      keywords: 'kichujio cha mechi za soka, mashine ya kuchagua mechi, utafutaji wa magoli mengi, ubashiri wa kitaalamu',
    },
    ar: {
      title: 'أداة الفحص الإحصائي لمباريات كرة القدم (Screener) | PredictPro',
      description: 'قم بتصفية مباريات اليوم حسب ثقة الذكاء الاصطناعي والأهداف المتوقعة xG واحتمالات كلا الفريقين يسجلان والقيمة الإيجابية (+EV).',
      keywords: 'فاحص مباريات كرة القدم, مصفي المباريات الاحصائي, اكتشاف رهانات القيمة, فلتر xG',
    },
    de: {
      title: 'Quantitativer Fußball-Match-Screener & Stats-Filter | PredictPro',
      description: 'Filtern Sie tägliche Spiele nach KI-Konfidenz, Expected Goals (xG), BTTS-Wahrscheinlichkeit, Über 2.5 Toren und +EV Kanten.',
      keywords: 'fussball match screener, wettfilter quantitativ, xg scanner fussball, value filter',
    },
  },
  '/track-record': {
    es: {
      title: 'Historial Auditado de Predicciones IA y Rentabilidad ROI | PredictPro',
      description: 'Consulta el historial verificado de aciertos de PredictPro, retorno de inversión (ROI) por ligas y rendimiento contra líneas de cierre (CLV).',
      keywords: 'historial predicciones futbol, rendimiento apuestas ia, roi pronosticos futbol, transparencia apuestas',
    },
    fr: {
      title: 'Historique Vérifié des Pronostics IA & Rendement ROI | PredictPro',
      description: 'Consultez l\'historique audité des prédictions PredictPro, le retour sur investissement (ROI) par ligue et la performance de clôture.',
      keywords: 'historique pronostics foot, bilan paris sportifs ia, taux de reussite pronos, rendement roi foot',
    },
    pt: {
      title: 'Histórico Verificado de Palpites IA e Retorno ROI | PredictPro',
      description: 'Confira o histórico auditado de precisão da PredictPro, retorno sobre investimento (ROI) por liga e desempenho de Closing Line Value.',
      keywords: 'historico de palpites futebol, taxa de acerto apostas ia, retorno sobre investimento roi, transparencia palpites',
    },
    sw: {
      title: 'Rekodi ya Ushindi ya AI na Takwimu za Faida (ROI) | PredictPro',
      description: 'Kagua rekodi ya kihistoria ya utabiri wa PredictPro, kiwango cha ushindi kwa kila ligi na faida halisi ya uwekezaji (ROI).',
      keywords: 'rekodi ya ushindi soka, historia ya ubashiri, takwimu za usahihi wa ai, faida ya kubeti',
    },
    ar: {
      title: 'السجل التاريخي الموثق لتوقعات الذكاء الاصطناعي والعائد ROI | PredictPro',
      description: 'اطلع على سجل دقة توقعات PredictPro التاريخي الموثق ومعدل العائد على الاستثمار (ROI) حسب الدوريات العالمية مع شفافية تامة.',
      keywords: 'السجل التاريخي للمراهنات, دقة توقعات الذكاء الاصطناعي, العائد على الاستثمار كرة القدم, نتائج التوقعات السابقة',
    },
    de: {
      title: 'Verifizierte KI-Vorhersagen-Historie & Rendite (ROI) | PredictPro',
      description: 'Überprüfen Sie die geprüfte historische Trefferquote von PredictPro, den ROI nach Ligen und die Performance gegen den Markt (CLV).',
      keywords: 'verifizierte wett historien, ki trefferquote fussball, roi fussball tipps, clv auswertung',
    },
  },
  '/h2h': {
    es: {
      title: 'Comparador Cara a Cara (H2H) de Equipos y Simulador Poisson | PredictPro',
      description: 'Compara dos clubes frente a frente. Historial H2H, gráficos radar de xG ofensivo y defensivo y simulaciones Poisson en tiempo real.',
      keywords: 'comparativa cara a cara futbol, h2h equipos futbol, simulador enfrentamientos futbol, historial directo futbol',
    },
    fr: {
      title: 'Comparateur Face-à-Face (H2H) Foot & Modèle Poisson | PredictPro',
      description: 'Comparez deux équipes en face-à-face. Historique H2H, graphiques radar xG attaque/défense et simulation Poisson de score.',
      keywords: 'face a face foot h2h, historique confrontations foot, comparaison equipes football, radar xg foot',
    },
    pt: {
      title: 'Comparador Confronto Direto (H2H) e Simulação Poisson | PredictPro',
      description: 'Compare dois times no confronto direto (H2H). Histórico de jogos, gráficos radar de xG e simulações de placar com Poisson.',
      keywords: 'confronto direto futebol h2h, comparativo de times futebol, historico frente a frente, radar xg times',
    },
    sw: {
      title: 'Ulinganisho wa Timu Ana kwa Ana (H2H) na Hesabu za Poisson | PredictPro',
      description: 'Linganisha timu zozote mbili ana kwa ana. Rekodi ya kihistoria ya H2H, takwimu za xG za ushambuliaji na ulinzi na matokeo ya Poisson.',
      keywords: 'ulinganisho wa timu ana kwa ana, rekodi ya h2h soka, kulinganisha vilabu, ubashiri wa timu mbili',
    },
    ar: {
      title: 'مقارنة المواجهات المباشرة (H2H) ونموذج بواسون التكتيكي | PredictPro',
      description: 'قارن بين أي ناديين في المواجهات المباشرة H2H. حلل التاريخ التنافسي ورسوم رادار الأهداف المتوقعة xG مع محاكاة بواسون.',
      keywords: 'المواجهات المباشرة h2h, مقارنة الفرق وجها لوجه, تاريخ لقاءات الفريقين, محاكاة نتائج المباريات',
    },
    de: {
      title: 'Interaktiver Head-to-Head (H2H) Team-Vergleich & Poisson-Tool | PredictPro',
      description: 'Vergleichen Sie zwei Fußballteams im direkten Vergleich. H2H-Historie, xG-Offensiv-/Defensiv-Radardiagramme und Poisson-Simulationen.',
      keywords: 'head to head vergleich fussball, h2h stats teams, direkter vergleich fussball, poisson simulation team',
    },
  },
  '/premier-league-predictions': {
    es: {
      title: 'Pronósticos Premier League Inglesa (EPL) con IA y Cuotas | PredictPro',
      description: 'Pronósticos expertos con IA para cada jornada de la Premier League. Banker 1X2, proyecciones xG, Ambos Marcan y marcador exacto.',
      keywords: 'pronosticos premier league hoy, apuestas epl ia, pronosticos futbol ingles, cuotas premier league',
    },
    fr: {
      title: 'Pronostics Premier League (EPL) par IA & Cotes de Valeur | PredictPro',
      description: 'Pronostics foot experts pour chaque journée de Premier League anglaise. Picks 1X2 banker, xG projeté, BTTS et probabilités de score.',
      keywords: 'pronostics premier league aujourdhui, pronos foot anglais epl, cotes premier league, btts epl',
    },
    pt: {
      title: 'Palpites da Premier League Inglesa (EPL) com IA | PredictPro',
      description: 'Palpites de especialistas com IA para cada rodada da Premier League. Dicas 1X2 banker, projeções de xG, Ambas Marcam e placar exato.',
      keywords: 'palpites premier league hoje, dicas campeonato ingles, palpites epl ia, cotes premier league',
    },
    sw: {
      title: 'Utabiri wa Ligi Kuu ya Uingereza (EPL) kwa AI na Odds | PredictPro',
      description: 'Utabiri wa uhakika wa kila wiki wa English Premier League (EPL). Ushindi wa 1X2, makadirio ya xG, GG (BTTS) na matokeo sahihi.',
      keywords: 'utabiri wa premier league leo, ligi kuu uingereza epl, ubashiri wa soka uingereza, odds za epl',
    },
    ar: {
      title: 'توقعات الدوري الإنجليزي الممتاز (Premier League) بالذكاء الاصطناعي | PredictPro',
      description: 'توقعات دقيقة لكل جولات الدوري الإنجليزي الممتاز. رهانات بانكر 1X2، توقعات الأهداف xG، وكلا الفريقين يسجلان مع أعلى نسب الثقة.',
      keywords: 'توقعات الدوري الانجليزي اليوم, مباريات الدوري الانجليزي الممتاز, مراهنات البريميرليج, تحليلات xG الدوري الانجليزي',
    },
    de: {
      title: 'Premier League (EPL) KI-Vorhersagen, xG-Stats & Quoten | PredictPro',
      description: 'Experten-Vorhersagen für jeden Spieltag der englischen Premier League. EPL 1X2 Banker, xG-Projektionen, BTTS-Tipps und exakte Ergebnisse.',
      keywords: 'premier league tipps heute, epl vorhersagen ki, fussball england tipps, premier league quoten',
    },
  },
  '/champions-league-predictions': {
    es: {
      title: 'Pronósticos Champions League UEFA con IA y Cuotas | PredictPro',
      description: 'Predicciones de UEFA Champions League con IA. Fase de liga de 36 equipos, eliminatorias directas, Más de 2.5 goles y cuotas de valor.',
      keywords: 'pronosticos champions league hoy, predicciones ucl ia, cuotas champions league, fase de liga champions',
    },
    fr: {
      title: 'Pronostics Ligue des Champions UEFA par IA & Cotes | PredictPro',
      description: 'Pronostics UEFA Champions League propulsés par l\'IA. Phase de ligue à 36 équipes, probabilités des matchs à élimination directe et cotes.',
      keywords: 'pronostics ligue des champions, pronos ucl aujourdhui, cotes champions league, analyse matchs ucl',
    },
    pt: {
      title: 'Palpites da UEFA Champions League com IA e Cotes | PredictPro',
      description: 'Palpites para a Liga dos Campeões da UEFA gerados por IA. Análise da fase de liga com 36 times, mata-mata e Mais de 2.5 gols.',
      keywords: 'palpites champions league hoje, palpites liga dos campeoes, ucl palpites ia, cotes champions league',
    },
    sw: {
      title: 'Utabiri wa UEFA Champions League kwa AI na Odds Bora | PredictPro',
      description: 'Utabiri wa mechi za Klabu Bingwa Ulaya (UEFA Champions League). Hatua ya ligi ya timu 36, mtoano, Zaidi ya Magoli 2.5 na odds za thamani.',
      keywords: 'utabiri wa champions league leo, klabu bingwa ulaya, ubashiri wa ucl, odds za champions league',
    },
    ar: {
      title: 'توقعات دوري أبطال أوروبا (Champions League) بالذكاء الاصطناعي | PredictPro',
      description: 'توقعات مباريات دوري أبطال أوروبا بنظام الدوري الجديد المكون من 36 فريقاً ومباريات خروج المغلوب مع تحليلات xG وأفضل الفرص.',
      keywords: 'توقعات دوري ابطال اوروبا اليوم, مباريات دوري الابطال, توقعات التشامبيونزليج, مراهنات دوري ابطال اوروبا',
    },
    de: {
      title: 'UEFA Champions League KI-Vorhersagen & K.o.-Runden Tipps | PredictPro',
      description: 'Champions League Vorhersagen mit KI. Analysieren Sie die 36-Teams-Ligaphase, K.o.-Wahrscheinlichkeiten, Über 2.5 Tore und Quoten-Kanten.',
      keywords: 'champions league tipps heute, ucl vorhersagen ki, champions league quoten, ko phase tipps ucl',
    },
  },
  '/la-liga-predictions': {
    es: {
      title: 'Pronósticos La Liga Española con IA, Cuotas y Análisis xG | PredictPro',
      description: 'Pronósticos diarios de LaLiga y análisis táctico xG. Consejos 1X2, BTTS y hándicap asiático para Real Madrid, Barcelona y Atlético.',
      keywords: 'pronosticos la liga hoy, predicciones futbol espana, cuotas real madrid barcelona, apuestas la liga ia',
    },
    fr: {
      title: 'Pronostics Liga Espagnole par IA, xG et Cotes | PredictPro',
      description: 'Pronostics quotidiens Liga espagnole et analyse tactique xG. Picks 1X2, BTTS et handicap pour le Real Madrid, Barça et Atletico.',
      keywords: 'pronostics liga espagnole, pronos real madrid barca, cotes la liga aujourdhui, paris foot espagne',
    },
    pt: {
      title: 'Palpites de La Liga Espanhola com IA, Cotes e xG | PredictPro',
      description: 'Palpites diários da La Liga espanhola e análise tática xG. Dicas 1X2, Ambas Marcam e handicap para Real Madrid, Barcelona e Atlético.',
      keywords: 'palpites la liga hoje, campeonato espanhol palpites, palpites real madrid barcelona, cotes la liga',
    },
    sw: {
      title: 'Utabiri wa La Liga ya Hispania kwa AI na Odds za Thamani | PredictPro',
      description: 'Utabiri wa kila siku wa La Liga ya Hispania na takwimu za xG. Machaguo ya 1X2, GG na Asian Handicap kwa Real Madrid na Barcelona.',
      keywords: 'utabiri wa la liga leo, ligi ya hispania soka, ubashiri wa real madrid barca, odds za la liga',
    },
    ar: {
      title: 'توقعات الدوري الإسباني (La Liga) بالذكاء الاصطناعي وإحصائيات xG | PredictPro',
      description: 'توقعات يومية لمباريات الدوري الإسباني والتحليل التكتيكي لأندية ريال مدريد وبرشلونة وأتلتيكو مدريد مع رهانات 1X2 وكلا الفريقين يسجلان.',
      keywords: 'توقعات الدوري الاسباني اليوم, مباريات ريال مدريد وبرشلونة, مراهنات لا ليغا, تحليلات الدوري الاسباني',
    },
    de: {
      title: 'Spanische La Liga KI-Vorhersagen, Vorschauen & Quoten | PredictPro',
      description: 'Tägliche La Liga Vorhersagen und taktische xG-Analysen. Real Madrid, Barcelona und Atletico Madrid 1X2, BTTS und Asian Handicap Picks.',
      keywords: 'la liga vorhersagen heute, spanien fussball tipps, real madrid barcelona quoten, la liga ki tipps',
    },
  },
  '/bundesliga-predictions': {
    es: {
      title: 'Pronósticos Bundesliga Alemana con IA y Más de 2.5 Goles | PredictPro',
      description: 'Predicciones de Bundesliga de alta cantidad de goles con IA. Expectativa Poisson, probabilidades de Más de 2.5 y picks de valor 1X2.',
      keywords: 'pronosticos bundesliga hoy, futbol aleman predicciones, mas de 2.5 goles bundesliga, cuotas bayern dortmund',
    },
    fr: {
      title: 'Pronostics Bundesliga Allemande IA & Plus de 2.5 Buts | PredictPro',
      description: 'Pronostics Bundesliga allemande à fort volume de buts par l\'IA. Espérance de buts Poisson, Plus de 2.5, BTTS et picks de valeur 1X2.',
      keywords: 'pronostics bundesliga aujourdhui, pronos foot allemagne, plus de 2.5 buts bundesliga, cotes bayern dortmund',
    },
    pt: {
      title: 'Palpites da Bundesliga Alemã com IA e Mais de 2.5 Gols | PredictPro',
      description: 'Palpites para a Bundesliga alemã de alta pontuação com IA. Expectativa de gols Poisson, Ambas Marcam e dicas de valor 1X2.',
      keywords: 'palpites bundesliga hoje, campeonato alemao palpites, mais de 2.5 gols bundesliga, cotes bayern',
    },
    sw: {
      title: 'Utabiri wa Bundesliga ya Ujerumani kwa AI na Magoli 2.5 | PredictPro',
      description: 'Utabiri wa Bundesliga ya Ujerumani yenye magoli mengi. Hesabu za Poisson za magoli, Zaidi ya 2.5, GG na machaguo ya ushindi ya 1X2.',
      keywords: 'utabiri wa bundesliga leo, ligi ya ujerumani soka, magoli zaidi ya 2.5 bundesliga, ubashiri wa bayern',
    },
    ar: {
      title: 'توقعات الدوري الألماني (Bundesliga) بالذكاء الاصطناعي وأهداف +2.5 | PredictPro',
      description: 'توقعات الدوري الألماني المعروف بغزارة الأهداف بنماذج بواسون ونسب تسجيل أكثر من 2.5 هدف ونصائح بايرن ميونخ ودورتموند.',
      keywords: 'توقعات الدوري الالماني اليوم, البوندسليغا مراهنات, توقعات بايرن ميونخ ودورتموند, اهداف اكثر من 2.5 بوندسليغا',
    },
    de: {
      title: 'Deutsche Bundesliga KI-Vorhersagen, Über 2.5 Tore & BTTS | PredictPro',
      description: 'Torreiche Bundesliga-Vorhersagen mit KI. Poisson-Torerwartung, Über 2.5 und BTTS-Wahrscheinlichkeiten für Bayern, Dortmund und Co.',
      keywords: 'bundesliga vorhersagen heute, bundesliga tipps uber 2.5, bayern dortmund tipps, bundesliga wettquoten',
    },
  },
  '/serie-a-predictions': {
    es: {
      title: 'Pronósticos Serie A Italiana con IA, xGA Defensivo y 1X2 | PredictPro',
      description: 'Predicciones de Serie A italiana combinando métricas defensivas xGA, análisis de bloque bajo y selecciones de valor Empate No Apuesta.',
      keywords: 'pronosticos serie a hoy, futbol italia predicciones, cuotas inter juventus milan, empate no apuesta italia',
    },
    fr: {
      title: 'Pronostics Serie A Italienne par IA, xGA et Cotes 1X2 | PredictPro',
      description: 'Pronostics Serie A italienne combinant Expected Goals concédés (xGA), métriques tactiques défensives et paris Remboursé si Match Nul.',
      keywords: 'pronostics serie a italienne, pronos foot italie, cotes juve inter milan, stats def serie a',
    },
    pt: {
      title: 'Palpites da Serie A Italiana com IA, xGA e Dicas 1X2 | PredictPro',
      description: 'Palpites da Serie A italiana combinando xGA defensivo, blocos táticos baixos e linhas de valor de Empate Anula a Aposta.',
      keywords: 'palpites serie a italia, campeonato italiano palpites, dicas inter juventus milan, cotes serie a',
    },
    sw: {
      title: 'Utabiri wa Serie A ya Italia kwa AI na Takwimu za Ulinzi | PredictPro',
      description: 'Utabiri wa Serie A ya Italia inayochanganya takwimu za ulinzi (xGA), mbinu za kiufundi na machaguo ya thamani ya Draw No Bet.',
      keywords: 'utabiri wa serie a leo, ligi kuu ya italia soka, ubashiri wa juventus inter milan, odds za serie a',
    },
    ar: {
      title: 'توقعات الدوري الإيطالي (Serie A) بالذكاء الاصطناعي والإحصائيات الدفاعية | PredictPro',
      description: 'توقعات الدوري الإيطالي مع التركيز على معدلات الأهداف المتوقعة المستقبلة (xGA) والتحصينات الدفاعية مع رهانات التعادل لاغي (DNB).',
      keywords: 'توقعات الدوري الايطالي اليوم, مباريات الكالتشيو, مراهنات يوفنتوس وانتر ميلان, تحليلات السيريا اي',
    },
    de: {
      title: 'Italienische Serie A KI-Vorhersagen, xGA & 1X2 Tipps | PredictPro',
      description: 'Serie A Vorhersagen mit defensiven Expected Goals Against (xGA), Taktik-Metriken und Draw No Bet Value-Lines für Inter, Juve und Milan.',
      keywords: 'serie a tipps heute, italien fussball vorhersagen, inter juventus quoten, draw no bet serie a',
    },
  },
  '/kpl-predictions': {
    es: {
      title: 'Pronósticos FKF Premier League de Kenia (KPL) | PredictPro',
      description: 'Predicciones oficiales con IA de la FKF Premier League de Kenia: Gor Mahia, AFC Leopards, Tusker FC y Kenya Police FC.',
      keywords: 'pronosticos kpl kenia, futbol kenia predicciones, gor mahia leopards pronostico, apuestas kpl',
    },
    fr: {
      title: 'Pronostics Kenya Premier League (KPL) par IA | PredictPro',
      description: 'Pronostics officiels FKF Kenya Premier League couvrant Gor Mahia, AFC Leopards, Tusker FC et Kenya Police avec cotes locales.',
      keywords: 'pronostics kpl kenya, foot kenyan pronos, gor mahia afc leopards, cotes kpl',
    },
    pt: {
      title: 'Palpites da Kenya Premier League (KPL) com IA | PredictPro',
      description: 'Palpites da FKF Kenya Premier League cobrindo Gor Mahia, AFC Leopards, Tusker FC e Kenya Police FC com estatísticas xG.',
      keywords: 'palpites kpl quenia, futebol quenia palpites, gor mahia leopards, cotes kpl',
    },
    sw: {
      title: 'Utabiri wa Ligi Kuu ya Kenya (FKF KPL) na M-Pesa | PredictPro',
      description: 'Utabiri rasmi wa FKF Kenya Premier League unaohusu Gor Mahia, AFC Leopards, Tusker FC na Kenya Police kwa uhakika wa AI na M-Pesa.',
      keywords: 'utabiri wa kpl kenya leo, ligi kuu ya kenya fkf, ubashiri wa gor mahia leopards, betika sportpesa kpl',
    },
    ar: {
      title: 'توقعات الدوري الكيني الممتاز (FKF KPL) بالذكاء الاصطناعي | PredictPro',
      description: 'توقعات رسمية للدوري الكيني الممتاز تغطي جور ماهيا وليوباردز وتوسكر مع تحليلات تكتيكية وإحصائيات دقيقة.',
      keywords: 'توقعات الدوري الكيني, مباريات جور ماهيا وليوباردز, كورة كينيا اليوم, توقعات kpl',
    },
    de: {
      title: 'Kenia Premier League (KPL) KI-Vorhersagen & Form | PredictPro',
      description: 'Offizielle FKF Kenia Premier League Vorhersagen für Gor Mahia, AFC Leopards, Tusker FC und Kenya Police FC mit xG-Werten.',
      keywords: 'kpl kenia tipps, gor mahia vorhersage, afrikanischer fussball kpl, kpl quoten',
    },
  },
  '/jackpot-predictions': {
    es: {
      title: 'Predicciones SportPesa Mega Jackpot y Betika con IA | PredictPro',
      description: 'Pronósticos matemáticos de 17 partidos para SportPesa Mega Jackpot y Betika Grand. Bankers de IA y coberturas de Doble Oportunidad.',
      keywords: 'predicciones sportpesa mega jackpot, jackpot 17 partidos, betika jackpot pronosticos, combinaciones jackpot',
    },
    fr: {
      title: 'Pronostics Jackpot SportPesa (17 Matchs) & Betika par IA | PredictPro',
      description: 'Pronostics mathématiques du Mega Jackpot SportPesa 17 matchs et Betika Grand. Sélections banker IA et combinaisons double chance.',
      keywords: 'pronostics jackpot sportpesa 17 matchs, betika grand jackpot pronos, bankers jackpot ia, combinaisons jackpot',
    },
    pt: {
      title: 'Palpites do SportPesa Mega Jackpot e Betika com IA | PredictPro',
      description: 'Previsões matemáticas para o SportPesa Mega Jackpot de 17 jogos e Betika Grand. Seleções banker de IA e combinações de dupla chance.',
      keywords: 'palpites sportpesa mega jackpot, jackpot 17 jogos palpites, betika jackpot dicas, combinacoes duplas jackpot',
    },
    sw: {
      title: 'Utabiri wa SportPesa Mega Jackpot (Mechi 17) na Betika | PredictPro',
      description: 'Utabiri wa hisabati wa mechi 17 za SportPesa Mega Jackpot na Betika Grand Jackpot. Pata mechi za uhakika (bankers) na machaguo ya Double Chance.',
      keywords: 'utabiri wa sportpesa mega jackpot mechi 17, betika midweek jackpot tips, mbinu za kushinda jackpot, mikeka ya jackpot',
    },
    ar: {
      title: 'توقعات الجاكبوت الكبرى (SportPesa 17 مباراة وباتيكا) بالذكاء الاصطناعي | PredictPro',
      description: 'توقعات رياضية محسوبة لجاكبوت سبورت بيسا المكون من 17 مباراة وجاكبوت باتيكا مع خيارات البانكر المؤكدة وفرص التغطية المزدوجة.',
      keywords: 'توقعات الجاكبوت 17 مباراة, جاكبوت سبورت بيسا, توقعات باتيكا الكبرى, تذاكر الجاكبوت الذكية',
    },
    de: {
      title: 'SportPesa Mega Jackpot (17 Spiele) & Betika KI-Tipps | PredictPro',
      description: 'Mathematische 17-Spiele-Jackpot-Vorhersagen für SportPesa Mega Jackpot und Betika. KI-Banker und optimale Doppelte-Chance-Kombinationen.',
      keywords: 'sportpesa mega jackpot tipps 17 spiele, betika jackpot vorhersagen, jackpot banker kombis, toto jackpot tipps',
    },
  },
  '/world-cup-predictions': {
    es: {
      title: 'Pronósticos Copa Mundial FIFA 2026 y Clasificatorias | PredictPro',
      description: 'Predicciones con IA para las eliminatorias y torneo de la Copa Mundial FIFA 2026. Clasificaciones Elo internacionales y avance de grupos.',
      keywords: 'pronosticos mundial 2026, eliminatorias copa mundial fifa, cuotas campeon mundial 2026, predicciones selecciones fifa',
    },
    fr: {
      title: 'Pronostics Coupe du Monde FIFA 2026 & Qualifications | PredictPro',
      description: 'Pronostics éliminatoires et tournoi Coupe du Monde FIFA 2026. Classements Elo internationaux, chances de qualification et cotes.',
      keywords: 'pronostics coupe du monde 2026, qualifications mondial fifa, cotes vainqueur coupe du monde, pronos matchs internationaux',
    },
    pt: {
      title: 'Palpites da Copa do Mundo FIFA 2026 e Eliminatórias | PredictPro',
      description: 'Palpites com IA para as eliminatórias e jogos da Copa do Mundo FIFA 2026. Ratings Elo internacionais e chances de avanço na fase de grupos.',
      keywords: 'palpites copa do mundo 2026, eliminatorias copa do mundo fifa, cotes campeao mundial 2026, selecoes fifa palpites',
    },
    sw: {
      title: 'Utabiri wa Kombe la Dunia la FIFA 2026 na Mechi za Kufuzu | PredictPro',
      description: 'Utabiri wa mechi za kufuzu na fainali za Kombe la Dunia la FIFA 2026. Viwango vya Elo vya kimataifa, nafasi za makundi na odds za mechi.',
      keywords: 'utabiri wa kombe la dunia 2026, mechi za kufuzu world cup, ubashiri wa timu za taifa, odds za kombe la dunia',
    },
    ar: {
      title: 'توقعات كأس العالم 2026 والتصفيات الدولية بالذكاء الاصطناعي | PredictPro',
      description: 'توقعات تصفيات ونهائيات كأس العالم 2026. استكشف تصنيفات إيلو الدولية واحتمالات التأهل من دور المجموعات مع تحليلات الذكاء الاصطناعي.',
      keywords: 'توقعات كاس العالم 2026, تصفيات كاس العالم, مراهنات بطل كاس العالم, توقعات مباريات المنتخبات',
    },
    de: {
      title: 'FIFA WM 2026 Vorhersagen, Qualifikation & Quoten | PredictPro',
      description: 'KI-Vorhersagen für die FIFA Fußball-Weltmeisterschaft 2026 und Qualifikation. Internationale Elo-Ratings und Gruppensieg-Chancen.',
      keywords: 'fifa wm 2026 tipps, wm qualifikation vorhersagen, weltmeister 2026 quoten, laenderspiele wetten',
    },
  },
  '/afcon-predictions': {
    es: {
      title: 'Pronósticos Copa Africana de Naciones (AFCON) y CAF | PredictPro',
      description: 'Predicciones de Copa Africana de Naciones (AFCON) y Liga de Campeones CAF. Métricas de altitud, tendencias Menos de 2.5 y cuotas africanas.',
      keywords: 'pronosticos afcon copa africa, caf champions league pronosticos, futbol africano apuestas, cuotas afcon hoy',
    },
    fr: {
      title: 'Pronostics CAN (AFCON) & Ligue des Champions CAF par IA | PredictPro',
      description: 'Pronostics Coupe d\'Afrique des Nations (CAN) et Ligue des Champions CAF. Impact de l\'altitude, tendances Moins de 2.5 buts et cotes.',
      keywords: 'pronostics can afcon, ligue des champions caf pronos, paris foot africain, cotes can aujourdhui',
    },
    pt: {
      title: 'Palpites da Copa Africana de Nações (CAN / AFCON) e CAF | PredictPro',
      description: 'Palpites para a Copa Africana de Nações (CAN/AFCON) e Liga dos Campeões da CAF. Fator altitude, tendências de Menos de 2.5 gols e cotes.',
      keywords: 'palpites can afcon, caf champions league palpites, futebol africano dicas, cotes can hoje',
    },
    sw: {
      title: 'Utabiri wa AFCON (Kombe la Mataifa ya Afrika) na CAF | PredictPro',
      description: 'Utabiri wa Kombe la Mataifa ya Afrika (AFCON) na CAF Champions League. Athari za viwanja vya nyumbani, mwenendo wa Under 2.5 na odds bora.',
      keywords: 'utabiri wa afcon leo, kombe la mataifa ya afrika, caf champions league ubashiri, odds za afcon',
    },
    ar: {
      title: 'توقعات كأس أمم إفريقيا (AFCON) ودوري أبطال إفريقيا (CAF) | PredictPro',
      description: 'توقعات كأس الأمم الإفريقية ودوري أبطال إفريقيا بنماذج الذكاء الاصطناعي. تأثير الارتفاع عن سطح البحر واتجاهات أقل من 2.5 هدف.',
      keywords: 'توقعات كاس امم افريقيا اليوم, دوري ابطال افريقيا مباريات, مراهنات الكان afcon, توقعات الاندية الافريقية',
    },
    de: {
      title: 'Afrika-Cup (AFCON) & CAF Champions League KI-Tipps | PredictPro',
      description: 'Afrika Cup of Nations (AFCON) und CAF Champions League Vorhersagen. Höhen-Metriken, torarme Unter 2.5 Trends und afrikanische Clubquoten.',
      keywords: 'afcon tipps heute, afrika cup vorhersagen, caf champions league tipps, afrikanischer fussball quoten',
    },
  },
  '/responsible-gaming': {
    es: {
      title: 'Juego Responsable, Protección de Menores 18+ y Aviso Legal | PredictPro',
      description: 'Política de juego responsable de PredictPro, protección de menores 18+, líneas internacionales de ayuda y descargo informativo de estadísticas.',
      keywords: 'juego responsable apuestas, proteccion de menores 18+, ayuda ludopatia internacional, descargo estadistico futbol',
    },
    fr: {
      title: 'Jeu Responsable, Protection des Mineurs 18+ & Mentions | PredictPro',
      description: 'Politique de jeu responsable de PredictPro, protection des mineurs 18+, lignes d\'assistance internationales et avertissement informatif.',
      keywords: 'jeu responsable paris, interdiction mineurs 18+, aide jeu compulsif, avertissement statistiques foot',
    },
    pt: {
      title: 'Jogo Responsável, Proteção de Menores 18+ e Termos | PredictPro',
      description: 'Política de jogo responsável da PredictPro, proteção para maiores de 18 anos, linhas de apoio internacional e aviso de dados informativos.',
      keywords: 'jogo responsavel apostas, restricao 18 anos apostas, apoio ao jogador internacional, aviso legal dados futebol',
    },
    sw: {
      title: 'Uchezaji wa Kistaarabu (Responsible Gaming) na Umri wa 18+ | PredictPro',
      description: 'Sera ya uchezaji wa kistaarabu ya PredictPro, ulinzi wa watoto chini ya miaka 18, nambari za usaidizi na kanusho la takwimu za michezo.',
      keywords: 'uchezaji wa kistaarabu, umri wa miaka 18 na zaidi, msaada wa kuzuia uraibu wa kubeti, kanusho la takwimu za soka',
    },
    ar: {
      title: 'سياسة الألعاب المسؤولة، حماية القاصرين 18+ وإخلاء المسؤولية | PredictPro',
      description: 'سياسة المقامرة المسؤولة في PredictPro، معايير حماية القاصرين 18+، خطوط المساعدة الدولية وإخلاء المسؤولية الإحصائية والمعلوماتية.',
      keywords: 'القمار المسؤول, حماية القاصرين 18+, خطوط المساعدة الدولية للمقامرة, اخلاء المسؤولية القانونية',
    },
    de: {
      title: 'Verantwortungsvolles Spielen, 18+ Jugendschutz & Disclaimer | PredictPro',
      description: 'PredictPro Richtlinien für verantwortungsvolles Spielen, Jugendschutz ab 18 Jahren, internationale Hilfshotlines und Informationshinweis.',
      keywords: 'verantwortungsvolles spielen, 18+ jugendschutz wetten, hilfe bei spielsucht, informationshinweis sportwetten',
    },
  },
};

/**
 * Dynamically constructs natural, search-engine-optimized descriptions in the target language
 * even for custom routes, dynamic routes, or blog articles without explicit translation records.
 */
export function generateFallbackLocalizedDescription(
  canonicalPath: string,
  lang: SupportedLanguage,
  fallbackEnglishDescription: string,
  title?: string
): string {
  const cleanTitle = (title || '')
    .replace(/\s*[|—-]\s*PredictPro.*$/i, '')
    .trim();

  switch (lang) {
    case 'es':
      return normalizeSEODescription(
        `Pronósticos de fútbol con IA para ${cleanTitle || 'partidos de hoy'}. Estadísticas xG, modelos Poisson y cuotas con valor esperado positivo (+EV).`,
        'es'
      );
    case 'fr':
      return normalizeSEODescription(
        `Pronostics foot IA pour ${cleanTitle || 'les matchs du jour'}. Analyses xG avancées, matrice Poisson et cotes de valeur vérifiées.`,
        'fr'
      );
    case 'pt':
      return normalizeSEODescription(
        `Palpites de futebol com IA para ${cleanTitle || 'jogos de hoje'}. Estatísticas xG detalhadas, probabilidades Poisson e apostas de valor.`,
        'pt'
      );
    case 'sw':
      return normalizeSEODescription(
        `Utabiri wa mechi za mpira kwa AI wa ${cleanTitle || 'mechi za leo'}. Takwimu za xG, uwezekano wa Poisson na odds za uhakika.`,
        'sw'
      );
    case 'ar':
      return normalizeSEODescription(
        `توقعات مباريات كرة القدم بالذكاء الاصطناعي لـ ${cleanTitle || 'مباريات اليوم'}. إحصائيات الأهداف المتوقعة xG ونموذج بواسون لأفضل الرهانات.`,
        'ar'
      );
    case 'de':
      return normalizeSEODescription(
        `KI Fußball-Vorhersagen für ${cleanTitle || 'heutige Spiele'}. Detaillierte xG-Statistiken, Poisson-Wahrscheinlichkeiten und Value Bets.`,
        'de'
      );
    case 'en':
    default:
      return normalizeSEODescription(fallbackEnglishDescription, 'en');
  }
}

/**
 * Detects the user's preferred language and locale profile for SEO localization
 */
export function resolveUserLocale(): UserLocaleProfile {
  if (typeof window === 'undefined') {
    return {
      lang: 'en',
      locale: 'en-US',
      isRTL: false,
      ogLocale: 'en_US',
      isNonEnglish: false,
      source: 'fallback',
    };
  }

  // 1. Check URL query parameters (?lang=es, ?locale=es-ES, ?hl=fr, etc.)
  try {
    const searchParams = new URLSearchParams(window.location.search);
    const queryLang = searchParams.get('lang') || searchParams.get('locale') || searchParams.get('hl');
    if (queryLang) {
      const lower = queryLang.toLowerCase();
      const code = lower.split('-')[0].split('_')[0] as SupportedLanguage;
      if (['en', 'sw', 'fr', 'es', 'pt', 'ar', 'de'].includes(code)) {
        return {
          lang: code,
          locale: queryLang,
          isRTL: code === 'ar',
          ogLocale: getOgLocaleForLang(code, queryLang),
          isNonEnglish: code !== 'en',
          source: 'query_param',
        };
      }
    }
  } catch {}

  // 2. Check user explicit preference from localStorage
  try {
    const rawPrefs = localStorage.getItem('predictpro_user_preferences_v2');
    if (rawPrefs) {
      const parsed = JSON.parse(rawPrefs);
      if (parsed?.language && ['en', 'sw', 'fr', 'es', 'pt', 'ar', 'de'].includes(parsed.language)) {
        const code = parsed.language as SupportedLanguage;
        return {
          lang: code,
          locale: code,
          isRTL: code === 'ar',
          ogLocale: getOgLocaleForLang(code, code),
          isNonEnglish: code !== 'en',
          source: 'preferences',
        };
      }
    }

    const saved = localStorage.getItem('predictpro_language') || localStorage.getItem('i18nextLng');
    if (saved) {
      const code = saved.toLowerCase().split('-')[0].split('_')[0] as SupportedLanguage;
      if (['en', 'sw', 'fr', 'es', 'pt', 'ar', 'de'].includes(code)) {
        return {
          lang: code,
          locale: saved,
          isRTL: code === 'ar',
          ogLocale: getOgLocaleForLang(code, saved),
          isNonEnglish: code !== 'en',
          source: 'stored_lang',
        };
      }
    }
  } catch {}

  // 3. Check navigator.languages / navigator.language
  try {
    const rawLocales = (navigator.languages && navigator.languages.length > 0)
      ? navigator.languages
      : [navigator.language || 'en'];

    for (const raw of rawLocales) {
      if (!raw) continue;
      const lower = raw.toLowerCase();
      const code = lower.split('-')[0].split('_')[0] as SupportedLanguage;
      if (['sw', 'fr', 'es', 'pt', 'ar', 'de', 'en'].includes(code)) {
        return {
          lang: code,
          locale: raw,
          isRTL: code === 'ar',
          ogLocale: getOgLocaleForLang(code, raw),
          isNonEnglish: code !== 'en',
          source: 'navigator',
        };
      }
    }
  } catch {}

  // 4. Geolocation & Timezone heuristics via geoRegionService
  try {
    const geo = detectUserGeographicRegion();
    const tz = geo.detectedTimezone || '';
    if (geo.regionId === 'east_africa' && (tz.includes('Nairobi') || tz.includes('Dar_es_Salaam'))) {
      return {
        lang: 'sw',
        locale: 'sw-KE',
        isRTL: false,
        ogLocale: 'sw_KE',
        isNonEnglish: true,
        source: 'geo_region',
      };
    }
    if (geo.regionId === 'latin_america') {
      if (tz.includes('Sao_Paulo') || tz.includes('Fortaleza') || tz.includes('Recife') || tz.includes('Manaus')) {
        return {
          lang: 'pt',
          locale: 'pt-BR',
          isRTL: false,
          ogLocale: 'pt_BR',
          isNonEnglish: true,
          source: 'geo_region',
        };
      }
      return {
        lang: 'es',
        locale: 'es-MX',
        isRTL: false,
        ogLocale: 'es_MX',
        isNonEnglish: true,
        source: 'geo_region',
      };
    }
    if (geo.regionId === 'north_africa_middle_east') {
      return {
        lang: 'ar',
        locale: 'ar-SA',
        isRTL: true,
        ogLocale: 'ar_SA',
        isNonEnglish: true,
        source: 'geo_region',
      };
    }
    if (tz.includes('Madrid')) {
      return { lang: 'es', locale: 'es-ES', isRTL: false, ogLocale: 'es_ES', isNonEnglish: true, source: 'geo_region' };
    }
    if (tz.includes('Paris')) {
      return { lang: 'fr', locale: 'fr-FR', isRTL: false, ogLocale: 'fr_FR', isNonEnglish: true, source: 'geo_region' };
    }
    if (tz.includes('Berlin') || tz.includes('Vienna') || tz.includes('Zurich')) {
      return { lang: 'de', locale: 'de-DE', isRTL: false, ogLocale: 'de_DE', isNonEnglish: true, source: 'geo_region' };
    }
    if (tz.includes('Lisbon')) {
      return { lang: 'pt', locale: 'pt-PT', isRTL: false, ogLocale: 'pt_PT', isNonEnglish: true, source: 'geo_region' };
    }
  } catch {}

  return {
    lang: 'en',
    locale: 'en-US',
    isRTL: false,
    ogLocale: 'en_US',
    isNonEnglish: false,
    source: 'fallback',
  };
}

function getOgLocaleForLang(lang: SupportedLanguage, rawLocale: string): string {
  const norm = rawLocale.toLowerCase();
  if (lang === 'es') {
    if (norm.includes('mx')) return 'es_MX';
    if (norm.includes('ar')) return 'es_AR';
    if (norm.includes('co')) return 'es_CO';
    if (norm.includes('cl')) return 'es_CL';
    return 'es_ES';
  }
  if (lang === 'pt') {
    if (norm.includes('br')) return 'pt_BR';
    if (norm.includes('ao')) return 'pt_AO';
    if (norm.includes('mz')) return 'pt_MZ';
    return 'pt_PT';
  }
  if (lang === 'fr') {
    if (norm.includes('ca')) return 'fr_CA';
    if (norm.includes('sn')) return 'fr_SN';
    if (norm.includes('ci')) return 'fr_CI';
    if (norm.includes('cd')) return 'fr_CD';
    if (norm.includes('cm')) return 'fr_CM';
    if (norm.includes('ma')) return 'fr_MA';
    return 'fr_FR';
  }
  if (lang === 'sw') {
    if (norm.includes('tz')) return 'sw_TZ';
    return 'sw_KE';
  }
  if (lang === 'ar') {
    if (norm.includes('eg')) return 'ar_EG';
    if (norm.includes('ae')) return 'ar_AE';
    if (norm.includes('ma')) return 'ar_MA';
    return 'ar_SA';
  }
  if (lang === 'de') {
    if (norm.includes('at')) return 'de_AT';
    if (norm.includes('ch')) return 'de_CH';
    return 'de_DE';
  }
  if (norm.includes('gb') || norm.includes('uk')) return 'en_GB';
  if (norm.includes('ke')) return 'en_KE';
  if (norm.includes('ng')) return 'en_NG';
  if (norm.includes('za')) return 'en_ZA';
  if (norm.includes('gh')) return 'en_GH';
  if (norm.includes('tz')) return 'en_TZ';
  if (norm.includes('ug')) return 'en_UG';
  if (norm.includes('in')) return 'en_IN';
  if (norm.includes('ca')) return 'en_CA';
  if (norm.includes('au')) return 'en_AU';
  return 'en_US';
}

function getLocalizedMatchPredictionSEO(
  matchSeo: ResolvedMatchSEOData,
  lang: SupportedLanguage
): { title: string; description: string; keywords: string } {
  const h = matchSeo.homeTeam;
  const a = matchSeo.awayTeam;
  const l = matchSeo.league;

  if (lang === 'es') {
    return {
      title: `${h} vs ${a} Predicción IA, Estadísticas xG y Cuotas`,
      description: `Pronóstico de fútbol para ${h} vs ${a} en ${l}. Análisis de goles esperados xG, matriz Poisson de resultado exacto y cuotas con valor.`,
      keywords: `${h.toLowerCase()} vs ${a.toLowerCase()} prediccion, pronostico ${h.toLowerCase()} ${a.toLowerCase()}, cuotas ${l.toLowerCase()}, resultado exacto futbol`,
    };
  }
  if (lang === 'fr') {
    return {
      title: `${h} vs ${a} Pronostic Foot IA, Stats xG et Cotes`,
      description: `Pronostic foot pour ${h} vs ${a} en ${l}. Statistiques Expected Goals (xG), scores exacts Poisson et cotes de valeur vérifiées.`,
      keywords: `pronostic ${h.toLowerCase()} ${a.toLowerCase()}, cotes ${h.toLowerCase()} vs ${a.toLowerCase()}, stats xg ${l.toLowerCase()}`,
    };
  }
  if (lang === 'pt') {
    return {
      title: `${h} vs ${a} Palpite IA, Estatísticas xG e Cotes`,
      description: `Palpite de futebol para ${h} vs ${a} no ${l}. Análise quantitativa de gols xG, placar exato Poisson e apostas de valor.`,
      keywords: `palpite ${h.toLowerCase()} vs ${a.toLowerCase()}, prognostico ${h.toLowerCase()} ${a.toLowerCase()}, cotes ${l.toLowerCase()}`,
    };
  }
  if (lang === 'sw') {
    return {
      title: `${h} vs ${a} Utabiri wa Mechi kwa AI na Takwimu za xG`,
      description: `Utabiri wa mechi ya mpira wa miguu kwa ${h} dhidi ya ${a} katika ${l}. Takwimu za xG, odds za uhakika na matokeo sahihi ya Poisson.`,
      keywords: `utabiri wa ${h.toLowerCase()} dhidi ya ${a.toLowerCase()}, odds za ${h.toLowerCase()} vs ${a.toLowerCase()}, ubashiri wa soka`,
    };
  }
  if (lang === 'ar') {
    return {
      title: `توقعات مباراة ${h} ضد ${a} بالذكاء الاصطناعي وإحصائيات xG`,
      description: `تحليل وتوقعات مباراة ${h} ضد ${a} في ${l}. إحصائيات الأهداف المتوقعة (xG) ونموذج بواسون للنتيجة الدقيقة وأفضل الرهانات.`,
      keywords: `توقعات مباراة ${h} و ${a}, تحليل مباراة ${h} ضد ${a}, احصائيات xG ${l}`,
    };
  }
  if (lang === 'de') {
    return {
      title: `${h} vs ${a} KI Fußball-Vorhersage, xG & Quoten`,
      description: `Fußball-Vorhersage für ${h} gegen ${a} in der ${l}. Bivariate Poisson-Ergebnis-Matrix, Expected Goals (xG) Analyse und Value Bets.`,
      keywords: `${h.toLowerCase()} vs ${a.toLowerCase()} tipp, vorhersage ${h.toLowerCase()} gegen ${a.toLowerCase()}, quoten ${l.toLowerCase()}`,
    };
  }

  return {
    title: matchSeo.seoTitle,
    description: matchSeo.seoDescription,
    keywords: matchSeo.keywords,
  };
}
function upsertMetaTag(attrName: 'name' | 'property' | 'http-equiv', attrValue: string, content: string) {
  if (typeof document === 'undefined') return;
  const all = Array.from(
    document.head.querySelectorAll(`meta[${attrName}="${attrValue}"]`)
  ) as HTMLMetaElement[];
  let el = all[0] || null;
  if (all.length > 1) {
    for (let i = 1; i < all.length; i++) {
      all[i].remove();
    }
  }
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attrName, attrValue);
    document.head.appendChild(el);
  }
  if (el.getAttribute('content') !== content) {
    el.setAttribute('content', content);
  }
}

/**
 * Helper to upsert a single deduplicated <link> tag in document.head
 */
function upsertLinkTag(rel: string, href: string, hreflang?: string) {
  if (typeof document === 'undefined') return;
  const selector = hreflang
    ? `link[rel="${rel}"][hreflang="${hreflang}"]`
    : `link[rel="${rel}"]:not([hreflang])`;
  const all = Array.from(document.head.querySelectorAll(selector)) as HTMLLinkElement[];
  let el = all[0] || null;
  if (all.length > 1) {
    for (let i = 1; i < all.length; i++) {
      all[i].remove();
    }
  }
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', rel);
    if (hreflang) {
      el.setAttribute('hreflang', hreflang);
    }
    document.head.appendChild(el);
  }
  if (el.getAttribute('href') !== href) {
    el.setAttribute('href', href);
  }
}

function upsertMultiMetaTagValues(attrName: 'name' | 'property', attrValue: string, values: string[]) {
  if (typeof document === 'undefined') return;
  const existing = Array.from(
    document.head.querySelectorAll(`meta[${attrName}="${attrValue}"]`)
  ) as HTMLMetaElement[];

  for (let i = 0; i < values.length; i++) {
    let el = existing[i] || null;
    if (!el) {
      el = document.createElement('meta');
      el.setAttribute(attrName, attrValue);
      document.head.appendChild(el);
    }
    if (el.getAttribute('content') !== values[i]) {
      el.setAttribute('content', values[i]);
    }
  }

  if (existing.length > values.length) {
    for (let i = values.length; i < existing.length; i++) {
      existing[i].remove();
    }
  }
}

let activeComponentSEOOverrideCount = 0;
let lastSyncedSecondaryHeadSignature = '';

/**
 * Dynamically manages and synchronizes <title>, meta description, OpenGraph tags,
 * Twitter Cards, canonical URLs, and JSON-LD structured data based on the active route.
 */
export function useSEOManager(options: SEOManagerOptions = {}): ResolvedSEOMetadata {
  const location = useLocation();
  const activePathname = location.pathname || '/';
  const isExplicitOverride = Boolean(
    options.title ||
      options.description ||
      options.canonical ||
      options.matchPrediction ||
      options.article ||
      options.faq ||
      options.structuredData ||
      options.noIndex !== undefined
  );


  // Reactive locale state to handle URL changes, storage events, or preference updates
  const [userLocale, setUserLocale] = useState<UserLocaleProfile>(() => resolveUserLocale());

  useEffect(() => {
    setUserLocale(resolveUserLocale());
  }, [location.pathname, location.search]);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const handleLocaleChange = () => {
      setUserLocale(resolveUserLocale());
    };

    window.addEventListener('storage', handleLocaleChange);
    window.addEventListener('popstate', handleLocaleChange);
    window.addEventListener('predictpro:language_change', handleLocaleChange);

    return () => {
      window.removeEventListener('storage', handleLocaleChange);
      window.removeEventListener('popstate', handleLocaleChange);
      window.removeEventListener('predictpro:language_change', handleLocaleChange);
    };
  }, []);

  const resolved = useMemo<ResolvedSEOMetadata>(() => {
    const routeDefaults = resolveDynamicRouteConfig(activePathname);

    // Automatically detect individual match prediction pages (/predict/:matchSlug or /match/:matchSlug)
    // or explicit matchPrediction passed via <SEO matchPrediction={...} />
    const isMatchPredictionRoute =
      Boolean(options.matchPrediction) ||
      /^\/(?:predict|match)\/[^/]+$/i.test(activePathname.replace(/\/+$/, ''));

    const matchSeo = isMatchPredictionRoute
      ? resolveMatchPredictionForSEO(
          options.canonical || activePathname,
          options.matchPrediction
        )
      : null;

    const rawCanonicalPath =
      options.canonical || matchSeo?.canonicalPath || routeDefaults.canonicalPath || activePathname;
    const canonicalPath = rawCanonicalPath.startsWith('/') ? rawCanonicalPath : `/${rawCanonicalPath}`;
    const canonicalUrl = rawCanonicalPath.startsWith('http')
      ? rawCanonicalPath
      : `${BASE_URL}${canonicalPath === '/' ? '/' : canonicalPath.replace(/\/+$/, '')}`;

    // Compute multi-lingual localized descriptions for all supported languages
    const supportedLangs: SupportedLanguage[] = ['en', 'sw', 'fr', 'es', 'pt', 'ar', 'de'];
    const localizedDescriptionsByLang: Record<SupportedLanguage, string> = {
      en: normalizeSEODescription(routeDefaults.description, 'en'),
      sw: '',
      fr: '',
      es: '',
      pt: '',
      ar: '',
      de: '',
    };

    for (const l of supportedLangs) {
      if (l === 'en') continue;
      const routeDesc = LOCALIZED_ROUTE_METADATA[canonicalPath]?.[l]?.description;
      const matchDesc = matchSeo ? getLocalizedMatchPredictionSEO(matchSeo, l).description : '';
      localizedDescriptionsByLang[l] = normalizeSEODescription(
        matchDesc ||
          routeDesc ||
          generateFallbackLocalizedDescription(
            canonicalPath,
            l,
            routeDefaults.description,
            routeDefaults.title
          ),
        l
      );
    }

    // Dynamic localized metadata resolution for detected non-English speaking regions
    const localizedMatch =
      matchSeo && userLocale.lang !== 'en'
        ? getLocalizedMatchPredictionSEO(matchSeo, userLocale.lang)
        : null;

    const routeLocalized =
      userLocale.lang !== 'en'
        ? LOCALIZED_ROUTE_METADATA[canonicalPath]?.[userLocale.lang]
        : null;

    const rawTitle =
      options.title ||
      localizedMatch?.title ||
      routeLocalized?.title ||
      matchSeo?.seoTitle ||
      routeDefaults.title;

    const candidateTitle =
      rawTitle === routeDefaults.title || rawTitle.includes('PredictPro')
        ? rawTitle
        : rawTitle.length + 13 <= 70
          ? `${rawTitle} | PredictPro`
          : rawTitle;
    const fullTitle = normalizeSEOTitle(candidateTitle);

    const rawDescription =
      options.description ||
      localizedMatch?.description ||
      routeLocalized?.description ||
      (userLocale.lang !== 'en'
        ? generateFallbackLocalizedDescription(
            canonicalPath,
            userLocale.lang,
            routeDefaults.description,
            routeDefaults.title
          )
        : matchSeo?.seoDescription || routeDefaults.description);
    const webPageDescription = normalizeSEODescription(rawDescription, userLocale.lang);
    const description = webPageDescription;

    const image = options.image || DEFAULT_IMAGE;
    const type = options.type || (matchSeo ? 'article' : routeDefaults.type) || 'website';
    const contextualIntegration = getContextualPageIntegration(canonicalPath);
    const baseKeywords =
      options.keywords ||
      localizedMatch?.keywords ||
      routeLocalized?.keywords ||
      matchSeo?.keywords ||
      routeDefaults.keywords;
    const mergedKeywordList = Array.from(
      new Set(
        [
          ...baseKeywords.split(',').map((k) => k.trim()).filter(Boolean),
          ...contextualIntegration.competitorKeywords,
        ]
      )
    );
    const keywords = mergedKeywordList.slice(0, 18).join(', ');
    const noIndex = options.noIndex ?? routeDefaults.noIndex ?? false;

    const breadcrumbs =
      options.breadcrumbs && options.breadcrumbs.length > 0
        ? options.breadcrumbs
        : deriveRouteBreadcrumbs(canonicalPath, fullTitle);

    const hreflangLinks: Array<{ hreflang: string; href: string }> = GLOBAL_HREFLANGS.map(
      (langCode) => ({
        hreflang: langCode,
        href: buildHreflangUrl(canonicalUrl, langCode),
      })
    );

    // If the detected locale has a specific regional tag (e.g. sw-KE, es-MX) not explicitly in GLOBAL_HREFLANGS,
    // guarantee self-referential hreflang tag is present
    if (
      userLocale.locale &&
      !GLOBAL_HREFLANGS.includes(userLocale.locale) &&
      userLocale.locale !== userLocale.lang
    ) {
      hreflangLinks.push({
        hreflang: userLocale.locale,
        href: buildHreflangUrl(canonicalUrl, userLocale.locale),
      });
    }

    const breadcrumbListSchema = {
      '@type': 'BreadcrumbList',
      '@id': `${canonicalUrl}#breadcrumb`,
      itemListElement: breadcrumbs.map((crumb, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        name: crumb.name,
        item: crumb.item.startsWith('http') ? crumb.item : `${BASE_URL}${crumb.item}`,
      })),
    };

    const webPageSchema: Record<string, unknown> = {
      '@type': 'WebPage',
      '@id': `${canonicalUrl}#webpage`,
      url: canonicalUrl,
      name: fullTitle,
      description: webPageDescription,
      isPartOf: {
        '@type': 'WebSite',
        '@id': `${BASE_URL}/#website`,
      },
      breadcrumb: {
        '@id': `${canonicalUrl}#breadcrumb`,
      },
      primaryImageOfPage: {
        '@type': 'ImageObject',
        url: image,
        width: 1200,
        height: 630,
      },
      inLanguage: userLocale.locale || userLocale.lang,
      potentialAction: {
        '@type': 'ReadAction',
        target: [canonicalUrl],
      },
    };

    if (matchSeo) {
      webPageSchema.datePublished = matchSeo.publishedTime;
      webPageSchema.dateModified = matchSeo.modifiedTime;
      webPageSchema.mainEntity = { '@id': `${canonicalUrl}#sportsevent` };
    }

    const matchJsonLdNodes =
      matchSeo && !noIndex
        ? buildMatchPredictionJsonLdNodes(
            { ...matchSeo, canonicalUrl, canonicalPath },
            image
          )
        : [];

    // Build official Schema.org Article / BlogPosting structured data for all indexable pages
    // so every page containing <article> has complete Article & SpeakableSpecification machine readability.
    let articleSchema: Record<string, unknown> | null = null;
    const isBlogRoute = canonicalPath.startsWith('/blog/');
    const shouldGenerateArticle = !noIndex;

    if (shouldGenerateArticle) {
      const artOpt = options.article;
      const pubDate =
        artOpt?.publishedTime ||
        matchSeo?.publishedTime ||
        (isBlogRoute ? '2026-09-30T00:00:00Z' : '2026-01-15T00:00:00Z');
      const modDate = artOpt?.modifiedTime || matchSeo?.modifiedTime || '2026-11-13T06:00:00Z';
      const authorName =
        artOpt?.authorName ||
        (matchSeo
          ? 'PredictPro Quantitative Football Intelligence'
          : 'PredictPro Sports Analytics Editorial Team');
      const headline =
        artOpt?.headline ||
        fullTitle.replace(/\s*\|\s*PredictPro.*$/i, '').trim();

      articleSchema = {
        '@type': isBlogRoute ? 'BlogPosting' : 'Article',
        '@id': `${canonicalUrl}#article`,
        isPartOf: { '@id': `${canonicalUrl}#webpage` },
        headline,
        name: headline,
        description: webPageDescription,
        image: {
          '@type': 'ImageObject',
          url: image,
          width: 1200,
          height: 630,
        },
        datePublished: pubDate,
        dateModified: modDate,
        mainEntityOfPage: {
          '@type': 'WebPage',
          '@id': `${canonicalUrl}#webpage`,
        },
        author: {
          '@type': 'Organization',
          name: authorName,
          url: BASE_URL,
        },
        publisher: {
          '@type': 'Organization',
          '@id': `${BASE_URL}/#organization`,
          name: 'PredictPro',
          logo: {
            '@type': 'ImageObject',
            url: `${BASE_URL}/icon-512.png`,
            width: 512,
            height: 512,
          },
        },
        speakable: {
          '@type': 'SpeakableSpecification',
          cssSelector: ['h1', '[data-speakable="true"]', '[data-ai-citation-block="true"]'],
        },
        inLanguage: userLocale.locale || userLocale.lang,
        ...(artOpt?.section || matchSeo?.league
          ? { articleSection: artOpt?.section || matchSeo?.league }
          : {}),
        ...(artOpt?.tags ? { keywords: artOpt.tags.join(', ') } : {}),
        ...(artOpt?.wordCount ? { wordCount: artOpt.wordCount } : {}),
      };
    }

    // Build FAQPage schema if FAQ items are supplied
    let faqSchema: Record<string, unknown> | null = null;
    if (options.faq && options.faq.length > 0) {
      faqSchema = {
        '@type': 'FAQPage',
        '@id': `${canonicalUrl}#faq`,
        mainEntity: options.faq.map((item) => ({
          '@type': 'Question',
          name: item.question,
          acceptedAnswer: {
            '@type': 'Answer',
            text: item.answer,
          },
        })),
      };
    }

    // Build VideoObject schema if educational video briefing metadata is supplied
    let videoSchema: Record<string, unknown> | null = null;
    if (options.video && !noIndex) {
      videoSchema = {
        '@type': 'VideoObject',
        '@id': `${canonicalUrl}#video`,
        name: options.video.name,
        description: options.video.description,
        thumbnailUrl: [options.video.thumbnailUrl || image],
        uploadDate: options.video.uploadDate,
        ...(options.video.duration ? { duration: options.video.duration } : {}),
        ...(options.video.contentUrl ? { contentUrl: options.video.contentUrl } : {}),
        ...(options.video.embedUrl ? { embedUrl: options.video.embedUrl } : {}),
        publisher: {
          '@type': 'Organization',
          '@id': `${BASE_URL}/#organization`,
          name: 'PredictPro Intelligence',
          logo: {
            '@type': 'ImageObject',
            url: `${BASE_URL}/icon-512.png`,
            width: 512,
            height: 512,
          },
        },
        inLanguage: userLocale.locale || userLocale.lang,
      };
    }

    const structuredData = {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'WebSite',
          '@id': `${BASE_URL}/#website`,
          url: BASE_URL,
          name: SITE_NAME,
          description:
            'Explore international football through team statistics, player performance, expected goals, match analysis and AI-powered football education.',
          potentialAction: {
            '@type': 'SearchAction',
            target: { '@type': 'EntryPoint', urlTemplate: `${BASE_URL}/football-explorer?q={search_term_string}` },
            'query-input': 'required name=search_term_string',
          },
        },
        {
          '@type': 'Organization',
          '@id': `${BASE_URL}/#organization`,
          name: 'PredictPro Intelligence',
          url: BASE_URL,
          logo: { '@type': 'ImageObject', url: `${BASE_URL}/icon-512.png`, width: 512, height: 512 },
          sameAs: ['https://twitter.com/PredictProAI'],
          areaServed: [
            { '@type': 'Continent', name: 'Africa' },
            { '@type': 'Continent', name: 'Europe' },
            { '@type': 'Continent', name: 'North America' },
            { '@type': 'Continent', name: 'South America' },
            { '@type': 'Continent', name: 'Asia' },
            { '@type': 'Continent', name: 'Oceania' },
          ],
          contactPoint: {
            '@type': 'ContactPoint',
            email: 'editorial@predictpro.guru',
            contactType: 'editorial support',
            availableLanguage: ['en', 'sw', 'fr', 'ar', 'pt', 'es', 'de'],
          },
        },
        {
          '@type': 'SportsOrganization',
          name: 'PredictPro Intelligence',
          sport: 'Association Football',
          url: BASE_URL,
          description: 'International football intelligence and educational statistical analytics platform covering 40+ competitions worldwide.',
        },
        webPageSchema,
        breadcrumbListSchema,
        ...(articleSchema ? [articleSchema] : []),
        ...(videoSchema ? [videoSchema] : []),
        ...(faqSchema ? [faqSchema] : []),
        ...matchJsonLdNodes,
        ...(options.structuredData ? [options.structuredData] : []),
      ],
    };

    return {
      title: rawTitle,
      fullTitle,
      description,
      webPageDescription,
      canonicalPath,
      canonicalUrl,
      image,
      type,
      keywords,
      noIndex,
      breadcrumbs,
      breadcrumbSchema: breadcrumbListSchema,
      articleSchema,
      faqSchema,
      videoSchema,
      structuredData,
      matchSeo,
      detectedLocale: userLocale,
      localizedDescriptionsByLang,
      hreflangLinks,
    };
  }, [
    activePathname,
    options.title,
    options.description,
    options.canonical,
    options.image,
    options.type,
    options.keywords,
    options.noIndex,
    options.structuredData,
    options.breadcrumbs,
    options.matchPrediction,
    options.article,
    options.faq,
    options.video,
    userLocale,
  ]);

  useEffect(() => {
    if (!isExplicitOverride) return;
    activeComponentSEOOverrideCount++;
    return () => {
      activeComponentSEOOverrideCount = Math.max(0, activeComponentSEOOverrideCount - 1);
    };
  }, [isExplicitOverride]);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    // If a child page component has mounted an explicit <SEO {...props} /> override,
    // prevent the root fallback initializer from clobbering page-specific metadata.
    if (!isExplicitOverride && activeComponentSEOOverrideCount > 0) {
      return;
    }

    // 1. Synchronize Document Title, Primary Description & Canonical immediately
    if (document.title !== resolved.fullTitle) {
      document.title = resolved.fullTitle;
    }

    if (document.documentElement) {
      document.documentElement.lang = resolved.detectedLocale.locale || resolved.detectedLocale.lang;
      document.documentElement.dir = resolved.detectedLocale.isRTL ? 'rtl' : 'ltr';
    }

    const isWwwHost =
      typeof window !== 'undefined' &&
      window.location &&
      window.location.hostname === 'www.predictpro.guru';
    const domCanonicalUrl = isWwwHost
      ? resolved.canonicalUrl.replace('https://predictpro.guru', 'https://www.predictpro.guru')
      : resolved.canonicalUrl;

    upsertMetaTag('name', 'description', resolved.description);
    upsertMetaTag('name', 'google-adsense-account', 'ca-pub-1375386376692976');
    upsertLinkTag('canonical', domCanonicalUrl);

    if (
      document.head &&
      !document.head.querySelector(
        'script[src*="pagead2.googlesyndication.com/pagead/js/adsbygoogle.js"]'
      )
    ) {
      const adsScript = document.createElement('script');
      adsScript.async = true;
      adsScript.src =
        'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-1375386376692976';
      adsScript.crossOrigin = 'anonymous';
      document.head.appendChild(adsScript);
    }

    // Defer secondary head tag mutations (35+ hreflang links, 20 og:locale:alternate tags, JSON-LD serialization)
    // off the critical hydration frame and skip redundant DOM queries when route metadata has not changed.
    const nextSignature = `${domCanonicalUrl}|${resolved.fullTitle}|${resolved.description}|${resolved.detectedLocale.locale}|${resolved.noIndex}|${Boolean(resolved.matchSeo)}`;
    if (lastSyncedSecondaryHeadSignature === nextSignature) {
      return;
    }

    const syncSecondaryHeadTags = () => {
      if (!isExplicitOverride && activeComponentSEOOverrideCount > 0) {
        return;
      }
      if (lastSyncedSecondaryHeadSignature === nextSignature) {
        return;
      }
      lastSyncedSecondaryHeadSignature = nextSignature;

      const robotsDirective = resolved.noIndex
        ? 'noindex,nofollow'
        : 'index,follow,max-snippet:-1,max-image-preview:large,max-video-preview:-1';

      upsertMetaTag('name', 'keywords', resolved.keywords);
      upsertMetaTag('name', 'robots', robotsDirective);
      upsertMetaTag('name', 'googlebot', robotsDirective);
      upsertMetaTag(
        'name',
        'googlebot-news',
        resolved.noIndex ? 'noindex,nofollow' : 'index,follow,max-image-preview:large,max-snippet:-1'
      );
      upsertMetaTag(
        'http-equiv',
        'content-language',
        resolved.detectedLocale.locale || resolved.detectedLocale.lang
      );
      upsertMetaTag('name', 'language', resolved.detectedLocale.lang);

      for (const [langCode, localizedDesc] of Object.entries(resolved.localizedDescriptionsByLang)) {
        if (localizedDesc) {
          upsertMetaTag('name', `description:${langCode}`, localizedDesc);
        }
      }

      const validHreflangs = new Set<string>();
      for (const item of resolved.hreflangLinks) {
        validHreflangs.add(item.hreflang);
        const domHref = isWwwHost
          ? item.href.replace('https://predictpro.guru', 'https://www.predictpro.guru')
          : item.href;
        upsertLinkTag('alternate', domHref, item.hreflang);
      }
      pruneAlternateHreflangTags(validHreflangs);

      const imageAlt = resolved.matchSeo
        ? `${resolved.matchSeo.homeTeam} vs ${resolved.matchSeo.awayTeam} AI Football Prediction, Lineups & xG Stats`
        : resolved.fullTitle;

      upsertMetaTag('property', 'og:type', resolved.type);
      upsertMetaTag('property', 'og:url', domCanonicalUrl);
      upsertMetaTag('property', 'og:title', resolved.fullTitle);
      upsertMetaTag('property', 'og:description', resolved.description);
      upsertMetaTag('property', 'og:image', resolved.image);
      upsertMetaTag('property', 'og:image:width', '1200');
      upsertMetaTag('property', 'og:image:height', '630');
      upsertMetaTag('property', 'og:image:alt', imageAlt);
      upsertMetaTag('property', 'og:site_name', SITE_NAME);
      upsertMetaTag('property', 'og:locale', resolved.detectedLocale.ogLocale);

      const ogAlternateLocales = [
        'en_US', 'en_GB', 'en_KE', 'en_NG', 'en_ZA', 'en_GH', 'en_IN', 'en_CA', 'en_AU',
        'es_ES', 'es_MX', 'es_AR', 'pt_BR', 'pt_PT', 'fr_FR', 'fr_CA', 'de_DE', 'sw_KE', 'ar_SA', 'ar_EG'
      ].filter((loc) => loc !== resolved.detectedLocale.ogLocale);

      upsertMultiMetaTagValues('property', 'og:locale:alternate', ogAlternateLocales);

      if (resolved.matchSeo) {
        upsertMetaTag('property', 'article:published_time', resolved.matchSeo.publishedTime);
        upsertMetaTag('property', 'article:modified_time', resolved.matchSeo.modifiedTime);
        upsertMetaTag('property', 'article:section', resolved.matchSeo.league);
        upsertMetaTag('property', 'article:author', 'PredictPro Quantitative Football Intelligence');
      }

      upsertMetaTag('name', 'twitter:card', 'summary_large_image');
      upsertMetaTag('name', 'twitter:site', '@PredictProAI');
      upsertMetaTag('name', 'twitter:creator', '@PredictProAI');
      upsertMetaTag('name', 'twitter:title', resolved.fullTitle);
      upsertMetaTag('name', 'twitter:description', resolved.description);
      upsertMetaTag('name', 'twitter:image', resolved.image);
      upsertMetaTag('name', 'twitter:image:alt', imageAlt);

      const scriptId = 'predictpro-dynamic-seo-jsonld';
      const preservedIds = new Set([
        scriptId,
        'prerender-route-jsonld',
        'server-prerender-jsonld',
      ]);
      const allJsonLdScripts = Array.from(
        document.head.querySelectorAll('script[type="application/ld+json"]')
      ) as HTMLScriptElement[];
      for (const s of allJsonLdScripts) {
        if (!preservedIds.has(s.id)) {
          s.remove();
        }
      }

      let scriptEl = document.getElementById(scriptId) as HTMLScriptElement | null;
      if (!scriptEl) {
        scriptEl = document.createElement('script');
        scriptEl.id = scriptId;
        scriptEl.type = 'application/ld+json';
        document.head.appendChild(scriptEl);
      }
      const rawJsonString = JSON.stringify(resolved.structuredData);
      const jsonString = isWwwHost
        ? rawJsonString.replace(/https:\/\/predictpro\.guru/g, 'https://www.predictpro.guru')
        : rawJsonString;
      if (scriptEl.textContent !== jsonString) {
        scriptEl.textContent = jsonString;
      }
    };

    const timerId = window.setTimeout(syncSecondaryHeadTags, 60);
    return () => window.clearTimeout(timerId);
  }, [resolved, isExplicitOverride]);

  return resolved;
}


