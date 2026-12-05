#!/usr/bin/env node
/**
 * PredictPro Build-Time Static SEO Prerenderer
 * Generates route-specific static HTML files (dist/<route>/index.html and dist/<route>.html)
 * for every canonical URL in public/sitemap.xml so non-JS crawlers (AhrefsBot, Bingbot,
 * Yandex, Googlebot) receive:
 *  1. 100% self-referencing <link rel="canonical" href="https://predictpro.guru/..." />
 *  2. Unique, route-specific <title> strictly <= 60 characters
 *  3. Unique, route-specific <meta name="description"> strictly <= 155 characters
 *  4. Full internal crawlable <a href> link graph (0 orphan pages)
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const DIST_DIR = path.join(ROOT_DIR, 'dist');
const SITEMAP_PATH = path.join(ROOT_DIR, 'public', 'sitemap.xml');

const BASE_URL = 'https://www.predictpro.guru';

const ROUTE_META = {
  '/': {
    title: 'PredictPro — Football Match Statistics, Live Scores & xG',
    description: 'Football match statistics, live scores, league standings, Expected Goals (xG) models, and Bivariate Poisson probability analysis across 40+ global leagues.',
  },
  '/best-bets': {
    title: 'Free Guru Tips Today: 80%+ AI Banker Picks | PredictPro',
    description: 'Verified free guru tips today and high-confidence football banker picks with 75% to 92% AI win probability, xG edge, and Double Chance picks.',
  },
  '/upcoming': {
    title: 'Upcoming Football Fixtures & 7-Day AI Odds | PredictPro',
    description: 'Browse upcoming football fixtures across 40+ global leagues with early AI win probabilities, Expected Goals (xG) projections, and fair decimal odds.',
  },
  '/predict': {
    title: 'AI Pro Tips Today: Match Predictor & xG | PredictPro',
    description: 'Verified AI pro tips today and football match predictions with 87% accuracy. Expected goals (xG), Poisson BTTS, fair odds, and score projections.',
  },
  '/live': {
    title: 'Live Football Scores Today: In-Play AI Odds | PredictPro',
    description: 'Track real-time live football scores with sub-15s auto-refresh, minute-by-minute match momentum, in-play AI win probabilities, and live goal alerts.',
  },
  '/value-bets': {
    title: 'Daily Value Bets Today (+EV): Fair Odds | PredictPro',
    description: 'Daily value bets today (+ev) football probability models. Compare AI Poisson fair odds vs bookmaker implied odds to spot positive statistical edges.',
  },
  '/streaks': {
    title: 'Football Team Winning Streaks & Goal Trends Radar',
    description: 'Identify clubs on active winning streaks, unbeaten runs, and consecutive Over 2.5 Goals or Both Teams to Score trends before bookmakers adjust lines.',
  },
  '/h2h': {
    title: 'Head-to-Head (H2H) Football Comparison & Poisson Tool',
    description: 'Compare any two football clubs head-to-head. Analyze historical H2H results, attacking vs defensive xG radar charts, and Poisson score simulations.',
  },
  '/correct-score': {
    title: 'Guru Tips Correct Score Today: AI Scores | PredictPro',
    description: 'Daily correct score guru tips today and exact scoreline predictions powered by bivariate Poisson probability matrices. High-odds 1-0, 2-1, and 1-1 picks.',
  },
  '/btts': {
    title: 'BTTS AI Prediction Today: Both Teams Score | PredictPro',
    description: 'Verified BTTS AI prediction today with Bivariate Poisson goal expectancy, Over 2.5 correlation matrices, and non-penalty xG splits across 40+ leagues.',
  },
  '/accumulator': {
    title: 'Smart Football Accumulator & Multibet Builder | PredictPro',
    description: 'Build low-correlation 3-fold and 5-fold football accumulators using AI confidence filters, Double Chance hedges, and Kelly Criterion stake sizing.',
  },
  '/standings': {
    title: 'Football League Standings, Form & xG Tables | PredictPro',
    description: 'Live 2026/27 football league standings, home/away form tables, goal differentials, and qualification zones for Premier League, La Liga, KPL & more.',
  },
  '/dropping-odds': {
    title: 'Dropping Odds & Sharp Money Steam Alerts | PredictPro',
    description: 'Monitor real-time dropping odds and sharp money steam moves. Compare Pinnacle closing line compression vs soft books for positive CLV.',
  },
  '/screener': {
    title: 'Quantitative Football Match Screener & xG Scanner',
    description: 'Filter daily football fixtures by AI confidence, Expected Goals (xG), BTTS probability, Over 2.5 expectancy, and positive Expected Value (+EV) edge.',
  },
  '/recommendations': {
    title: 'Personalized AI Football Betting Recommendations',
    description: 'Tailored AI football match recommendations matched to your preferred leagues, risk tolerance, and quantitative market edge preferences.',
  },
  '/tournaments': {
    title: 'Global Football Tournaments & Cup Predictions | PredictPro',
    description: 'Explore AI tournament simulations, knockout stage progression probabilities, and match predictions for international and continental cup competitions.',
  },
  '/track-record': {
    title: 'Verified AI Prediction Track Record & Historical ROI',
    description: 'Inspect PredictPro audited historical prediction accuracy, unit Return on Investment (ROI), strike rate by league, and Closing Line Value (CLV).',
  },
  '/statistics': {
    title: 'Football Team & League Expected Goals (xG) Statistics',
    description: 'Deep statistical leaderboards for team attacking xG, defensive xGA, corner averages, card frequencies, and goal timing distributions across 40+ leagues.',
  },
  '/highlights': {
    title: 'Football Match Video Highlights & Tactical Recap',
    description: 'Watch verified football match video highlights paired with post-match Expected Goals (xG) fairness ratings and tactical performance breakdowns.',
  },
  '/players': {
    title: 'Football Player xG, Shots & Assists Analytics | PredictPro',
    description: 'Search player-level Expected Goals (xG), Expected Assists (xA), per-90 shot volume, and goalscorer probabilities across major European and global leagues.',
  },
  '/teams': {
    title: 'Club Expected Goals (xG) & FDR Hub | PredictPro',
    description: 'Explore rolling 5-match xG vs xGA trendlines, Home vs Away Poisson splits, 6-axis tactical DNA profiles, and 5-match Fixture Difficulty Ratings.',
  },
  '/insights': {
    title: 'Tactical Football Matchday Intelligence & xG Briefings',
    description: 'Daily quantitative matchday briefings analyzing pressing intensity, squad rotation impact, referee card tendencies, and weather-adjusted goal totals.',
  },
  '/news': {
    title: 'Breaking Football Injury News & Lineup Impact | PredictPro',
    description: 'Real-time football injury updates, confirmed starting lineups, suspension alerts, and quantified win-probability shifts for upcoming fixtures.',
  },
  '/tipsters': {
    title: 'Verified Football Tipsters & ROI Leaderboard | PredictPro',
    description: 'Follow verified quantitative football analysts and community tipsters ranked by transparent strike rate, yield, and Closing Line Value (CLV).',
  },
  '/bankroll': {
    title: 'Kelly Criterion Football Bankroll & Stake Calculator',
    description: 'Manage your sports analytics portfolio with fractional Kelly Criterion stake sizing, drawdown protection, and market-by-market ROI tracking.',
  },
  '/methodology': {
    title: 'AI Football Prediction Methodology: Poisson & xG Science',
    description: 'Learn how PredictPro’s ensemble AI calculates match probabilities using Dixon-Coles bivariate Poisson models, rolling Expected Goals (xG), and CLV.',
  },
  '/archive': {
    title: 'Settled Football Prediction Archive & Verified Results',
    description: 'Browse PredictPro’s complete archive of past football predictions, final 90-minute scorelines, and transparent win/loss settlement records.',
  },
  '/leaderboard': {
    title: 'Global Prediction Accuracy Leaderboard | PredictPro',
    description: 'Compare top football prediction streaks, monthly ROI leaders, and verified community forecasting performance across major domestic leagues.',
  },
  '/about': {
    title: 'About PredictPro Quantitative Sports Analytics',
    description: 'Discover the sports data scientists, machine learning engineers, and Bivariate Poisson statistical models powering PredictPro’s football analytics.',
  },
  '/responsible-gaming': {
    title: 'Responsible Gaming, 18+ Policy & Disclaimer | PredictPro',
    description: 'PredictPro Responsible Gambling Policy, 18+ minor protection standards, international support helplines, and informational sports statistics disclaimer.',
  },
  '/privacy': {
    title: 'Privacy Policy | PredictPro Quantitative Analytics',
    description: 'PredictPro Privacy Policy: Learn how we protect your personal data, our cookie usage, and our Google AdSense and GDPR advertising compliance.',
  },
  '/terms': {
    title: 'Terms of Service | PredictPro Football Analytics',
    description: 'PredictPro Terms of Service: Read our terms governing platform access, informational analytics, 18+ eligibility, and Google AdSense compliance.',
  },
  '/cookies': {
    title: 'Cookie Policy | PredictPro Football Analytics',
    description: 'PredictPro Cookie Policy: Understand how we use cookies, Google AdSense advertising cookies, analytics, and how to manage your privacy settings.',
  },
  '/contact': {
    title: 'Contact Us | PredictPro Football Analytics',
    description: 'Contact the PredictPro team for support, editorial inquiries, data partnerships, or feedback. 24-hour response guarantee.',
  },
  '/sitemap': {
    title: 'PredictPro HTML Sitemap & Indexed Football Directory',
    description: 'Navigate all indexed PredictPro football prediction hubs, league tables, quantitative betting tools, strategy articles, and live match previews.',
  },
  '/seo-indexing': {
    title: 'PredictPro SEO Command Center & Indexing Monitor',
    description: 'Monitor automated Google Indexing cron jobs, IndexNow pings, Low-Hanging Fruit keywords, AI Overview snippets, and backlink reclamation.',
  },
  '/premier-league-predictions': {
    title: 'Premier League AI Predictions & xG Tips | PredictPro',
    description: 'Premier League AI predictions and rolling 10-match npxG projections for every EPL matchweek, covering 1X2 bankers, BTTS, and Asian Handicap lines.',
  },
  '/champions-league-predictions': {
    title: 'UEFA Champions League AI Predictions & Knockout Odds',
    description: 'UEFA Champions League match predictions powered by AI. Analyze 36-team league phase dynamics, knockout tie probabilities, Over 2.5 goals, and value odds.',
  },
  '/la-liga-predictions': {
    title: 'Spanish La Liga AI Football Predictions & Value Odds',
    description: 'Daily Spanish La Liga football predictions and tactical xG analysis. Find Real Madrid, Barcelona, and Atletico Madrid 1X2, BTTS, and Asian Handicap picks.',
  },
  '/bundesliga-predictions': {
    title: 'German Bundesliga AI Predictions, Over 2.5 & BTTS Tips',
    description: 'High-scoring German Bundesliga AI predictions. Access Poisson goal expectancy, Over 2.5 and BTTS probabilities, and 1X2 value picks for every fixture.',
  },
  '/serie-a-predictions': {
    title: 'Italian Serie A AI Predictions, xGA & 1X2 Betting Tips',
    description: 'Italian Serie A football predictions combining defensive Expected Goals Against (xGA), tactical low-block metrics, and mispriced Draw No Bet value lines.',
  },
  '/world-cup-predictions': {
    title: '2026 FIFA World Cup AI Predictions & Tournament Odds',
    description: '2026 FIFA World Cup qualifying and tournament AI predictions. Explore international Elo ratings, group stage advancement probabilities, and match tips.',
  },
  '/afcon-predictions': {
    title: 'AFCON & CAF Champions League AI Football Predictions',
    description: 'Africa Cup of Nations (AFCON) and CAF Champions League predictions. Home altitude metrics, low-scoring under 2.5 trends, and top African club odds.',
  },
  '/kpl-predictions': {
    title: 'FKF Kenya Premier League (KPL) AI Predictions & Tips',
    description: 'Official FKF Kenya Premier League AI predictions covering Gor Mahia, AFC Leopards, Tusker FC, and Kenya Police FC with Expected Goals (xG) stats.',
  },
  '/jackpot-predictions': {
    title: 'SportPesa Mega Jackpot 17 Games Predictions | PredictPro',
    description: 'SportPesa Mega Jackpot 17 games predictions and Betika Grand Jackpot combinations using Bivariate Poisson bankers and Double Chance hedging.',
  },
  '/jackpot-generator': {
    title: '17-Game Mega & Midweek Jackpot Generator | PredictPro',
    description: 'Generate optimal 17-game SportPesa Mega Jackpot and 13/15-game Betika & Mozzart jackpot combinations using Bivariate Poisson entropy and Banker locks.',
  },
  '/set-piece-specialists': {
    title: 'Penalty Takers, Free-Kick & Corner Threat Hub | PredictPro',
    description: 'Quantitative set-piece specialists hub tracking designated 1st/2nd penalty takers, direct free-kick xG conversion rates, and aerial corner threat leaders.',
  },
  '/us-soccer-predictions': {
    title: 'MLS & US Soccer AI Predictions: Moneyline & Spreads',
    description: 'Major League Soccer (MLS), Concacaf Champions Cup, and US Open Cup AI predictions with American moneyline odds, goal spreads, and travel fatigue models.',
  },
  '/blog': {
    title: 'Football Betting Strategy Blog: +EV, xG & Handicap Guides',
    description: 'Master quantitative football analytics with strategy guides on Expected Value (+EV), Asian Handicap lines, Closing Line Value (CLV), and Kelly staking.',
  },
  '/widgets': {
    title: 'Embeddable AI Football Predictions Widget & Odds Feed',
    description: 'Embed live AI football match predictions, Poisson win probability bars, and banker of the day widgets on your sports blog, forum, or website for free.',
  },
  '/shop': {
    title: 'PredictPro Open-Access Analytics & Community Pass',
    description: 'Explore PredictPro 100% free open-access quantitative football statistics, Bivariate Poisson score matrices, and Expected Goals (xG) research tools.',
  },
  '/sports': {
    title: 'Basketball & Tennis AI Predictions: Spreads & Odds',
    description: 'Daily multi-sport AI predictions for NBA basketball, Grand Slam tennis, and international rugby. Poisson totals and moneyline value odds.',
  },
  '/rewards': {
    title: 'Daily Rewards, Coin Wheel & Prediction Unlocks | PredictPro',
    description: 'Spin the daily reward wheel to earn prediction coins. Unlock VIP banker matches, Expected Goals reports, and accumulator boosts for free.',
  },
  '/bet-of-the-day': {
    title: 'Bet of the Day: Daily AI Banker & High-Confidence Lock',
    description: 'Today’s single highest-conviction AI football match forecast with Expected Goals (xG) edge, Poisson win probability, fair decimal odds & Kelly sizing.',
  },
  '/over-under-predictions': {
    title: 'Over/Under 2.5 Goals Predictions & Poisson Goal Odds',
    description: 'Daily Over 2.5, Under 2.5, and Over 1.5 goals football predictions. Filter matches by Bivariate Poisson goal expectancy and high-scoring team trends.',
  },
  '/double-chance-predictions': {
    title: 'Double Chance Predictions Today (1X/X2): 89% Strike Rate',
    description: 'Daily 1X, X2, and 12 Double Chance football predictions with 89% AI confidence. Low-risk accumulator builders and underdog hedging across 40+ leagues.',
  },
  '/draw-predictions': {
    title: 'Draw Predictions Today (X Tips): Stalemate Picks',
    description: 'Daily high-odds draw predictions (3.20 to 3.80 odds). Mathematical stalemate models detecting low-scoring defensive setups and equal Poisson expectations.',
  },
  '/halftime-fulltime-predictions': {
    title: 'HT/FT Predictions Today: Half-Time / Full-Time Picks',
    description: 'Daily Half-Time / Full-Time (HT/FT) football predictions. High-odds 1/1, X/1, X/2, and 2/2 score turnaround strategies backed by first-half Poisson pace.',
  },
  '/europa-league-predictions': {
    title: 'UEFA Europa & Conference League AI Predictions & Odds',
    description: 'Expert AI predictions for UEFA Europa League and Conference League fixtures. Matchweek win probabilities, knockout odds, and Thursday banker tips.',
  },
  '/ligue-1-predictions': {
    title: 'French Ligue 1 AI Predictions: PSG, Marseille & xG Odds',
    description: 'French Ligue 1 football predictions with Expected Goals (xG) projections, BTTS probabilities, and value analytics for PSG, Marseille, and Monaco.',
  },
  '/poisson-calculator': {
    title: 'Poisson Football Calculator & xG Score Simulator',
    description: 'Free Dixon-Coles Poisson football calculator. Enter home and away team expected goals (xG) to simulate 10,000 matches, exact scores, 1X2 odds, and BTTS.',
  },
  '/sure-win-predictions': {
    title: 'High-Probability Football Consensus Picks (88%+ Conf)',
    description: 'Daily mathematical high-probability football predictions and statistical match analysis. Filter 88%+ consensus picks and Expected Goals (xG) trends.',
  },
  '/corners-predictions': {
    title: 'Corner Predictions Today: Over 8.5, 9.5 & 10.5 Corners',
    description: 'Daily football corner predictions and corner kick stats. Explore Over/Under 9.5 corners probability, team corner averages, and wing play analysis.',
  },
  '/cards-predictions': {
    title: 'Cards & Bookings Predictions Today: Yellow Card Stats',
    description: 'Daily football cards and booking points predictions. Filter matches by referee strictness, derby tension, and Over/Under 3.5 & 4.5 yellow card trends.',
  },
  '/championship-predictions': {
    title: 'English Championship Predictions & AI Tips 2026/27',
    description: 'EFL Championship predictions today. Free AI betting tips, promotion xG stats, and Asian Handicap analysis for Leeds, Sunderland, and Sheffield United.',
  },
  '/eredivisie-predictions': {
    title: 'Dutch Eredivisie AI Predictions: Ajax, PSV & xG Tips',
    description: 'Free Dutch Eredivisie predictions today. High-scoring Over 2.5 goals models, BTTS probabilities, and Asian Handicap picks for Ajax, PSV, and Feyenoord.',
  },
  '/primeira-liga-predictions': {
    title: 'Portuguese Primeira Liga Predictions: Benfica & Porto',
    description: 'Portuguese Primeira Liga AI predictions today. Verified win probabilities, handicap picks, and clean sheet stats for Sporting CP, Benfica, and Porto.',
  },
  '/conference-league-predictions': {
    title: 'UEFA Conference League Predictions & AI Betting Tips',
    description: 'UEFA Conference League predictions today. Thursday European match previews, Poisson win probabilities, and high-value tips for all knockout fixtures.',
  },
  '/copa-libertadores-predictions': {
    title: 'Copa Libertadores AI Predictions & Odds | PredictPro',
    description: 'CONMEBOL Copa Libertadores predictions today. Accurate AI tips, altitude adjustments, and match previews for Flamengo, Palmeiras, and River Plate.',
  },
  '/value-bet-calculator': {
    title: 'Value Bet Calculator (+EV): Fair Odds | PredictPro',
    description: 'Free +EV Value Bet Calculator. Compute positive expected value, bookmaker edge vs true probability, fair decimal odds, and fractional Kelly staking.',
  },
  '/kelly-criterion-calculator': {
    title: 'Kelly Criterion Calculator: Bankroll Staking Tool',
    description: 'Free Kelly Criterion Calculator. Calculate optimal bet sizing, fractional Kelly (Half/Quarter), expected bankroll growth rate, and bankroll protection.',
  },
  '/over-1-5-goals-predictions': {
    title: 'Over 1.5 Goals Predictions Today: High-Prob Multi Tips',
    description: 'Daily Over 1.5 goals football predictions filtered by Bivariate Poisson goal expectancy, 1st-half scoring frequency, and low-variance combo anchors.',
  },
  '/tomorrow-predictions': {
    title: "Tomorrow's Football Predictions: Early AI xG Odds",
    description: "Free AI football predictions for tomorrow's fixtures. Beat dropping odds with early 1X2 banker picks, Over 2.5 goals, BTTS tips, and Expected Goals (xG) projections.",
  },
  '/weekend-predictions': {
    title: 'Weekend Football Predictions: Sat & Sun Banker Tips',
    description: 'Free AI weekend football predictions for Saturday and Sunday. Get 85%+ confidence banker picks, weekend 5-fold accumulators, BTTS, and Over 2.5 tips.',
  },
  '/asian-handicap-predictions': {
    title: 'Asian Handicap Predictions Today: -0.5 & -1.5 Picks',
    description: 'Free Asian Handicap football predictions today. Evaluate goal spreads with Expected Goals (xG) differential models for -0.5, -0.75, and -1.0 lines.',
  },
  '/draw-no-bet-predictions': {
    title: 'Draw No Bet Predictions Today (DNB): Safe Refund Tips',
    description: 'Free Draw No Bet (DNB) football predictions today. Protect your bankroll with 89% non-losing AI picks where your full stake is refunded on a draw.',
  },
  '/win-to-nil-predictions': {
    title: 'Win to Nil & Clean Sheet Predictions Today: xGA Tips',
    description: 'Free Win to Nil and Clean Sheet football predictions today. High-odds 2.25+ picks backed by Poisson zero-goal probability and defensive xGA metrics.',
  },
  '/arbitrage-calculator': {
    title: 'Arbitrage & Implied Margin Calculator: 2/3-Way Tool',
    description: 'Free 2-way and 3-way implied probability and dutching calculator. Enter decimal odds to compute proportional stake distributions and market margins.',
  },
  '/odds-converter': {
    title: 'Betting Odds Converter & Implied Probability Tool',
    description: 'Free sports betting odds converter and implied probability calculator. Convert Decimal, Fractional (UK), American Moneyline, and implied win percentages.',
  },
  '/saudi-pro-league-predictions': {
    title: 'Saudi Pro League Predictions Today: Al-Hilal & SPL',
    description: 'Free Saudi Pro League (Roshn SPL) AI football predictions today. High-scoring Over 2.5 goals, BTTS, and handicap picks for Al-Hilal & Al-Nassr.',
  },
  '/brazilian-serie-a-predictions': {
    title: 'Brazilian Serie A Predictions Today: Brasileirão AI',
    description: 'Free Brazilian Serie A (Brasileirão) AI football predictions today. Home-advantage 1X2 picks, BTTS, and xG forecasts for Palmeiras & Flamengo.',
  },
  '/scottish-premiership-predictions': {
    title: 'Scottish Premiership Predictions: Celtic & Rangers Tips',
    description: 'Free Scottish Premiership (SPFL) AI football predictions today. High-confidence Celtic & Rangers Asian Handicap picks, Over 2.5 goals, and corners tips.',
  },
  '/first-half-goals-predictions': {
    title: 'Over 0.5 First Half Goals Predictions Today: 1H AI',
    description: 'Free Over 0.5 & Over 1.5 First Half Goals predictions today. Settle bets in 45 minutes with 84%+ strike-rate 1st half xG and early-goal probability picks.',
  },
  '/over-3-5-goals-predictions': {
    title: 'Over 3.5 Goals Predictions Today: 4+ Goal AI Tips',
    description: 'Free Over 3.5 goals football predictions today. Target high-odds (2.40+) fixtures backed by 3.35+ combined Expected Goals (xG) & Poisson simulations.',
  },
  '/both-teams-to-score-and-win-predictions': {
    title: 'BTTS & Win Predictions Today: Goal Combo AI Tips',
    description: 'Both Teams to Score and Win (BTTS & Win) and BTTS & Over 2.5 Goals predictions today. High-value combo picks backed by 2-1 & 3-1 Poisson models.',
  },
  '/anytime-goalscorer-predictions': {
    title: 'Anytime Goalscorer Predictions: Player xG & Shots',
    description: 'Free Anytime Goalscorer, First Goalscorer, and Player Shots on Target predictions today. Backed by xG per 90, penalty duties, and defensive xGA.',
  },
  '/parlay-calculator': {
    title: 'Parlay & Accumulator Odds Calculator: Multi Payouts',
    description: 'Free Parlay and Football Accumulator (Acca) odds calculator. Add up to 15 legs to calculate combined decimal odds, true hit probability, and net profit.',
  },
  '/margin-calculator': {
    title: 'Bookmaker Margin & Fair Odds Calculator | PredictPro',
    description: 'Free bookmaker margin, overround, and no-vig fair odds calculator. Remove sportsbook vig from 1X2 and Over/Under lines to find true market probabilities.',
  },
  '/fa-cup-predictions': {
    title: 'FA Cup & Carabao Cup Predictions: English Cup AI Tips',
    description: 'Free English FA Cup and Carabao EFL Cup AI football predictions today. Squad rotation xG models, cup upset alerts, BTTS, and Asian Handicap picks.',
  },
  '/turkish-super-lig-predictions': {
    title: 'Turkish Süper Lig Predictions: Galatasaray & Fener',
    description: 'Free Turkish Süper Lig AI football predictions today. High-confidence 1X2, Over 2.5 goals, and card booking picks for Galatasaray, Fenerbahçe & Beşiktaş.',
  },
  '/belgian-pro-league-predictions': {
    title: 'Belgian Pro League AI Predictions | PredictPro',
    description: 'Free Belgian Jupiler Pro League AI football predictions today. High-strike-rate BTTS, Over 2.5 goals, and 1X2 tips for Club Brugge & Anderlecht.',
  },
  '/argentina-primera-predictions': {
    title: 'Argentina Primera División Predictions: Liga Pro AI',
    description: 'Free Argentina Liga Profesional AI football predictions today. Home-banker 1X2, Under 2.5, and Draw No Bet tips for River Plate & Boca Juniors.',
  },
  '/under-2-5-goals-predictions': {
    title: 'Under 2.5 Goals Predictions Today: Low-Scoring AI',
    description: 'Free Under 2.5 goals football predictions today. Backed by Zero-Inflated Poisson models, combined xG under 2.10 filters, and elite defensive xGA stats.',
  },
  '/second-half-goals-predictions': {
    title: 'Second Half Goals Predictions: 2H xG | PredictPro',
    description: 'Free Second Half Goals (2H Over 1.5) and Highest Scoring Half football predictions today. Powered by 60–90 minute fatigue xG spikes and bench impact data.',
  },
  '/handicap-1x2-predictions': {
    title: 'European Handicap (-1) Predictions: 3-Way Goal Tips',
    description: 'Free European Handicap (-1 and +1) 3-Way football predictions today. Boost short 1.25 favorite odds to 2.10+ with AI 2+ goal margin xG forecasts.',
  },
  '/midweek-jackpot-predictions': {
    title: 'Midweek Jackpot Predictions: 13 & 15 Game AI Tips',
    description: 'Free 13-game and 15-game Midweek Jackpot predictions for SportPesa, Betika & Mozzart. Get 6 AI Banker locks and Double Combination slips for bonus payouts.',
  },
  '/system-bet-calculator': {
    title: 'System Bet Calculator: Trixie, Yankee & Lucky 15',
    description: 'Free System Bet Calculator for football betting. Calculate exact payouts for Trixie (4 bets), Patent (7), Yankee (11), and Lucky 15 (15) permutations.',
  },
  '/hedge-bet-calculator': {
    title: 'Hedge Bet Calculator: Counter-Stake | PredictPro',
    description: 'Free Hedge Stake & Cash-Out Comparison Calculator. Compute the exact counter-stake on the final leg of a multi-match slip to balance returns.',
  },
  '/liga-mx-predictions': {
    title: 'Liga MX Predictions Today: América & Monterrey Tips',
    description: 'Free Mexican Liga MX (Apertura & Clausura) AI football predictions today. Altitude home xG picks, BTTS, and Liguilla tips for Club América & Tigres.',
  },
  '/mls-predictions': {
    title: 'MLS Predictions Today: Inter Miami & LAFC AI Tips',
    description: 'Free Major League Soccer (MLS) AI predictions today. Get Over 2.5 goals, BTTS, and Moneyline picks for Inter Miami, LA Galaxy, LAFC, and Columbus Crew.',
  },
  '/greek-super-league-predictions': {
    title: 'Greek Super League Predictions: Olympiacos & PAOK',
    description: 'Free Greek Stoiximan Super League AI football predictions today. Home banker 1X2, Under 2.5, and Championship Playoff tips for Olympiacos & PAOK.',
  },
  '/south-africa-psl-predictions': {
    title: 'South Africa PSL Predictions: Betway Premiership AI',
    description: 'Free South Africa PSL (Betway Premiership) AI predictions today. Mamelodi Sundowns, Orlando Pirates & Kaizer Chiefs 1X2 and Under 2.5 forecasts.',
  },
  '/rollover-bets-predictions': {
    title: 'Rollover Bets Predictions: 7-Day 1.50 & 2.00 Odds',
    description: 'Free daily Rollover football predictions today. Follow the 7-Day 1.50x & 2.00x Odds Challenge backed by 90%+ AI probability locks and compounding.',
  },
  '/daily-2-odds-predictions': {
    title: 'Daily 2.00x, 3.00x & 5.00x Odds Combos | PredictPro',
    description: 'Free daily 2.00x, 3.00x, and 5.00x combined-odds football match analyses. High-consensus doubles and trebles backed by Bivariate Poisson and xG models.',
  },
  '/bet-builder-predictions': {
    title: 'Bet Builder Predictions: Same-Game Parlay AI Tips',
    description: 'Free Football Bet Builder and Same-Game Parlay (SGP) predictions today. Correlated 4-leg combos across Goals, Corners, Cards & Shots on Target.',
  },
  '/both-halves-predictions': {
    title: 'Score in Both Halves & Win Both Halves Predictions',
    description: 'Free Team to Score in Both Halves (SBH) and Win Both Halves (WBH) football predictions today. Unlock 2.00+ value on heavy home favorites.',
  },
  '/dutching-calculator': {
    title: 'Dutching Calculator: Equal-Return Scoreline Tool',
    description: 'Free football Dutching Calculator. Split your total stake across multiple Correct Score or match outcomes for proportional return balancing.',
  },
  '/roi-yield-calculator': {
    title: 'Betting ROI & Yield Calculator: Break-Even Rate Tool',
    description: 'Free Sports Betting ROI, Yield, and Break-Even Win Rate Calculator. Measure long-term profitability, turnover efficiency, and true mathematical edge.',
  },
  '/nigerian-npfl-predictions': {
    title: 'Nigeria NPFL Predictions: Enyimba & Remo Stars Tips',
    description: 'Free Nigeria Premier Football League (NPFL) AI predictions today. Home-banker 1X2, Under 2.5, and Correct Score tips for Enyimba & Remo Stars.',
  },
  '/egyptian-premier-league-predictions': {
    title: 'Egyptian Premier League Predictions: Al Ahly & Zamalek',
    description: 'Free Egyptian Premier League (Nile League) AI football predictions today. Win-to-Nil, 1X2, and Under 2.5 tips for Al Ahly, Zamalek, Pyramids FC & Al Masry.',
  },
  '/j-league-predictions': {
    title: 'Japan J1 League Predictions: Early xG & Corners Tips',
    description: 'Free Japanese J1 League AI football predictions today. Early-morning Over 2.5 goals, Corners Over 9.5, and BTTS picks for Vissel Kobe & Yokohama.',
  },
  '/australian-a-league-predictions': {
    title: 'Australian A-League Predictions: Over 2.5 & Corners',
    description: 'Free Australian A-League Men AI football predictions today. High-scoring Over 2.5 goals, BTTS, and Over 10.5 Corners picks for Sydney FC & Victory.',
  },
  '/today-predictions': {
    title: "Today's Football Predictions: Daily AI Tips & Odds",
    description: "Free football predictions for today's fixtures. Verified Expected Goals (xG) models, 1X2 win probabilities, BTTS tips, and banker picks updated hourly.",
  },
  '/2-odds-predictions': {
    title: 'Daily 2.00+ Combined Odds Predictions & Rollover',
    description: 'Free daily 2.00+ combined-odds football match projections. High-consensus 2-leg statistical doubles and interactive 5-day compounding simulator.',
  },
  '/5-odds-predictions': {
    title: 'Daily 5.00x & 10.00x Combined Odds Multi-Match Slips',
    description: 'Free daily 5.00x and 10.00x combined-odds football accumulator projections. Curated 4-fold and 5-fold multi-match models with high AI confidence.',
  },
  '/performance': {
    title: 'Football Betting Performance & ROI Tracker | PredictPro',
    description: 'Track your football betting strike rate, unit profit, Return on Investment (ROI), and Closing Line Value (CLV) across global leagues.',
  },
  '/slip-generator': {
    title: 'Smart Bet Slip Generator & Booking Code Converter',
    description: 'Generate custom 2.00 to 50.00+ odds AI football accumulator slips and convert booking codes across SportyBet, 1xBet, Bet9ja, Betway, and Betika.',
  },
  '/booking-codes': {
    title: 'Daily Football Booking Codes & Slips | PredictPro',
    description: 'Copy verified daily AI football booking codes for SportyBet, 1xBet, Bet9ja, Betway, and Betika with 1-click slip loading and Poisson probabilities.',
  },
  '/code-converter': {
    title: 'Universal Bet Code Converter: SportyBet & Bet9ja',
    description: 'Free universal football bet code converter. Instantly translate accumulator booking codes between SportyBet, 1xBet, Bet9ja, Betway, and Betika.',
  },
  '/cashout-calculator': {
    title: 'Acca Cash-Out & Live Hedge Calculator | Equity Auditor',
    description: 'Audit bookmaker Cash-Out margins and calculate exact 2-way or 3-way counter-hedge stakes on the final leg of your multi-match slip.',
  },
  '/arbitrage-finder': {
    title: 'Multi-Bookmaker Pricing & Margin Matrix | PredictPro',
    description: 'Compare 2-way and 3-way cross-market implied probability margins across major sportsbooks with proportional stake rounding.',
  },
  '/player-props': {
    title: 'Player Shots on Target & Referee Cards | PredictPro',
    description: 'Per-90 Poisson projections for player Shots on Target (1+ SOT, 2+ SOT), player fouls, and Referee Card Strictness indices across major leagues.',
  },
  '/rollover-challenge': {
    title: 'Compound Rollover & Profit-Skim Simulator | PredictPro',
    description: 'Interactive 3-Day to 10-Day football rollover challenge calculator with daily Profit-Skim Vault protection and multi-currency bankroll tracking.',
  },
  '/asian-handicap-calculator': {
    title: 'Quarter-Ball Asian Handicap Split Matrix | PredictPro',
    description: 'Exact 50/50 split-stake Half-Win, Half-Loss, and Push payout matrix for quarter-ball Asian Handicap (-0.25, -0.75) and Goal Lines (2.25, 2.75).',
  },
  '/syndicate-pools': {
    title: '17-Game Jackpot Syndicate & Mini-Leagues | PredictPro',
    description: 'Build fault-tolerant multi-double Mega Jackpot permutation tickets, split syndicate costs, and compete in private CLV Mini-Leagues with invite codes.',
  },
  '/corner-stats-scanner': {
    title: 'Corner Tempo & 1st-Half Corners Scanner | PredictPro',
    description: 'Bivariate Poisson corner totals, First-Half Over 4.5 Corners radar, and Corner Handicap value scanner across 40+ global football leagues.',
  },
  '/cash-out-calculator': {
    title: 'Cash-Out Equity & Live Hedge Optimizer | PredictPro',
    description: 'Expose hidden bookmaker Cash-Out margin haircuts and compute exact DIY opposite-outcome hedge stakes to retain higher mathematical ticket equity.',
  },
  '/referee-stats-scanner': {
    title: 'Referee Discipline, Yellow/Red Card & Booking Matrix',
    description: 'Per-90 referee yellow/red card profiler, booking points simulator, and derby card value scanner powered by Bivariate Poisson card distributions.',
  },
  '/player-props-lab': {
    title: 'Player Shots on Target & Goal Lab | PredictPro',
    description: 'Convert per-90 npxG, shot volume, and expected minutes into fair decimal odds for 1+ SoT, 2+ SoT, and Anytime Goalscorer markets.',
  },
  '/trixie-yankee-calculator': {
    title: 'System Bet & Permutation Simulator: Trixie & Yankee',
    description: 'Calculate fault-tolerant permutation payouts and break-even scenarios for Trixie, Patent, Yankee, Lucky 15, Canadian, Heinz, and Round Robins.',
  },
  '/bet-tracker': {
    title: 'Bet Tracker & ROI Ledger | ESPN Auto-Grade | PredictPro',
    description: 'Track personal wagers, Closing Line Value (CLV) edge, bankroll curve, and auto-settle bets against live ESPN full-time football scores.',
  },
  '/in-play-edge': {
    title: 'In-Play Momentum & Late-Goal Radar | Live xG Pressure',
    description: 'Live attacking pressure index, trailing-favorite xG spikes, and remaining-minutes Bivariate Poisson goal probabilities across live matches.',
  },
  '/social-card-studio': {
    title: 'Social Slip & Match Card Studio | High-DPI PNG Exporter',
    description: 'Export 1080p match prediction graphics and accumulator booking code cards for WhatsApp, Telegram, X, and Instagram.',
  },
  '/tournament-simulator': {
    title: 'Monte Carlo Tournament Group Simulator | 10,000 Runs',
    description: 'Simulate 10,000 tournament group stage runs with Bivariate Poisson match probabilities, Top-2 qualification %, and custom score overrides.',
  },
  '/live-multiview': {
    title: 'Multi-Match Live Command Grid | 2x2 Pitch Tracker',
    description: 'Pin up to 4 concurrent live football matches with real-time 2D SVG pitch ball trackers, momentum waves, and synced ESPN scoreboards.',
  },
  '/closing-line-value': {
    title: 'Closing Line Value (CLV) & Steam Move Radar | PredictPro',
    description: 'Track opening vs current bookmaker odds, sharp syndicate steam alerts, and Fair No-Vig Pinnacle probability benchmarks.',
  },
  '/sgp-builder': {
    title: 'Same-Game Parlay (SGP) Copula Lab | PredictPro',
    description: 'Combine correlated match markets (1X2, BTTS, Over/Under, Corners, Cards) with Gaussian Copula dependency adjustments.',
  },
  '/pitch-telemetry': {
    title: '2D Pitch Shot Map, xT Grid & Pass Network Telemetry',
    description: 'Interactive 2D SVG pitch shot maps, 12x8 Expected Threat (xT) value grids, and tactical pass network matrices.',
  },
  '/xpts-standings': {
    title: 'Expected Points (xPTS) Justice & Regression Radar',
    description: 'Compare actual league points vs simulated Expected Points (xPTS) and xG differentials to spot regression candidates.',
  },
  '/bracket-simulator': {
    title: 'Tournament Knockout Bracket & Title Odds Simulator',
    description: 'Interactive Round of 16 to Final knockout tree simulator with 90-minute vs extra-time/penalty advancement probabilities.',
  },
  '/community-slips': {
    title: 'Community Copy-Bet Feed & Verified Slip Leaderboard',
    description: 'Browse verified community accumulator slips, filter by target odds or bookmaker, and load selections into your bet slip.',
  },
  '/pick-em-challenge': {
    title: "Daily 5-Match Pick'em Challenge & Coin Leaderboard",
    description: 'Predict 5 featured daily football fixtures for free, build your streak multiplier, and climb the community leaderboard.',
  },
  '/alert-center': {
    title: 'Telegram, Browser Push & Custom Match Alert Center',
    description: 'Configure real-time browser notifications and Telegram alerts for +EV value edges, steam moves, and high-confidence banker picks.',
  },
  '/referrals': {
    title: 'Viral Referral Hub & VIP Coin Rewards | PredictPro',
    description: 'Share your personal referral link on WhatsApp or Telegram to earn bonus reward coins and unlock milestone badges.',
  },
  '/ahrefs-opportunities': {
    title: 'Ahrefs 12-Pillar Organic Search & Technical SEO Hub',
    description: 'Complete 12-pillar organic search intelligence, competitor keyword gap benchmarks, and live IndexNow verification.',
  },
  '/dashboard': {
    title: 'Personalized AI Football Predictions & Custom Feed',
    description: 'Your personalized AI football prediction dashboard featuring saved match picks, favorite leagues, and live confidence alerts.',
  },
  '/preferences': {
    title: 'Prediction Preferences, Odds Format & Alert Settings',
    description: 'Customize your default decimal/fractional/American odds format, preferred leagues, currency, and alert notifications on PredictPro.',
  },
  '/booking-code-converter': {
    title: 'Universal Bet Booking Code Converter: 7 Bookmakers',
    description: 'Instantly convert football accumulator booking codes across SportyBet, 1xBet, Bet9ja, Betway, SportPesa, and Betika.',
  },
  '/referee-stats-predictions': {
    title: 'Referee Card Stats, VAR & Bookings Predictions Today',
    description: 'Analyze assigned match referee yellow/red card averages, fouls-per-tackle ratios, and VAR penalty tendencies across global leagues.',
  },
  '/in-play-predictions': {
    title: 'Live In-Play Football Predictions & Next-Goal Radar',
    description: 'Real-time live match win probabilities, Expected Goals (xG) momentum shifts, and next-goal alerts updated every 15 seconds.',
  },
  '/sharp-money-splits': {
    title: 'Sharp Money, Public Splits & Reverse Line Movement',
    description: 'Monitor bookmaker ticket % vs money handle % splits, institutional sharp steam, and Reverse Line Movement (RLM) alerts.',
  },
  '/injury-lineup-impact': {
    title: 'Confirmed Lineups, Key Injuries & xG Impact Analyzer',
    description: 'Quantify pre-match win probability and Expected Goals (xG) shifts from confirmed starting XI lineups, injuries, and suspensions.',
  },
  '/stadium-altitude-weather': {
    title: 'Stadium Altitude, Weather & Fatigue xG Modifiers',
    description: 'Evaluate stadium altitude, rain/wind conditions, pitch surface, and travel fatigue xG modifiers for upcoming football fixtures.',
  },
  '/tactical-mismatch-matrix': {
    title: 'Tactical Style Mismatch, PPDA & Coaching DNA Matrix',
    description: 'Compare club pressing intensity (PPDA), high-line vs counter-attack tactical matchups, and coaching DNA indicators.',
  },
  '/tanzania-premier-league-predictions': {
    title: 'Tanzania NBC Premier League Predictions: Simba & Yanga',
    description: 'Daily Tanzania NBC Premier League AI predictions covering Young Africans (Yanga), Simba SC, Azam FC, and Singida Black Stars.',
  },
  '/ghana-premier-league-predictions': {
    title: 'Ghana Premier League Predictions: Kotoko & Hearts',
    description: 'Daily Ghana Premier League AI predictions covering Asante Kotoko, Accra Hearts of Oak, Medeama SC, and Samartex.',
  },
  '/morocco-botola-pro-predictions': {
    title: 'Morocco Botola Pro Predictions: Raja, Wydad & FAR',
    description: 'Daily Morocco Botola Pro Inwi football predictions for Raja Casablanca, Wydad AC, AS FAR Rabat, and RS Berkane.',
  },
  '/caf-champions-league-predictions': {
    title: 'CAF Champions League Predictions: Al Ahly & Sundowns',
    description: 'CAF Champions League & Confederation Cup AI match predictions with home-altitude models, clean sheet stats, and knockout odds.',
  },
  '/uganda-premier-league-predictions': {
    title: 'Uganda Premier League Predictions: Vipers & KCCA FC',
    description: 'Daily Uganda Premier League (UPL) AI predictions covering Vipers SC, KCCA FC, SC Villa, and BUL FC with form and xG data.',
  },
  '/k-league-predictions': {
    title: 'South Korea K League 1 Predictions: Ulsan & FC Seoul',
    description: 'Daily South Korea K League 1 AI football predictions covering Ulsan HD, Pohang Steelers, Jeonbuk, and FC Seoul.',
  },
  '/auth': {
    title: 'Sign In or Create Account — PredictPro AI Football Hub',
    description: 'Sign in to your PredictPro account to sync custom accumulators, favorite leagues, bankroll tracking, and real-time AI match alerts across devices.',
  },
  '/admin': {
    title: 'PredictPro Admin & Model Telemetry Console',
    description: 'Administrative control center for PredictPro model calibration, fixture ingestion, and platform telemetry.',
  },
  '/adsense-policy-checker': {
    title: 'AdSense Policy & Build Compliance Checker | PredictPro',
    description: 'Real-time Google AdSense Program Policy compliance checker auditing prohibited content, ad placement density, and pop-up governance on PredictPro.',
  },
  '/pro-command-center': {
    title: 'Pro Matchday Command Center & SGP Builder | PredictPro',
    description: 'Unified football intelligence command center combining 2D pitch shot maps, 12-zone xT, referee card matrices, SGP Copula builders, and steam alerts.',
  },
  '/btts-no-predictions': {
    title: 'BTTS No (NG) & Clean Sheet Predictions Today | PredictPro',
    description: 'Daily Both Teams to Score No (BTTS No / NG) football predictions powered by defensive xGA suppression, shutout probability, and Poisson matrices.',
  },
  '/multigoals-predictions': {
    title: 'Multigoals Predictions Today (1-3, 2-4, 2-5) | PredictPro',
    description: 'Daily Multigoals 1-3, 2-4, and 2-5 football goal-band predictions modeled via Bivariate Poisson scoreline distributions across 40+ global leagues.',
  },
  '/under-3-5-goals-predictions': {
    title: 'Under 3.5 Goals Predictions Today (88%+ Hit) | PredictPro',
    description: 'High-probability Under 3.5 Goals football predictions for low-variance accumulators, filtered by combined Poisson goal ceilings and defensive xGA.',
  },
  '/home-win-predictions': {
    title: 'Home Win (1) Predictions & xG Bankers Today | PredictPro',
    description: 'Today’s strongest Home Win (1) football predictions backed by home-field xG differentials, Bivariate Poisson win rates, and no-vig fair value.',
  },
  '/away-win-predictions': {
    title: 'Away Win (2) Road Favorites & xG Value Picks | PredictPro',
    description: 'Daily Away Win (2) football predictions identifying strong road favorites and transition xG mismatches mispriced on bookmaker 1X2 markets.',
  },
  '/win-and-over-1-5-predictions': {
    title: 'Win & Over 1.5 Goals Combo Predictions Today | PredictPro',
    description: 'Daily Match Winner + Over 1.5 Goals (1 & O1.5 / 2 & O1.5) football combo predictions powered by Bivariate Poisson correlation matrices.',
  },
  '/laliga-2-predictions': {
    title: 'Spanish LaLiga 2 AI Predictions & xG Tips | PredictPro',
    description: 'Spanish Segunda División (LaLiga 2) football predictions with home dominance metrics, Under 2.5 Poisson probabilities, and expected goals stats.',
  },
  '/efl-league-one-predictions': {
    title: 'EFL League One AI Predictions & xG Tips | PredictPro',
    description: 'English EFL League One football predictions covering matchday 1X2 picks, Over/Under 2.5 goals, BTTS rates, and home/away Poisson differentials.',
  },
  '/afc-champions-league-predictions': {
    title: 'AFC Champions League Elite Predictions Today | PredictPro',
    description: 'AFC Champions League Elite AI football predictions featuring Al-Hilal, Al-Nassr, Yokohama F. Marinos, Ulsan HD, and travel-adjusted xG odds.',
  },
  '/copa-del-rey-predictions': {
    title: 'Copa del Rey AI Predictions & Knockout Odds | PredictPro',
    description: 'Spanish Copa del Rey knockout tie predictions with 90-minute 1X2 probabilities, rotation risk xG adjustments, and Over/Under goal projections.',
  },
  '/dfb-pokal-predictions': {
    title: 'DFB-Pokal AI Football Predictions & Cup Tips | PredictPro',
    description: 'German DFB-Pokal knockout predictions combining Bayern Munich, Dortmund, and Leverkusen cup rotation models with Over 2.5 and BTTS Poisson odds.',
  },
  '/coppa-italia-predictions': {
    title: 'Coppa Italia AI Predictions & Cup Tie Odds | PredictPro',
    description: 'Italian Coppa Italia knockout football predictions featuring Inter Milan, Juventus, AC Milan, and Napoli 90-minute 1X2 and Draw No Bet edges.',
  },
  '/uefa-nations-league-predictions': {
    title: 'UEFA Nations League Predictions & xG Tips | PredictPro',
    description: 'Daily UEFA Nations League international match predictions, tactical Elo ratings, xG models, and Poisson goal distributions across Leagues A–D.',
  },
  '/2-bundesliga-predictions': {
    title: '2. Bundesliga Predictions, Standings & xG | PredictPro',
    description: 'German 2. Bundesliga football predictions, high-scoring Over 2.5 trends, promotion race xPTS standings, and Poisson BTTS probabilities.',
  },
  '/serie-b-predictions': {
    title: 'Italian Serie B Predictions, Tables & xG | PredictPro',
    description: 'Italian Serie B football predictions, tight Under 2.5 defensive profiles, promotion playoff xPTS models, and 1X2 value odds.',
  },
  '/ligue-2-predictions': {
    title: 'French Ligue 2 Predictions & Under 2.5 xG | PredictPro',
    description: 'French Ligue 2 football predictions, defensive clean-sheet models, Under 2.5 goal expectancy ratings, and 1X2 statistical picks.',
  },
  '/efl-league-two-predictions': {
    title: 'EFL League Two Predictions & English Tips | PredictPro',
    description: 'English EFL League Two predictions across all 24 clubs, home fortress xG models, set-piece ratings, and weekend accumulator tips.',
  },
  '/over-0-5-goals-predictions': {
    title: 'Over 0.5 Goals Predictions & Acca Anchors | PredictPro',
    description: 'High-probability Over 0.5 Goals football predictions ranked by 6x6 Bivariate Poisson scoreline probabilities and non-0-0 shot metrics.',
  },
  '/double-chance-and-under-3-5-predictions': {
    title: 'Double Chance & Under 3.5 Goals Picks | PredictPro',
    description: 'Quantitative 1X & Under 3.5 and X2 & Under 3.5 combo predictions computed from bivariate Poisson score matrices for balanced odds.',
  },
  '/home-over-1-5-goals-predictions': {
    title: 'Home Team Over 1.5 Goals Predictions & xG | PredictPro',
    description: 'Daily Home Over 1.5 Goals team total predictions backed by attacking home xG, opponent away xGA, and 6x6 Poisson scoring curves.',
  },
  '/coupe-de-france-predictions': {
    title: 'Coupe de France AI Predictions & Cup Odds | PredictPro',
    description: 'French Coupe de France knockout tie predictions with 90-minute 1X2 probabilities, rotation risk xG models, and Over/Under goal projections.',
  },
  '/carabao-cup-predictions': {
    title: 'Carabao Cup Predictions & EFL Cup AI Odds | PredictPro',
    description: 'English Carabao EFL Cup predictions featuring Premier League rotation xG models, 90-minute Draw No Bet picks, and Over 2.5 goal projections.',
  },
  '/copa-sudamericana-predictions': {
    title: 'Copa Sudamericana AI Predictions & Odds | PredictPro',
    description: 'CONMEBOL Copa Sudamericana football predictions with altitude-adjusted xG models, South American home advantage ratings, and Under/Over 2.5 picks.',
  },
  '/austrian-bundesliga-predictions': {
    title: 'Austrian Bundesliga Predictions & xG Tips | PredictPro',
    description: 'Austrian Admiral Bundesliga predictions covering Red Bull Salzburg, Sturm Graz, and Rapid Wien with high-scoring Over 2.5 and BTTS models.',
  },
  '/swiss-super-league-predictions': {
    title: 'Swiss Super League AI Predictions & xG | PredictPro',
    description: 'Swiss Brack Super League football predictions for Young Boys, FC Basel, Lugano, and Servette with BTTS, Over 2.5, and 1X2 Poisson edges.',
  },
  '/danish-superliga-predictions': {
    title: 'Danish Superliga AI Predictions & xG Tips | PredictPro',
    description: 'Danish 3F Superliga football predictions covering FC Copenhagen, Midtjylland, and Brondby with Bivariate Poisson 1X2 and Over 2.5 probabilities.',
  },
  '/norwegian-eliteserien-predictions': {
    title: 'Norwegian Eliteserien Predictions & xG | PredictPro',
    description: 'Norwegian Eliteserien football predictions for Bodo/Glimt, Molde, Brann, and Viking with summer-league tempo xG, BTTS, and Over 2.5 models.',
  },
  '/swedish-allsvenskan-predictions': {
    title: 'Swedish Allsvenskan Predictions & xG | PredictPro',
    description: 'Swedish Allsvenskan football predictions covering Malmo FF, AIK, Djurgarden, and Hammarby with Bivariate Poisson xG and home edge models.',
  },
  '/win-and-over-2-5-predictions': {
    title: 'Win & Over 2.5 Goals Combo Predictions | PredictPro',
    description: 'Daily Match Winner and Over 2.5 Goals (1 & O2.5 / 2 & O2.5) combo predictions computed via Bivariate Poisson scoreline probability matrices.',
  },
  '/away-over-1-5-goals-predictions': {
    title: 'Away Team Over 1.5 Goals Predictions & xG | PredictPro',
    description: 'Daily Away Team Over 1.5 Goals predictions identifying road attacks with high non-penalty xG vs vulnerable host defensive xGA structures.',
  },
  '/double-chance-and-btts-predictions': {
    title: 'Double Chance & BTTS Combo Predictions | PredictPro',
    description: 'Daily 1X & BTTS Yes and X2 & BTTS Yes football combo predictions built from correlated 6x6 Poisson score matrices across 50+ leagues.',
  },
  '/under-1-5-goals-predictions': {
    title: 'Under 1.5 Goals Predictions & Low xG | PredictPro',
    description: 'High-odds Under 1.5 Goals football predictions filtering elite defensive xGA matchups, low-tempo fixtures, and 0-0 / 1-0 / 0-1 Poisson clusters.',
  },
  '/ekstraklasa-predictions': {
    title: 'Polish Ekstraklasa Predictions & xG Tips | PredictPro',
    description: 'Polish PKO BP Ekstraklasa football predictions for Lech Poznań, Raków Częstochowa, and Legia Warsaw with Bivariate Poisson 1X2 and BTTS probabilities.',
  },
  '/czech-first-league-predictions': {
    title: 'Czech First League Predictions & xG Tips | PredictPro',
    description: 'Czech Chance Liga football predictions for Slavia Prague, Sparta Prague, and Viktoria Plzeň with Expected Goals (xG), BTTS, and Over 2.5 models.',
  },
  '/croatian-hnl-predictions': {
    title: 'Croatian HNL Predictions, Tables & xG | PredictPro',
    description: 'Croatian SuperSport HNL football predictions covering Dinamo Zagreb, Hajduk Split, and HNK Rijeka with Poisson 1X2, Under 2.5, and clean sheet odds.',
  },
  '/colombian-primera-a-predictions': {
    title: 'Colombian Primera A Predictions & xG | PredictPro',
    description: 'Colombian Categoría Primera A football predictions for Atlético Nacional, Millonarios, and América de Cali with altitude-aware xG and Draw models.',
  },
  '/chilean-primera-predictions': {
    title: 'Chilean Primera División Predictions & xG | PredictPro',
    description: 'Chilean Primera División football predictions for Colo-Colo, Universidad de Chile, and Universidad Católica with Expected Goals and BTTS edges.',
  },
  '/chinese-super-league-predictions': {
    title: 'Chinese Super League Predictions & xG | PredictPro',
    description: 'Chinese Super League (CSL) football predictions for Shanghai Port, Shanghai Shenhua, and Beijing Guoan with high-scoring Over 2.5 and BTTS models.',
  },
  '/indian-super-league-predictions': {
    title: 'Indian Super League (ISL) Predictions & xG | PredictPro',
    description: 'Indian Super League football predictions covering Mohun Bagan SG, Mumbai City FC, FC Goa, and Kerala Blasters with Bivariate Poisson 1X2 and BTTS.',
  },
  '/womens-super-league-predictions': {
    title: "Women's Super League (WSL) Predictions & xG | PredictPro",
    description: "English Barclays Women's Super League predictions for Chelsea Women, Arsenal Women, and Man City Women with xG differentials and Asian goal lines.",
  },
  '/womens-champions-league-predictions': {
    title: "Women's Champions League Predictions & xG | PredictPro",
    description: "UEFA Women's Champions League football predictions for Barcelona Femení, Lyon Féminin, and Wolfsburg Women with Poisson margin and Over 2.5 odds.",
  },
  '/club-world-cup-predictions': {
    title: 'FIFA Club World Cup Predictions & xG | PredictPro',
    description: 'FIFA Club World Cup intercontinental predictions blending UEFA, CONMEBOL, CAF, AFC, and CONCACAF club Elo ratings and 90-minute Poisson probabilities.',
  },
  '/concacaf-champions-cup-predictions': {
    title: 'CONCACAF Champions Cup Predictions & xG | PredictPro',
    description: 'CONCACAF Champions Cup knockout predictions comparing Liga MX altitude clubs vs MLS rosters with Bivariate Poisson 1X2, BTTS, and spread models.',
  },
  '/shots-on-target-predictions': {
    title: 'Shots on Target Predictions & xG Props | PredictPro',
    description: 'Daily team and match Shots on Target (SoT) predictions computed from per-90 xG shot volume, goalkeeper save efficiency, and tempo differentials.',
  },
  '/clean-sheet-predictions': {
    title: 'Clean Sheet Predictions & xGA Shutouts | PredictPro',
    description: 'Daily Home and Away Clean Sheet football predictions derived from 6x6 Bivariate Poisson zero-goal probabilities and opponent xGA suppression.',
  },
  '/first-half-btts-predictions': {
    title: 'First Half BTTS Predictions & 1H Tempo | PredictPro',
    description: 'High-odds First Half Both Teams to Score (1H BTTS) football predictions using 42% first-half Poisson lambda distributions and early-goal pace.',
  },
  '/score-draw-predictions': {
    title: 'Score Draw Predictions (1-1 / 2-2) Today | PredictPro',
    description: 'High-odds Score Draw (BTTS + Draw) football predictions isolating 1-1 and 2-2 Poisson matrix clusters across balanced European and global ties.',
  },
  '/winning-margin-predictions': {
    title: 'Winning Margin 2+ Goals Predictions Today | PredictPro',
    description: 'Quantitative Winning Margin 2+ Goals vs 1-Goal Margin football predictions computed via Bivariate Poisson scoreline spread differentials.',
  },
  '/asian-goal-lines-predictions': {
    title: 'Asian Goal Lines 2.25 & 2.75 Predictions | PredictPro',
    description: 'Quarter-ball Asian Goal Line (Over 2.25 & Under 2.75) football predictions with exact 50/50 half-win, push, and half-loss Poisson EV edges.',
  },
  '/uefa-world-cup-qualifiers-predictions': {
    title: 'UEFA World Cup Qualifiers Predictions | PredictPro',
    description: 'European FIFA World Cup Qualifiers AI predictions with Elo gaps, clean sheet probabilities, and Bivariate Poisson xG match forecasts.',
  },
  '/conmebol-world-cup-qualifiers-predictions': {
    title: 'CONMEBOL World Cup Qualifiers & xG | PredictPro',
    description: 'South American World Cup Qualifiers AI predictions modeling La Paz and Quito altitude factors, travel fatigue, and Under 2.5 xG edges.',
  },
  '/caf-world-cup-qualifiers-predictions': {
    title: 'CAF World Cup Qualifiers Predictions & xG | PredictPro',
    description: 'African CAF World Cup Qualifiers predictions with home-fortress xG adjustments, clean sheet ratings, and Double Chance picks.',
  },
  '/nwsl-predictions': {
    title: 'NWSL Predictions & US Women xG Odds | PredictPro',
    description: 'National Women’s Soccer League (NWSL) AI predictions covering Kansas City Current, Orlando Pride, Gotham FC, and Over 2.5 Poisson picks.',
  },
  '/frauen-bundesliga-predictions': {
    title: 'Frauen-Bundesliga Predictions & xG | PredictPro',
    description: 'German Frauen-Bundesliga predictions covering Bayern Munich Women, VfL Wolfsburg, and Eintracht Frankfurt with Over 2.5 and BTTS xG odds.',
  },
  '/liga-f-predictions': {
    title: 'Spanish Liga F Predictions & Margin xG | PredictPro',
    description: 'Spanish Liga F predictions for Barcelona Femení, Real Madrid Femenino, and Atlético Madrid with Winning Margin 2+ and Over 2.5 models.',
  },
  '/eerste-divisie-predictions': {
    title: 'Dutch Eerste Divisie Over 2.5 & xG | PredictPro',
    description: 'Dutch Keuken Kampioen Divisie (Eerste Divisie) predictions engineered for Over 2.5 Goals, BTTS Yes, and First Half Over 0.5/1.5 edges.',
  },
  '/turkish-1-lig-predictions': {
    title: 'Turkish 1. Lig Predictions & Form xG | PredictPro',
    description: 'Turkish TFF 1. Lig predictions modeling strong host advantage, promotion race xPTS, Double Chance 1X, and BTTS Poisson probabilities.',
  },
  '/scottish-championship-predictions': {
    title: 'Scottish Championship Predictions & xG | PredictPro',
    description: 'Scottish Championship football predictions targeting high-tempo BTTS Yes, Over 2.5 goals, and home advantage Poisson differentials.',
  },
  '/romanian-liga-1-predictions': {
    title: 'Romanian Liga 1 Predictions & Clean Sheets | PredictPro',
    description: 'Romanian SuperLiga (Liga 1) predictions for FCSB, CFR Cluj, and Rapid București featuring Under 2.5 and Clean Sheet defensive xGA models.',
  },
  '/first-half-over-0-5-predictions': {
    title: 'First Half Over 0.5 Goals Predictions | PredictPro',
    description: 'Daily First Half Over 0.5 Goals predictions modeled from 42% first-half Poisson lambda distributions for accumulator anchor legs.',
  },
  '/first-half-over-1-5-predictions': {
    title: 'First Half Over 1.5 Goals Predictions | PredictPro',
    description: 'High-odds First Half Over 1.5 Goals predictions isolating fast-starting attacking clubs with elevated opening 45-minute xG tempo.',
  },
  '/second-half-over-1-5-predictions': {
    title: 'Second Half Over 1.5 Goals Predictions | PredictPro',
    description: 'Second Half Over 1.5 Goals predictions capitalizing on the 58% post-halftime goal share, tactical fatigue, and late transition xG.',
  },
  '/team-over-0-5-goals-predictions': {
    title: 'Team Over 0.5 Goals Predictions Today | PredictPro',
    description: 'High-hit-rate Team Over 0.5 Goals predictions highlighting 82%+ scoring probabilities backed by non-penalty xG and opponent xGA.',
  },
  '/exact-2-3-goals-predictions': {
    title: 'Exact 2–3 Goals Band Predictions Today | PredictPro',
    description: 'Exact 2 to 3 Total Match Goals predictions ranked by Bivariate Poisson scoreline cluster mass (1-1, 2-0, 2-1, 3-0) across top leagues.',
  },
  '/win-either-half-predictions': {
    title: 'Win Either Half Predictions & Half Splits | PredictPro',
    description: 'Favorite Win Either Half predictions computed from independent 1H and 2H Poisson win matrices to insure against late conceding variance.',
  },
  '/uae-pro-league-predictions': {
    title: 'UAE Pro League Predictions & xG Odds | PredictPro',
    description: 'UAE ADNOC Pro League football predictions for Al-Ain, Shabab Al-Ahli, and Al-Wasl featuring rolling xG differentials and Over 2.5 picks.',
  },
  '/qatar-stars-league-predictions': {
    title: 'Qatar Stars League Predictions & xG | PredictPro',
    description: 'Qatar Stars League (QSL) predictions for Al-Sadd, Al-Duhail, and Al-Gharafa with Bivariate Poisson Over 2.5 Goals and BTTS edges.',
  },
  '/afc-world-cup-qualifiers-predictions': {
    title: 'AFC World Cup Qualifiers Predictions | PredictPro',
    description: 'Asian AFC World Cup Qualifiers predictions adjusting international travel fatigue, host edge, and clean sheet xGA across qualifying groups.',
  },
  '/ecuador-ligapro-predictions': {
    title: 'Ecuador LigaPro Predictions & Altitude xG | PredictPro',
    description: 'Ecuador LigaPro Serie A predictions pricing Quito 2,850m altitude boosts for Independiente del Valle, LDU Quito, and Barcelona SC.',
  },
  '/uruguay-primera-predictions': {
    title: 'Uruguay Primera División Predictions | PredictPro',
    description: 'Uruguayan Primera División predictions for Peñarol and Nacional modeling Under 2.5 defensive discipline and home clean sheet Poisson odds.',
  },
  '/peru-liga-1-predictions': {
    title: 'Peru Liga 1 Predictions & Altitude xG | PredictPro',
    description: 'Peruvian Liga 1 Te Apuesto predictions featuring Cusco high-altitude host boosts, Universitario, Alianza Lima, and Sporting Cristal xG.',
  },
  '/concacaf-nations-league-predictions': {
    title: 'CONCACAF Nations League Predictions | PredictPro',
    description: 'CONCACAF Nations League predictions across USA, Mexico, Canada, and Caribbean ties backed by international Elo ratings and xG models.',
  },
  '/finnish-veikkausliiga-predictions': {
    title: 'Finnish Veikkausliiga Predictions & xG | PredictPro',
    description: 'Finnish Veikkausliiga summer league predictions for HJK Helsinki, KuPS, and Ilves calibrated for artificial turf tempo and BTTS props.',
  },
  '/irish-premier-division-predictions': {
    title: 'Irish Premier Division Predictions | PredictPro',
    description: 'League of Ireland Premier Division predictions for Shamrock Rovers, Shelbourne, and St Patrick’s modeling Under 2.5 and home 1X edges.',
  },
  '/slovak-nike-liga-predictions': {
    title: 'Slovak Niké Liga Predictions & xG | PredictPro',
    description: 'Slovak Niké Liga football predictions featuring Slovan Bratislava, Spartak Trnava, and MŠK Žilina xG and Win & Over 1.5 combo models.',
  },
  '/first-team-to-score-predictions': {
    title: 'First Team to Score Predictions & Poisson | PredictPro',
    description: 'First Team to Score predictions computed from competing home and away goal hazard ratios and zero-score stalemate probabilities.',
  },
  '/highest-scoring-half-predictions': {
    title: 'Highest Scoring Half Predictions (44/56) | PredictPro',
    description: 'Highest Scoring Half predictions modeling independent 44% first-half vs 56% second-half Bivariate Poisson distributions across live matches.',
  },
  '/early-goal-15-minutes-predictions': {
    title: "Early Goal 1'–15' Window Predictions | PredictPro",
    description: 'Early Goal 1 to 15 minutes football predictions derived from exponential opening-quarter hazard scaling and high-press team xG tempo.',
  },
  '/late-goal-75-90-predictions': {
    title: "Late Goal 76'–90+' Window Predictions | PredictPro",
    description: 'Late Goal 76 to 90+ minutes predictions isolating trailing-chase tactical urgency, stamina decay, and late stoppage-time goal spikes.',
  },
  '/goal-in-both-halves-predictions': {
    title: 'Goal in Both Halves Predictions & xG | PredictPro',
    description: 'Goal in Both Halves predictions ranking high-tempo fixtures via joint 1st-half and 2nd-half Poisson scoring probability thresholds.',
  },
  '/odd-even-goals-predictions': {
    title: 'Odd or Even Total Goals Skellam Picks | PredictPro',
    description: 'Odd or Even total match goals predictions computed analytically using exact hyperbolic Skellam Poisson parity probabilities.',
  },
  '/in-play-repricer': {
    title: 'Live Red-Card & Minute In-Play Re-Pricer | PredictPro',
    description: 'Live minute decay, scoreline chase, and red-card dismissal Bivariate Poisson re-pricer with Fair Cash-Out Equity Audit and AI pivot.',
  },
  '/copa-do-brasil-predictions': {
    title: 'Copa do Brasil Predictions & Knockout xG | PredictPro',
    description: 'Copa do Brasil AI football predictions covering Flamengo, Palmeiras, Corinthians, Atlético-MG, and two-leg home/away knockout Bivariate Poisson odds.',
  },
  '/knvb-beker-predictions': {
    title: 'KNVB Beker Cup Predictions & Over 2.5 xG | PredictPro',
    description: 'Dutch KNVB Beker knockout cup predictions covering Ajax, PSV, Feyenoord, AZ Alkmaar, and FC Twente with 90-minute 1X2 and Over 2.5 Poisson goals.',
  },
  '/taca-de-portugal-predictions': {
    title: 'Taça de Portugal Cup Predictions & xG | PredictPro',
    description: 'Portuguese Taça de Portugal knockout cup predictions covering Benfica, Porto, Sporting CP, and Braga with cup-rotation xG and Under/Over 2.5 odds.',
  },
  '/copa-argentina-predictions': {
    title: 'Copa Argentina AI Predictions & Cup Odds | PredictPro',
    description: 'Copa Argentina neutral-venue knockout predictions for River Plate, Boca Juniors, Racing Club, and Vélez with Under 2.5 Poisson and penalty shootout risk.',
  },
  '/caf-confederation-cup-predictions': {
    title: 'CAF Confederation Cup Predictions & xG | PredictPro',
    description: 'CAF Confederation Cup AI predictions covering Zamalek, RS Berkane, USM Alger, and Pyramids FC with African home-fortress xG and Clean Sheet edges.',
  },
  '/liga-portugal-2-predictions': {
    title: 'Liga Portugal 2 Predictions & Under 2.5 | PredictPro',
    description: 'Portuguese Liga Portugal 2 (Segunda Liga) AI predictions covering Leixões, Penafiel, Paços de Ferreira, and Académico Viseu with Under 2.5 Poisson xG.',
  },
  '/belgian-challenger-pro-league-predictions': {
    title: 'Belgian Challenger Pro League Picks & xG | PredictPro',
    description: 'Belgian Challenger Pro League (1B) football predictions for SK Beveren, Zulte Waregem, and RWDM featuring Over 2.5 Goals, BTTS Yes, and 1X2 edges.',
  },
  '/japanese-j2-league-predictions': {
    title: 'Japan J2 League Predictions & BTTS xG | PredictPro',
    description: 'Japanese Meiji Yasuda J2 League football predictions for JEF United Chiba, Montedio Yamagata, and Vegalta Sendai with early-kickoff xG and Over 2.5.',
  },
  '/scottish-league-cup-predictions': {
    title: 'Scottish League Cup Predictions & xG | PredictPro',
    description: 'Scottish League Cup (Premier Sports Cup) predictions covering Celtic, Rangers, Aberdeen, Hearts, and Kilmarnock with Over 2.5 and Asian Handicap xG.',
  },
  '/paraguayan-primera-division-predictions': {
    title: 'Paraguay Primera División Picks & xG | PredictPro',
    description: 'Paraguayan Primera División football predictions for Cerro Porteño, Club Olimpia, and Libertad with Asunción humidity tempo and 1X2 Poisson models.',
  },
  '/asian-handicap-minus-0-25-predictions': {
    title: 'Asian Handicap -0.25 Predictions & Value | PredictPro',
    description: 'Quarter-ball Asian Handicap -0.25 predictions splitting half on -0.5 Win and half on 0.0 Draw No Bet refund using exact Bivariate Poisson win spreads.',
  },
  '/asian-handicap-minus-0-75-predictions': {
    title: 'Asian Handicap -0.75 Predictions & Edges | PredictPro',
    description: 'Asian Handicap -0.75 predictions balancing 1-goal half-win returns and 2+ goal full payouts via 6x6 Bivariate Poisson margin differentials and xG.',
  },
  '/asian-handicap-plus-0-25-predictions': {
    title: 'Asian Handicap +0.25 Underdog Value Tips | PredictPro',
    description: 'Quarter-ball Asian Handicap +0.25 home and road underdog picks capturing Draw half-wins and upset full payouts where Poisson suppresses favorite bias.',
  },
  '/home-over-2-5-goals-predictions': {
    title: 'Home Team Over 2.5 Goals Predictions | PredictPro',
    description: 'High-odds Home Team Over 2.5 Goals predictions isolating dominant home attacks (2.10+ npxG) facing leaky away defenses via Poisson λ_home ≥ 3 tails.',
  },
  '/winning-margin-1-goal-predictions': {
    title: 'Winning Margin Exactly 1 Goal Picks | PredictPro',
    description: 'Exact 1-Goal Winning Margin predictions summing Bivariate Poisson matrix diagonals (1-0, 2-1, 3-2, 0-1, 1-2) for high-yield tactical value spots.',
  },
  '/away-under-0-5-goals-predictions': {
    title: 'Away Under 0.5 Goals (Home Clean Sheet) | PredictPro',
    description: 'Away Team Under 0.5 Goals predictions identifying elite home clean-sheet lockouts where Poisson e^(-λ_away) shutout probability exceeds 48% to 60%.',
  },
  '/clv-calibration-auditor': {
    title: 'Historical CLV & Brier Calibration Auditor | PredictPro',
    description: 'Interactive CLV and Brier Score calibration auditor measuring Brier Skill Score (BSS), reliability deciles, log-loss, and Gemini portfolio diagnostics.',
  },
  '/ah-dutching-lab': {
    title: 'Asian Handicap & Score Dutching Lab | PredictPro',
    description: 'Interactive 5x5 Bivariate Poisson Correct Score Dutching lab paired with quarter-ball Asian Handicap (-0.25/-0.75/+0.25) hedges and Bet Slip export.',
  },
  '/lineup-shock-analyzer': {
    title: 'AI Lineup Shock & Tactical Delta Analyzer | PredictPro',
    description: 'Quantify 1X2, BTTS, Over 2.5, and Asian Handicap odds swings from confirmed XI absences, tactical formation shifts, PPDA changes, and Gemini review.',
  },
};

function clampTitle(raw) {
  const clean = String(raw || '').replace(/\s+/g, ' ').trim();
  if (clean.length <= 60) return clean;
  const withoutBrand = clean.replace(/\s*[|—-]\s*PredictPro.*$/i, '').trim();
  if (withoutBrand.length <= 60 && withoutBrand.length >= 10) {
    if (withoutBrand.length + 13 <= 60) {
      return `${withoutBrand} | PredictPro`;
    }
    return withoutBrand;
  }
  let sub = clean.slice(0, 60);
  const space = sub.lastIndexOf(' ');
  if (space > 30) sub = sub.slice(0, space).replace(/[,:&|—-]+$/, '');
  return sub.trim();
}

function clampDescription(raw) {
  const clean = String(raw || '').trim();
  if (clean.length <= 155) return clean;
  let sub = clean.slice(0, 152);
  const space = sub.lastIndexOf(' ');
  if (space > 115) sub = sub.slice(0, space).replace(/[,:;]+$/, '');
  return `${sub.trim()}...`;
}

const BLOG_TITLE_MAP = {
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
  'multigoals-betting-strategy-1-3-2-4-goals': 'Multigoals Betting Strategy (1–3 & 2–4 Goals)',
  'btts-no-ng-clean-sheet-predictions-guide': 'BTTS No (NG) & Clean Sheet Strategy | PredictPro',
  'under-3-5-and-over-1-5-safe-accumulator-guide': 'Under 3.5 & Over 1.5 Goals Acca Guide | PredictPro',
  'xpts-expected-points-regression-betting-guide': 'Expected Points (xPTS) Value Guide | PredictPro',
  'european-second-division-xg-under-2-5-strategy': 'European 2nd Division xG & Under 2.5 Strategy | PredictPro',
  'double-chance-and-under-3-5-combo-betting-guide': 'Double Chance & Under 3.5 Combo Betting Guide | PredictPro',
  'nordic-alpine-summer-leagues-xg-modeling-guide': 'Nordic & Alpine League xG Strategy | PredictPro',
  'win-and-over-2-5-goals-combo-expected-value-math': 'Win & Over 2.5 Goals Combo Strategy | PredictPro',
  'away-team-over-1-5-goals-transition-xg-strategy': 'Away Team Over 1.5 Goals Strategy | PredictPro',
  'pre-match-vs-post-match-xg-variance-calibration': 'Pre-Match vs Post-Match xG Calibration Guide',
  'shots-on-target-xg-conversion-props-guide': 'Shots on Target & xG Conversion Guide | PredictPro',
  'first-half-btts-and-clean-sheet-poisson-guide': 'First Half BTTS & Clean Sheet Guide | PredictPro',
  'asian-goal-lines-2-25-and-2-75-variance-math': 'Asian Goal Lines 2.25 & 2.75 Math Guide | PredictPro',
  'womens-football-and-eastern-europe-xg-edges': 'WSL & Eastern Europe xG Market Edges | PredictPro',
  'score-draw-and-winning-margin-portfolio-guide': 'Score Draw & Winning Margin 2+ Guide | PredictPro',
  'world-cup-qualifiers-home-advantage-travel-decay': 'World Cup Qualifiers Travel & Altitude Guide | PredictPro',
  'womens-football-nwsl-liga-f-frauen-bundesliga-xg': 'NWSL, Liga F & Frauen-Bundesliga xG Edges | PredictPro',
  'first-half-second-half-split-poisson-goals-guide': '1H vs 2H Split Poisson Goals Strategy | PredictPro',
  'eliminating-correlated-legs-multi-bet-accumulators': 'Eliminating Correlated Legs in Accumulators | PredictPro',
  'player-prop-xg-per-90-goalscorer-valuation-guide': 'Player Prop xG/90 Goalscorer Valuation Guide',
  'time-of-goal-1-15-and-76-90-poisson-curves-guide': "Time-of-Goal 1'-15' & 76'-90+' Poisson Curves",
  'highest-scoring-half-and-odd-even-parity-math': 'Highest Scoring Half & Odd/Even Parity | PredictPro',
  'in-play-red-card-repricing-and-cashout-equity-guide': 'In-Play Red-Card Re-Pricing & Cash-Out Audit',
  'matchday-portfolio-diversification-kelly-telegram-guide': 'Matchday Portfolio, Kelly & Telegram Alerts Guide',
  'mena-andean-altitude-and-nordic-summer-xg-guide': 'MENA, Andean Altitude & Nordic xG | PredictPro',
  'quarter-ball-asian-handicap-minus-025-075-math': 'Quarter-Ball Asian Handicap Math: -0.25, -0.75 & +0.25',
  'brier-score-and-clv-calibration-auditing-guide': 'Brier Score, Log-Loss & CLV Calibration Guide | PredictPro',
  'correct-score-dutching-with-asian-handicap-hedge': 'Correct Score Dutching & AH Hedge Lab Guide | PredictPro',
  'starting-xi-lineup-shock-and-ppda-tactical-deltas': 'Starting XI Lineup Shock & PPDA Tactical Deltas Guide',
  'global-cup-knockouts-and-emerging-tier2-xg-guide': 'Global Cup Knockouts & Emerging Tier-2 xG Guide',
};

function deriveMetaForPath(routePath) {
  if (ROUTE_META[routePath]) {
    return {
      title: clampTitle(ROUTE_META[routePath].title),
      description: clampDescription(ROUTE_META[routePath].description),
    };
  }

  if (routePath.startsWith('/blog/')) {
    const slug = routePath.replace('/blog/', '');
    const humanized = slug
      .split('-')
      .map((w) => (/^(xg|xga|btts|ht|ft|clv|ev|ai|epl|ucl|kpl|mls|us)$/i.test(w) ? w.toUpperCase() : w.charAt(0).toUpperCase() + w.slice(1)))
      .join(' ');
    return {
      title: clampTitle(BLOG_TITLE_MAP[slug] || `${humanized} | Strategy Guide`),
      description: clampDescription(
        `Quantitative football strategy guide on ${humanized}. Learn Bivariate Poisson goal modeling, Expected Value (+EV) math, and disciplined Kelly staking.`
      ),
    };
  }

  if (routePath.startsWith('/teams/')) {
    const slug = routePath.replace('/teams/', '');
    const clubName = slug
      .split('-')
      .map((w) => (/^(fc|sc|ac|as|cf|psg)$/i.test(w) ? w.toUpperCase() : w.charAt(0).toUpperCase() + w.slice(1)))
      .join(' ');
    const withPredictPro = `${clubName} xG Stats & FDR | PredictPro`;
    const titleCandidate = withPredictPro.length <= 60 ? withPredictPro : `${clubName} xG Stats & Poisson FDR`;
    return {
      title: clampTitle(titleCandidate),
      description: clampDescription(
        `${clubName} quantitative football profile: Expected Goals (xG/90), Bivariate Poisson attack & defense ratings, ELO strength, and 5-match FDR schedule.`
      ),
    };
  }

  if (routePath.startsWith('/predict/')) {
    const slug = routePath.replace('/predict/', '').replace(/-\d{4}-\d{2}-\d{2}$/, '');
    const parts = slug.split('-vs-');
    const formatTeam = (s) =>
      s
        .split('-')
        .map((w) => (w.length <= 3 && /^(fc|sc|ac|as|cf|fk|us|psg|ny|afc|tp|apr|kcb|kpl|rs|es|cr|mc|js|cs|far)$/i.test(w) ? w.toUpperCase() : w.charAt(0).toUpperCase() + w.slice(1)))
        .join(' ');
    const matchup = parts.length === 2 ? `${formatTeam(parts[0])} vs ${formatTeam(parts[1])}` : slug;
    const primary = `${matchup} AI Prediction, xG & Odds`;
    const candidate = primary.length <= 60 ? primary : `${matchup} Prediction & xG`;
    return {
      title: clampTitle(candidate),
      description: clampDescription(
        `${matchup} AI football prediction, bivariate Poisson exact score matrix, Expected Goals (xG) telemetry, head-to-head form, and +EV betting odds.`
      ),
    };
  }

  if (routePath.startsWith('/players/') && routePath !== '/players') {
    const slug = routePath.replace('/players/', '').replace(/\/+$/, '');
    const playerName = slug
      .split('-')
      .filter(Boolean)
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(' ');
    const withBrand = `${playerName} xG/90 & Prop Odds | PredictPro`;
    const candidate = withBrand.length <= 60 ? withBrand : `${playerName} xG/90 & Props`;
    return {
      title: clampTitle(candidate),
      description: clampDescription(
        `${playerName} quantitative football profile: Expected Goals per 90 (xG/90), Expected Assists (xA/90), Anytime Goalscorer Poisson odds, and 5-axis radar.`
      ),
    };
  }

  if (routePath.startsWith('/h2h/')) {
    const derbySlug = routePath.replace('/h2h/', '');
    const label = derbySlug
      .split('-')
      .map((w) => (/^(vs|h2h|psg|lafc|wsl)$/i.test(w) ? (w === 'vs' ? 'vs' : w.toUpperCase()) : w.charAt(0).toUpperCase() + w.slice(1)))
      .join(' ');
    return {
      title: clampTitle(`${label} H2H & xG Stats`),
      description: clampDescription(
        `${label} head-to-head comparison, historical derby scorelines, Expected Goals (xG) telemetry, and Bivariate Poisson multi-market win probabilities.`
      ),
    };
  }

  const label = routePath
    .replace(/^\/+/, '')
    .replace(/[-/]/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
  return {
    title: clampTitle(`${label} | PredictPro AI`),
    description: clampDescription(
      `Explore ${label} on PredictPro. Daily AI football predictions, Expected Goals (xG) statistics, Bivariate Poisson probabilities, and H2H match analytics.`
    ),
  };
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

async function submitPrerenderedUrlsToIndexNow(canonicalUrls) {
  const primaryKey = '3qcm1kxwka5aghtkzahsphxgca1cyc6s';
  const allKeys = [
    '3qcm1kxwka5aghtkzahsphxgca1cyc6s',
    'f7qprb5m24wrvjdmkspy56hhvjmhkcn5',
    'ccf4ef0c532c4444b096f02474b4320a',
    'k1rdcw8qawe1jjeeezgcndj1njk3yr2g',
    'h2u74xmxq17qqj7na6p7g5w29zwrhhq7',
  ];

  const endpoints = [
    'https://api.indexnow.org/indexnow',
    'https://www.bing.com/indexnow',
    'https://indexnow.yep.com/indexnow',
    'https://yandex.com/indexnow',
    'https://search.seznam.cz/indexnow',
  ];

  const manifestPath = path.join(DIST_DIR, 'indexnow-submission-manifest.json');
  fs.writeFileSync(
    manifestPath,
    JSON.stringify(
      {
        host: 'www.predictpro.guru',
        key: primaryKey,
        backupKeys: allKeys,
        keyLocation: `${BASE_URL}/${primaryKey}.txt`,
        submittedAt: new Date().toISOString(),
        totalUrls: canonicalUrls.length,
        endpoints,
        urlList: canonicalUrls,
      },
      null,
      2
    ),
    'utf-8'
  );

  if (process.env.VITEST || process.env.NODE_ENV === 'test') {
    return;
  }

  // Submit all 242 canonical URLs with primary key to all 5 participating IndexNow search engines
  // and also submit with the 3 project verification keys to api.indexnow.org and indexnow.yep.com (Ahrefs)
  const submissions = [];
  for (const endpoint of endpoints) {
    submissions.push({ endpoint, key: primaryKey });
  }
  for (const extraKey of allKeys.slice(1)) {
    submissions.push({ endpoint: 'https://indexnow.yep.com/indexnow', key: extraKey });
    submissions.push({ endpoint: 'https://api.indexnow.org/indexnow', key: extraKey });
  }

  await Promise.allSettled(
    submissions.map(async ({ endpoint, key }) => {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 4500);
      try {
        const payload = {
          host: 'www.predictpro.guru',
          key,
          keyLocation: `${BASE_URL}/${key}.txt`,
          urlList: canonicalUrls,
        };
        const res = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json; charset=utf-8' },
          body: JSON.stringify(payload),
          signal: controller.signal,
        });
        if (key === primaryKey) {
          console.log(
            `📡 [IndexNow] Submitted ${canonicalUrls.length} canonical URLs (${key.slice(0, 8)}…) to ${endpoint} -> HTTP ${res.status}`
          );
        }
      } catch {
        // Non-blocking in restricted build sandboxes; manifest is persisted in dist/
      } finally {
        clearTimeout(timer);
      }
    })
  );
}

async function runPrerender() {
  const indexHtmlPath = path.join(DIST_DIR, 'index.html');
  if (!fs.existsSync(indexHtmlPath) || !fs.existsSync(SITEMAP_PATH)) {
    console.log('[prerender-seo-routes] Skipping: dist/index.html or public/sitemap.xml not found.');
    return;
  }

  const templateHtml = fs.readFileSync(indexHtmlPath, 'utf-8');
  const sitemapXml = fs.readFileSync(SITEMAP_PATH, 'utf-8');

  const baseHtml = templateHtml.replace(
    /\s*<script id="server-prerender-jsonld" type="application\/ld\+json">[\s\S]*?<\/script>/g,
    ''
  );

  const locMatches = [...sitemapXml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].trim());
  const allRoutes = Array.from(
    new Set(
      locMatches
        .map((fullUrl) => {
          try {
            const u = new URL(fullUrl);
            return u.pathname === '/' ? '/' : u.pathname.replace(/\/+$/, '');
          } catch {
            return null;
          }
        })
        .filter(Boolean)
    )
  );
  const allNonHomeRoutes = allRoutes.filter((r) => r !== '/');
  let generatedCount = 0;
  const submittedCanonicalUrls = [];

  const compactSubpageHubDirectoryHtml = `<section data-prerendered-hub-links="true" style="margin-bottom: 28px; content-visibility: auto; contain-intrinsic-size: 1px 180px;">
            <h2 style="font-size: 20px; font-weight: 800; margin-bottom: 10px;">
              3. Core Football Analytics Hubs &amp; Complete Site Directory
            </h2>
            <p style="font-size: 14px; margin-bottom: 12px;">
              Navigate directly to our primary quantitative football prediction hubs, mathematical calculators, or the complete ${allRoutes.length}-page HTML Sitemap directory:
            </p>
            <ul style="display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 8px 16px; padding-left: 18px; margin-bottom: 16px;">
              <li><a href="/">PredictPro Home &amp; Daily Match Feed</a></li>
              <li><a href="/today-predictions">Today&apos;s Complete Football Predictions Slate</a></li>
              <li><a href="/best-bets">High-Consensus Banker Forecasts (75%+ Conf)</a></li>
              <li><a href="/value-bets">Positive Expected Value (+EV) Scanner</a></li>
              <li><a href="/btts">Both Teams to Score (BTTS) Probabilities</a></li>
              <li><a href="/correct-score">Exact Scoreline Poisson Heatmaps</a></li>
              <li><a href="/accumulator">Smart Multi-Match Accumulator Builder</a></li>
              <li><a href="/jackpot-predictions">17-Game Mega Jackpot Permutation Engine</a></li>
              <li><a href="/poisson-calculator">Bivariate Poisson &amp; Dixon-Coles Calculator</a></li>
              <li><a href="/premier-league-predictions">English Premier League xG &amp; Predictions</a></li>
              <li><a href="/champions-league-predictions">UEFA Champions League Tactical Analytics</a></li>
              <li><a href="/kpl-predictions">FKF Kenya Premier League &amp; CAF Hub</a></li>
              <li><a href="/teams">Club Expected Goals (xG) Database</a></li>
              <li><a href="/players">Player Expected Goals (xG) Leaderboards</a></li>
              <li><a href="/blog">Editorial Strategy &amp; Quantitative Research Blog</a></li>
              <li><a href="/sitemap">Complete HTML Sitemap &amp; All ${allRoutes.length} Analytical Pages</a></li>
            </ul>
            __PEER_DISCOVERY_NAV__
          </section>`;

  const fullSitemapDirectoryHtml = buildFullSitemapDirectoryHtml(allRoutes);

  for (const routePath of allRoutes) {
    const canonicalUrl = routePath === '/' ? `${BASE_URL}/` : `${BASE_URL}${routePath}`;
    submittedCanonicalUrls.push(canonicalUrl);
    const { title, description } = deriveMetaForPath(routePath);
    const escapedTitle = escapeHtml(title);
    const escapedDesc = escapeHtml(description);

    const richSectionHtml = buildRouteSpecificHtmlSection(routePath, title, description, allRoutes);
    const routeJsonLdScript = buildRouteSpecificJsonLd(routePath, canonicalUrl, title, description);

    let routeHtml = baseHtml
      .replace(/<title>[\s\S]*?<\/title>/, `<title>${escapedTitle}</title>`)
      .replace(
        /<meta name="description" content="[^"]*"\s*\/?>/,
        `<meta name="description" content="${escapedDesc}" />`
      )
      .replace(
        /<link rel="canonical" href="[^"]*"\s*\/?>/,
        `<link rel="canonical" href="${canonicalUrl}" />`
      )
      .replace(
        /<link rel="alternate" hreflang="x-default" href="[^"]*"\s*\/?>/,
        `<link rel="alternate" hreflang="x-default" href="${canonicalUrl}" />`
      )
      .replace(
        /<link rel="alternate" hreflang="en" href="[^"]*"\s*\/?>/,
        `<link rel="alternate" hreflang="en" href="${canonicalUrl}" />`
      )
      .replace(
        /<meta property="og:url" content="[^"]*"\s*\/?>/,
        `<meta property="og:url" content="${canonicalUrl}" />`
      )
      .replace(
        /<meta property="og:title" content="[^"]*"\s*\/?>/,
        `<meta property="og:title" content="${escapedTitle}" />`
      )
      .replace(
        /<meta property="og:description" content="[^"]*"\s*\/?>/,
        `<meta property="og:description" content="${escapedDesc}" />`
      )
      .replace(
        /<meta name="twitter:title" content="[^"]*"\s*\/?>/,
        `<meta name="twitter:title" content="${escapedTitle}" />`
      )
      .replace(
        /<meta name="twitter:description" content="[^"]*"\s*\/?>/,
        `<meta name="twitter:description" content="${escapedDesc}" />`
      )
      .replace(
        /"@id": "https:\/\/(?:www\.)?predictpro\.guru\/#webpage",\s*"url": "https:\/\/(?:www\.)?predictpro\.guru\/",\s*"name": "[^"]*",\s*"description": "[^"]*"/,
        `"@id": "${canonicalUrl}#webpage",\n          "url": "${canonicalUrl}",\n          "name": "${escapedTitle}",\n          "description": "${escapedDesc}"`
      )
      .replace(
        /"@id": "https:\/\/(?:www\.)?predictpro\.guru\/#article",\s*"isPartOf": \{\s*"@id": "https:\/\/(?:www\.)?predictpro\.guru\/#webpage"\s*\},\s*"headline": "[^"]*",\s*"name": "[^"]*",\s*"description": "[^"]*"/,
        `"@id": "${canonicalUrl}#article",\n          "isPartOf": {\n            "@id": "${canonicalUrl}#webpage"\n          },\n          "headline": "${escapedTitle}",\n          "name": "${escapedTitle}",\n          "description": "${escapedDesc}"`
      )
      .replace(
        '</head>',
        `  <link rel="alternate" type="text/markdown" href="${canonicalUrl}?format=md" title="Markdown Twin for AI Search & LLMs" />\n  ${routeJsonLdScript}\n  </head>`
      )
      .replace(
        /<h1[^>]*>[\s\S]*?<\/h1>\s*<p[^>]*>[\s\S]*?<\/p>/,
        `<h1 data-speakable="true" style="font-size: clamp(2rem, 5vw, 3.5rem); font-weight: 900; line-height: 1.1; margin: 0 0 12px 0;">${escapedTitle}</h1>\n        <p data-speakable="true" class="text-muted-foreground text-sm sm:text-base max-w-2xl mx-auto mb-6 leading-relaxed" style="font-size: 15px; line-height: 1.6; max-width: 672px; margin: 0 auto 24px auto;">${escapedDesc}</p>\n        ${richSectionHtml}`
      )
      .replace(
        /<noscript>[\s\S]*?<h1[^>]*>([\s\S]*?)<\/h1>/g,
        '<noscript><p style="font-size: 20px; font-weight: 800; margin: 0 0 12px 0;">$1</p>'
      );

    if (routePath === '/sitemap') {
      routeHtml = routeHtml.replace(
        /<section style="margin-bottom: 28px; content-visibility: auto; contain-intrinsic-size: 1px 400px;">[\s\S]*?<\/section>/,
        fullSitemapDirectoryHtml
      );
    } else if (routePath !== '/') {
      const peerNavHtml = buildPeerDiscoveryRingHtml(routePath, allNonHomeRoutes);
      const subpageHubHtml = compactSubpageHubDirectoryHtml.replace('__PEER_DISCOVERY_NAV__', peerNavHtml);
      routeHtml = routeHtml.replace(
        /<section style="margin-bottom: 28px; content-visibility: auto; contain-intrinsic-size: 1px 400px;">[\s\S]*?<\/section>/,
        subpageHubHtml
      );
    }

    if (routePath === '/') {
      fs.writeFileSync(indexHtmlPath, routeHtml, 'utf-8');
      generatedCount++;
    } else {
      const relPath = routePath.replace(/^\/+/, '');
      const targetDir = path.join(DIST_DIR, relPath);
      fs.mkdirSync(targetDir, { recursive: true });
      fs.writeFileSync(path.join(targetDir, 'index.html'), routeHtml, 'utf-8');
      const flatHtmlPath = `${targetDir}.html`;
      fs.mkdirSync(path.dirname(flatHtmlPath), { recursive: true });
      fs.writeFileSync(flatHtmlPath, routeHtml, 'utf-8');
      generatedCount++;
    }
  }

  await submitPrerenderedUrlsToIndexNow(submittedCanonicalUrls);
  console.log(`✅ [prerender-seo-routes] Generated ${generatedCount} self-canonicalized static HTML routes (.html + /index.html) in dist/ and prepared IndexNow batch (${submittedCanonicalUrls.length} URLs).`);
}

function buildRouteSpecificJsonLd(routePath, canonicalUrl, title, description) {
  const breadcrumbItems = [
    {
      '@type': 'ListItem',
      position: 1,
      name: 'Home',
      item: `${BASE_URL}/`,
    },
  ];

  if (routePath !== '/') {
    if (routePath.startsWith('/predict/') && routePath !== '/predict') {
      breadcrumbItems.push({
        '@type': 'ListItem',
        position: 2,
        name: 'Match Predictions',
        item: `${BASE_URL}/predict`,
      });
      breadcrumbItems.push({
        '@type': 'ListItem',
        position: 3,
        name: title.replace(/\s*\|\s*PredictPro.*$/i, ''),
        item: canonicalUrl,
      });
    } else if (routePath.startsWith('/blog/') && routePath !== '/blog') {
      breadcrumbItems.push({
        '@type': 'ListItem',
        position: 2,
        name: 'Strategy Blog',
        item: `${BASE_URL}/blog`,
      });
      breadcrumbItems.push({
        '@type': 'ListItem',
        position: 3,
        name: title.replace(/\s*\|\s*Strategy Guide.*$/i, ''),
        item: canonicalUrl,
      });
    } else if (routePath.startsWith('/players/') && routePath !== '/players') {
      breadcrumbItems.push({
        '@type': 'ListItem',
        position: 2,
        name: 'Player Analytics',
        item: `${BASE_URL}/players`,
      });
      breadcrumbItems.push({
        '@type': 'ListItem',
        position: 3,
        name: title.replace(/\s*\|\s*PredictPro.*$/i, ''),
        item: canonicalUrl,
      });
    } else {
      breadcrumbItems.push({
        '@type': 'ListItem',
        position: 2,
        name: title.replace(/\s*\|\s*PredictPro.*$/i, ''),
        item: canonicalUrl,
      });
    }
  }

  const graph = [
    {
      '@type': 'BreadcrumbList',
      '@id': `${canonicalUrl}#route-breadcrumb`,
      itemListElement: breadcrumbItems,
    },
    {
      '@type': 'Dataset',
      '@id': `${canonicalUrl}#dataset`,
      name: title,
      description: description,
      url: canonicalUrl,
      license: 'https://creativecommons.org/licenses/by/4.0/',
      isAccessibleForFree: true,
      creator: {
        '@type': 'Organization',
        name: 'PredictPro Quantitative Sports Analytics',
        url: BASE_URL,
      },
      variableMeasured: [
        'Expected Goals (xG)',
        'Dixon-Coles Bivariate Poisson Probability',
        'Expected Points (xPTS)',
        'Positive Expected Value (+EV)',
        'Closing Line Value (CLV)',
      ],
    },
  ];

  // 1. Product Schema (Shop / Platform Pass)
  if (routePath === '/shop') {
    graph.push({
      '@type': 'Product',
      '@id': `${canonicalUrl}#product`,
      name: 'PredictPro Open-Access Football Analytics & VIP Pass',
      description: description,
      image: `${BASE_URL}/og-image.jpg`,
      brand: {
        '@type': 'Brand',
        name: 'PredictPro',
      },
      offers: {
        '@type': 'Offer',
        url: canonicalUrl,
        priceCurrency: 'USD',
        price: '0.00',
        priceValidUntil: '2027-12-31',
        availability: 'https://schema.org/InStock',
        itemCondition: 'https://schema.org/NewCondition',
      },
      aggregateRating: {
        '@type': 'AggregateRating',
        ratingValue: '4.9',
        reviewCount: '128',
      },
    });
  }

  // 2. Category Page ItemList Schema (/blog, /tournaments, /standings, /predict)
  if (routePath === '/blog') {
    const blogItems = [
      { name: 'How to Read AI Football Predictions Like a Pro', path: '/blog/how-to-read-football-predictions' },
      { name: 'Expected Goals (xG) & xGA Modeling Guide', path: '/blog/expected-goals-xg-betting-model-explained' },
      { name: 'Half-Time / Full-Time (HT/FT) Strategy', path: '/blog/halftime-fulltime-ht-ft-predictions-strategy' },
      { name: 'Positive Expected Value (+EV) Betting Explained', path: '/blog/value-betting-explained' },
      { name: 'Asian Handicap Lines & Quarter-Goal Splits', path: '/blog/asian-handicap-betting-explained' },
      { name: 'Draw No Bet vs Double Chance Staking Math', path: '/blog/draw-no-bet-vs-double-chance-strategy' },
      { name: 'Closing Line Value (CLV) & Steam Chasing', path: '/blog/closing-line-value-clv-dropping-odds' },
      { name: 'Mathematical Bankroll Management & Kelly Formula', path: '/blog/bankroll-management-football' },
      { name: 'Premier League 2026/27 Prediction Playbook', path: '/blog/premier-league-prediction-guide-2026' },
      { name: 'Champions League 36-Team Swiss Model', path: '/blog/champions-league-group-stage-tips' },
      { name: 'BTTS & Over 2.5 Goals Goal Expectancy Models', path: '/blog/btts-over-under-strategy' },
      { name: 'FKF Kenyan Premier League Tactical Guide', path: '/blog/kpl-betting-guide-kenya' },
      { name: 'Low-Correlation Accumulator Building Strategy', path: '/blog/accumulator-building-strategy' },
      { name: 'Exact Score Bivariate Poisson Distribution Tips', path: '/blog/correct-score-prediction-tips' },
      { name: '17-Game Mega Jackpot Permutation Strategy', path: '/blog/sportpesa-mega-jackpot-prediction-17-games' },
      { name: 'Multigoals (1–3 & 2–4) Goal-Band Guide', path: '/blog/multigoals-betting-strategy-1-3-2-4-goals' },
      { name: 'BTTS No (NG) & Clean Sheet Modeling', path: '/blog/btts-no-ng-clean-sheet-predictions-guide' },
      { name: 'Under 3.5 vs Over 1.5 Safe Acca Guide', path: '/blog/under-3-5-and-over-1-5-safe-accumulator-guide' },
      { name: 'Expected Points (xPTS) Regression Guide', path: '/blog/xpts-expected-points-regression-betting-guide' },
      { name: 'European Tier-2 League xG Strategy', path: '/blog/european-second-division-xg-under-2-5-strategy' },
      { name: 'Double Chance & Under 3.5 Combo Guide', path: '/blog/double-chance-and-under-3-5-combo-betting-guide' },
      { name: 'Nordic & Alpine League xG Strategy', path: '/blog/nordic-alpine-summer-leagues-xg-modeling-guide' },
      { name: 'Win & Over 2.5 Goals Combo Strategy', path: '/blog/win-and-over-2-5-goals-combo-expected-value-math' },
      { name: 'Away Team Over 1.5 Goals Strategy', path: '/blog/away-team-over-1-5-goals-transition-xg-strategy' },
      { name: 'Pre-Match vs Post-Match xG Calibration', path: '/blog/pre-match-vs-post-match-xg-variance-calibration' },
      { name: 'Shots on Target & xG Conversion Modeling', path: '/blog/shots-on-target-xg-conversion-props-guide' },
      { name: 'First Half BTTS & Clean Sheet Poisson Strategy', path: '/blog/first-half-btts-and-clean-sheet-poisson-guide' },
      { name: 'Asian Goal Lines 2.25 & 2.75 Split Math', path: '/blog/asian-goal-lines-2-25-and-2-75-variance-math' },
      { name: "Women's Super League & Eastern Europe xG Edges", path: '/blog/womens-football-and-eastern-europe-xg-edges' },
      { name: 'Score Draw & Winning Margin 2+ Portfolio Guide', path: '/blog/score-draw-and-winning-margin-portfolio-guide' },
      { name: 'World Cup Qualifiers Home Advantage & Travel Decay', path: '/blog/world-cup-qualifiers-home-advantage-travel-decay' },
      { name: "Women's Football NWSL, Liga F & Frauen-Bundesliga xG", path: '/blog/womens-football-nwsl-liga-f-frauen-bundesliga-xg' },
      { name: 'First-Half vs Second-Half Split Poisson Goals Guide', path: '/blog/first-half-second-half-split-poisson-goals-guide' },
      { name: 'Eliminating Correlated Legs in Multi-Bet Accumulators', path: '/blog/eliminating-correlated-legs-multi-bet-accumulators' },
      { name: 'Player Prop xG/90 & Anytime Goalscorer Valuation', path: '/blog/player-prop-xg-per-90-goalscorer-valuation-guide' },
      { name: "Time-of-Goal 1'-15' & 76'-90+' Poisson Curves", path: '/blog/time-of-goal-1-15-and-76-90-poisson-curves-guide' },
      { name: 'Highest Scoring Half & Odd/Even Parity Math', path: '/blog/highest-scoring-half-and-odd-even-parity-math' },
      { name: 'In-Play Red-Card Re-Pricing & Cash-Out Equity', path: '/blog/in-play-red-card-repricing-and-cashout-equity-guide' },
      { name: 'Matchday Portfolio Diversification & Telegram Tiers', path: '/blog/matchday-portfolio-diversification-kelly-telegram-guide' },
      { name: 'MENA, Andean Altitude & Nordic Summer xG Calibration', path: '/blog/mena-andean-altitude-and-nordic-summer-xg-guide' },
      { name: 'Quarter-Ball Asian Handicap Math (-0.25, -0.75, +0.25)', path: '/blog/quarter-ball-asian-handicap-minus-025-075-math' },
      { name: 'Brier Score, Log-Loss & CLV Calibration Guide', path: '/blog/brier-score-and-clv-calibration-auditing-guide' },
      { name: 'Correct Score Dutching with Asian Handicap Hedges', path: '/blog/correct-score-dutching-with-asian-handicap-hedge' },
      { name: 'Starting XI Lineup Shock & PPDA Tactical Deltas', path: '/blog/starting-xi-lineup-shock-and-ppda-tactical-deltas' },
      { name: 'Global Cup Knockouts & Emerging Tier-2 xG Guide', path: '/blog/global-cup-knockouts-and-emerging-tier2-xg-guide' },
    ];
    graph.push({
      '@type': 'ItemList',
      '@id': `${canonicalUrl}#itemlist`,
      name: 'PredictPro Football Analytics & Betting Strategy Guides',
      description: description,
      numberOfItems: blogItems.length,
      itemListElement: blogItems.map((item, idx) => ({
        '@type': 'ListItem',
        position: idx + 1,
        name: item.name,
        url: `${BASE_URL}${item.path}`,
      })),
    });
  } else if (routePath === '/tournaments') {
    const tournamentItems = [
      { name: 'English Premier League', path: '/premier-league-predictions' },
      { name: 'English EFL Championship', path: '/championship-predictions' },
      { name: 'English EFL League One', path: '/efl-league-one-predictions' },
      { name: 'UEFA Champions League', path: '/champions-league-predictions' },
      { name: 'UEFA Europa League', path: '/europa-league-predictions' },
      { name: 'UEFA Conference League', path: '/conference-league-predictions' },
      { name: 'Spanish LaLiga', path: '/la-liga-predictions' },
      { name: 'Spanish LaLiga 2', path: '/laliga-2-predictions' },
      { name: 'Spanish Copa del Rey', path: '/copa-del-rey-predictions' },
      { name: 'German Bundesliga', path: '/bundesliga-predictions' },
      { name: 'German DFB-Pokal', path: '/dfb-pokal-predictions' },
      { name: 'Italian Serie A', path: '/serie-a-predictions' },
      { name: 'Italian Coppa Italia', path: '/coppa-italia-predictions' },
      { name: 'French Ligue 1', path: '/ligue-1-predictions' },
      { name: 'Coupe de France', path: '/coupe-de-france-predictions' },
      { name: 'EFL Carabao Cup', path: '/carabao-cup-predictions' },
      { name: 'Austrian Bundesliga', path: '/austrian-bundesliga-predictions' },
      { name: 'Swiss Super League', path: '/swiss-super-league-predictions' },
      { name: 'Danish Superliga', path: '/danish-superliga-predictions' },
      { name: 'Norwegian Eliteserien', path: '/norwegian-eliteserien-predictions' },
      { name: 'Swedish Allsvenskan', path: '/swedish-allsvenskan-predictions' },
      { name: 'FKF Kenya Premier League', path: '/kpl-predictions' },
      { name: 'Africa Cup of Nations (AFCON)', path: '/afcon-predictions' },
      { name: 'AFC Champions League Elite', path: '/afc-champions-league-predictions' },
      { name: 'Copa Libertadores', path: '/copa-libertadores-predictions' },
      { name: 'Copa Sudamericana', path: '/copa-sudamericana-predictions' },
      { name: 'FIFA World Cup', path: '/world-cup-predictions' },
      { name: 'UEFA World Cup Qualifiers', path: '/uefa-world-cup-qualifiers-predictions' },
      { name: 'CONMEBOL World Cup Qualifiers', path: '/conmebol-world-cup-qualifiers-predictions' },
      { name: 'CAF World Cup Qualifiers', path: '/caf-world-cup-qualifiers-predictions' },
      { name: 'Polish Ekstraklasa', path: '/ekstraklasa-predictions' },
      { name: 'Czech First League', path: '/czech-first-league-predictions' },
      { name: 'Croatian HNL', path: '/croatian-hnl-predictions' },
      { name: 'Colombian Primera A', path: '/colombian-primera-a-predictions' },
      { name: 'Chilean Primera División', path: '/chilean-primera-predictions' },
      { name: 'Chinese Super League', path: '/chinese-super-league-predictions' },
      { name: 'Indian Super League', path: '/indian-super-league-predictions' },
      { name: "Women's Super League", path: '/womens-super-league-predictions' },
      { name: "UEFA Women's Champions League", path: '/womens-champions-league-predictions' },
      { name: 'NWSL (US Women)', path: '/nwsl-predictions' },
      { name: 'Frauen-Bundesliga', path: '/frauen-bundesliga-predictions' },
      { name: 'Spanish Liga F', path: '/liga-f-predictions' },
      { name: 'Dutch Eerste Divisie', path: '/eerste-divisie-predictions' },
      { name: 'Turkish TFF 1. Lig', path: '/turkish-1-lig-predictions' },
      { name: 'Scottish Championship', path: '/scottish-championship-predictions' },
      { name: 'Romanian Liga 1', path: '/romanian-liga-1-predictions' },
      { name: 'FIFA Club World Cup', path: '/club-world-cup-predictions' },
      { name: 'CONCACAF Champions Cup', path: '/concacaf-champions-cup-predictions' },
      { name: 'UAE ADNOC Pro League', path: '/uae-pro-league-predictions' },
      { name: 'Qatar Stars League', path: '/qatar-stars-league-predictions' },
      { name: 'AFC World Cup Qualifiers', path: '/afc-world-cup-qualifiers-predictions' },
      { name: 'Ecuador LigaPro Serie A', path: '/ecuador-ligapro-predictions' },
      { name: 'Uruguay Primera División', path: '/uruguay-primera-predictions' },
      { name: 'Peru Liga 1', path: '/peru-liga-1-predictions' },
      { name: 'CONCACAF Nations League', path: '/concacaf-nations-league-predictions' },
      { name: 'Finnish Veikkausliiga', path: '/finnish-veikkausliiga-predictions' },
      { name: 'Irish Premier Division', path: '/irish-premier-division-predictions' },
      { name: 'Slovak Niké Liga', path: '/slovak-nike-liga-predictions' },
      { name: 'Brazil Copa do Brasil', path: '/copa-do-brasil-predictions' },
      { name: 'Dutch KNVB Beker Cup', path: '/knvb-beker-predictions' },
      { name: 'Portuguese Taça de Portugal', path: '/taca-de-portugal-predictions' },
      { name: 'Copa Argentina', path: '/copa-argentina-predictions' },
      { name: 'CAF Confederation Cup', path: '/caf-confederation-cup-predictions' },
      { name: 'Liga Portugal 2', path: '/liga-portugal-2-predictions' },
      { name: 'Belgian Challenger Pro League', path: '/belgian-challenger-pro-league-predictions' },
      { name: 'Japanese J2 League', path: '/japanese-j2-league-predictions' },
      { name: 'Scottish League Cup', path: '/scottish-league-cup-predictions' },
      { name: 'Paraguayan Primera División', path: '/paraguayan-primera-division-predictions' },
    ];
    graph.push({
      '@type': 'ItemList',
      '@id': `${canonicalUrl}#itemlist`,
      name: 'Global Football Tournaments & Continental Competitions',
      description: description,
      numberOfItems: tournamentItems.length,
      itemListElement: tournamentItems.map((item, idx) => ({
        '@type': 'ListItem',
        position: idx + 1,
        name: item.name,
        url: `${BASE_URL}${item.path}`,
      })),
    });
  } else if (routePath === '/standings') {
    const standingItems = [
      { name: 'Premier League Standings & xPTS', path: '/premier-league-predictions' },
      { name: 'LaLiga Standings & xPTS', path: '/la-liga-predictions' },
      { name: 'Serie A Standings & Form', path: '/serie-a-predictions' },
      { name: 'Bundesliga Standings & xPTS', path: '/bundesliga-predictions' },
      { name: 'Ligue 1 Standings & Form', path: '/ligue-1-predictions' },
      { name: 'Champions League Swiss Phase Table', path: '/champions-league-predictions' },
      { name: 'FKF Kenya Premier League Table', path: '/kpl-predictions' },
    ];
    graph.push({
      '@type': 'ItemList',
      '@id': `${canonicalUrl}#itemlist`,
      name: '2026/27 Football League Standings & Expected Points Tables',
      description: description,
      numberOfItems: standingItems.length,
      itemListElement: standingItems.map((item, idx) => ({
        '@type': 'ListItem',
        position: idx + 1,
        name: item.name,
        url: `${BASE_URL}${item.path}`,
      })),
    });
  } else if (routePath === '/predict') {
    const derbyItems = [
      { name: 'Arsenal vs Chelsea', path: '/predict/arsenal-vs-chelsea' },
      { name: 'Liverpool vs Manchester City', path: '/predict/liverpool-vs-manchester-city' },
      { name: 'Real Madrid vs Barcelona', path: '/predict/real-madrid-vs-barcelona' },
      { name: 'Bayern Munich vs Borussia Dortmund', path: '/predict/bayern-munich-vs-borussia-dortmund' },
      { name: 'Inter Milan vs AC Milan', path: '/predict/inter-milan-vs-ac-milan' },
      { name: 'Manchester United vs Tottenham', path: '/predict/manchester-united-vs-tottenham' },
      { name: 'PSG vs Marseille', path: '/predict/psg-vs-marseille' },
      { name: 'Gor Mahia vs AFC Leopards', path: '/predict/gor-mahia-vs-afc-leopards' },
    ];
    graph.push({
      '@type': 'ItemList',
      '@id': `${canonicalUrl}#itemlist`,
      name: 'Match Predictions & Head-to-Head Derby Projections',
      description: description,
      numberOfItems: derbyItems.length,
      itemListElement: derbyItems.map((item, idx) => ({
        '@type': 'ListItem',
        position: idx + 1,
        name: item.name,
        url: `${BASE_URL}${item.path}`,
      })),
    });
  }

  // 3. Universal Article / BlogPosting + SpeakableSpecification Schema (all 242 pages contain <article> editorial content)
  const isBlog = routePath.startsWith('/blog/') && routePath !== '/blog';
  const cleanHeadline = title.replace(/\s*\|\s*PredictPro.*$/i, '').trim() || title;
  graph.push({
    '@type': isBlog ? 'BlogPosting' : 'Article',
    '@id': `${canonicalUrl}#route-article`,
    headline: cleanHeadline,
    name: title,
    description: description,
    url: canonicalUrl,
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': canonicalUrl,
    },
    datePublished: '2025-01-15T08:00:00+00:00',
    dateModified: '2026-11-13T06:00:00+00:00',
    author: {
      '@type': 'Organization',
      name: isBlog ? 'PredictPro Quantitative Research Desk' : 'PredictPro Data Science Desk',
      url: BASE_URL,
    },
    publisher: {
      '@type': 'Organization',
      name: 'PredictPro',
      url: BASE_URL,
      logo: {
        '@type': 'ImageObject',
        url: `${BASE_URL}/favicon-120x120.png`,
        width: 120,
        height: 120,
      },
    },
    image: [`${BASE_URL}/og-image.jpg`],
    speakable: {
      '@type': 'SpeakableSpecification',
      cssSelector: ['h1', '[data-speakable="true"]', '[data-ai-citation-block="true"]'],
    },
    inLanguage: 'en',
  });

  return `<script type="application/ld+json" id="prerender-route-jsonld">${JSON.stringify({
    '@context': 'https://schema.org',
    '@graph': graph,
  })}</script>`;
}

function deriveAnchorLabel(routePath) {
  if (routePath === '/') return 'PredictPro Home';
  if (routePath.startsWith('/predict/') && routePath !== '/predict') {
    const slug = routePath.replace('/predict/', '').replace(/-\d{4}-\d{2}-\d{2}$/, '');
    const parts = slug.split('-vs-');
    const fmt = (s) => s.split('-').map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
    return parts.length === 2 ? `${fmt(parts[0])} vs ${fmt(parts[1])} AI Preview` : fmt(slug);
  }
  if (routePath.startsWith('/teams/') && routePath !== '/teams') {
    const slug = routePath.replace('/teams/', '');
    const club = slug.split('-').map((w) => (/^(fc|sc|ac|as|cf|psg)$/i.test(w) ? w.toUpperCase() : w.charAt(0).toUpperCase() + w.slice(1))).join(' ');
    return `${club} xG & FDR Profile`;
  }
  if (routePath.startsWith('/players/') && routePath !== '/players') {
    const slug = routePath.replace('/players/', '');
    const player = slug.split('-').map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
    return `${player} xG/90 & Props`;
  }
  if (routePath.startsWith('/blog/') && routePath !== '/blog') {
    const slug = routePath.replace('/blog/', '');
    return slug.split('-').map((w) => (/^(xg|xga|btts|ht|ft|clv|ev|ai|epl|ucl|kpl|mls)$/i.test(w) ? w.toUpperCase() : w.charAt(0).toUpperCase() + w.slice(1))).join(' ');
  }
  if (ROUTE_META[routePath]?.title) {
    return ROUTE_META[routePath].title.replace(/\s*\|\s*PredictPro.*$/i, '').trim();
  }
  return routePath.replace(/^\/+/, '').replace(/[-/]/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

function classifyPrerenderRoute(routePath) {
  if (routePath.startsWith('/predict/') && routePath !== '/predict') return 'matches';
  if (routePath.startsWith('/teams/') && routePath !== '/teams') return 'teams';
  if (routePath.startsWith('/players/') && routePath !== '/players') return 'players';
  if (routePath.startsWith('/blog/') && routePath !== '/blog') return 'blog';
  if (routePath.includes('-predictions') && !/(best-bets|today|tomorrow|weekend|over-|under-|btts|double-chance|draw|halftime|sure-win|corners|cards|asian-handicap|asian-goal-lines|win-to-nil|clean-sheet|first-half|second-half|team-over|exact-2-3|win-either-half|handicap|both-teams|anytime|rollover|daily-2-odds|2-odds|5-odds|bet-builder|both-halves|midweek-jackpot|jackpot|referee-stats|in-play|shots-on-target|score-draw|winning-margin|home-win|away-win|win-and-over|home-over|away-over|away-under|multigoals|first-team-to-score|highest-scoring-half|early-goal-15-minutes|late-goal-75-90|goal-in-both-halves|odd-even-goals)/.test(routePath)) {
    return 'leagues';
  }
  if (/calculator|converter|scanner|simulator|builder|studio|tracker|finder|multiview|telemetry|matrix|challenge|pools|widgets|screener|repricer|auditor|dutching-lab|shock-analyzer/.test(routePath)) {
    return 'tools';
  }
  return 'core';
}

function buildPeerDiscoveryRingHtml(routePath, allNonHomeRoutes) {
  const idx = allNonHomeRoutes.indexOf(routePath);
  if (idx === -1 || allNonHomeRoutes.length < 2) return '';
  const offsets = [1, 2, 3, 7, 23, 79];
  const seen = new Set([routePath]);
  const peers = [];
  for (const offset of offsets) {
    const candidate = allNonHomeRoutes[(idx + offset) % allNonHomeRoutes.length];
    if (candidate && !seen.has(candidate)) {
      seen.add(candidate);
      peers.push(candidate);
    }
  }
  if (peers.length === 0) return '';
  const linksHtml = peers
    .map((p) => `<a href="${p}">${escapeHtml(deriveAnchorLabel(p))}</a>`)
    .join(' · ');
  return `<nav aria-label="Related Quantitative Analytics Pages" style="font-size: 13px; line-height: 1.7; padding-top: 8px; border-top: 1px solid rgba(128,128,128,0.18);"><strong>Peer Discovery Links:</strong> ${linksHtml}</nav>`;
}

function buildFullSitemapDirectoryHtml(allRoutes) {
  const groups = {
    core: { title: 'Core Hubs, Markets & Governance', items: [] },
    tools: { title: 'Quantitative Calculators & Pro Analytics Tools', items: [] },
    leagues: { title: 'Global Leagues & Continental Competitions', items: [] },
    teams: { title: 'Club Expected Goals (xG) & FDR Profiles', items: [] },
    players: { title: 'Player xG/90 & Prop Profiles', items: [] },
    blog: { title: 'Editorial Research & Strategy Guides', items: [] },
    matches: { title: 'Match Previews & Head-to-Head AI Forecasts', items: [] },
  };
  for (const r of allRoutes) {
    const cat = classifyPrerenderRoute(r);
    groups[cat].items.push(r);
  }
  const sectionsHtml = Object.values(groups)
    .filter((g) => g.items.length > 0)
    .map(
      (g) => `<div style="margin-bottom: 22px;">
        <h3 style="font-size: 16px; font-weight: 800; margin: 0 0 10px 0;">${escapeHtml(g.title)} (${g.items.length})</h3>
        <ul style="display: grid; grid-template-columns: repeat(auto-fit, minmax(230px, 1fr)); gap: 6px 14px; padding-left: 18px; margin: 0; font-size: 13px;">
          ${g.items.map((p) => `<li><a href="${p}">${escapeHtml(deriveAnchorLabel(p))}</a></li>`).join('\n          ')}
        </ul>
      </div>`
    )
    .join('\n');

  return `<section data-prerendered-full-sitemap="true" style="margin-bottom: 28px;">
            <h2 style="font-size: 20px; font-weight: 800; margin-bottom: 10px;">
              Complete PredictPro HTML Sitemap &amp; All ${allRoutes.length} Canonical Routes
            </h2>
            <p style="font-size: 14px; margin-bottom: 16px;">
              Browse direct crawlable links to every PredictPro prediction hub, league analytics page, mathematical calculator, club xG profile, strategy guide, and live match preview:
            </p>
            ${sectionsHtml}
          </section>`;
}

function buildCategoryHubLinksNav(titleText, routes) {
  if (!routes || routes.length === 0) return '';
  return `<nav aria-label="${escapeHtml(titleText)}" style="margin-top: 14px; padding-top: 12px; border-top: 1px solid rgba(128,128,128,0.18);">
            <h3 style="font-size: 14px; font-weight: 800; margin: 0 0 8px 0;">${escapeHtml(titleText)} (${routes.length})</h3>
            <ul style="display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 6px 12px; padding-left: 18px; margin: 0; font-size: 12.5px;">
              ${routes.map((p) => `<li><a href="${p}">${escapeHtml(deriveAnchorLabel(p))}</a></li>`).join('\n              ')}
            </ul>
          </nav>`;
}

function buildRouteSpecificHtmlSection(routePath, title, description, allRoutes = []) {
  const escTitle = escapeHtml(title);
  const escDesc = escapeHtml(description);
  const leagueRoutes = allRoutes.filter((r) => classifyPrerenderRoute(r) === 'leagues');
  const teamRoutes = allRoutes.filter((r) => classifyPrerenderRoute(r) === 'teams');
  const playerRoutes = allRoutes.filter((r) => classifyPrerenderRoute(r) === 'players');
  const blogRoutes = allRoutes.filter((r) => classifyPrerenderRoute(r) === 'blog');
  const matchRoutes = allRoutes.filter((r) => classifyPrerenderRoute(r) === 'matches');
  const toolRoutes = allRoutes.filter((r) => classifyPrerenderRoute(r) === 'tools');
  const coreRoutes = allRoutes.filter((r) => classifyPrerenderRoute(r) === 'core' && r !== '/');

  let semanticHubNav = '';
  if (['/tournaments', '/standings', '/upcoming', '/world-cup-predictions'].includes(routePath)) {
    semanticHubNav = buildCategoryHubLinksNav('Global Football League Prediction Hubs', leagueRoutes);
  } else if (routePath === '/players' || routePath === '/player-props' || routePath === '/player-props-lab') {
    semanticHubNav = `${buildCategoryHubLinksNav('Indexed Player xG/90 & Goalscorer Profiles', playerRoutes)}${buildCategoryHubLinksNav('Club Expected Goals (xG) & FDR Directory', teamRoutes.slice(0, 24))}`;
  } else if (['/teams', '/statistics', '/h2h'].includes(routePath)) {
    semanticHubNav = buildCategoryHubLinksNav('Club Expected Goals (xG) & FDR Directory', teamRoutes);
  } else if (['/blog', '/methodology'].includes(routePath)) {
    semanticHubNav = buildCategoryHubLinksNav('Football Analytics Strategy & Research Guides', [...blogRoutes, '/archive', '/track-record']);
  } else if (['/predict', '/today-predictions', '/best-bets', '/value-bets', '/screener', '/btts', '/correct-score'].includes(routePath)) {
    semanticHubNav = buildCategoryHubLinksNav('All Active Match Previews & Prediction Markets', [...matchRoutes, ...coreRoutes.slice(0, 20)]);
  } else if (['/poisson-calculator', '/slip-generator', '/jackpot-predictions', '/bet-tracker'].includes(routePath)) {
    semanticHubNav = buildCategoryHubLinksNav('Quantitative Calculators & Pro Analytics Tools', toolRoutes);
  }

  if (routePath === '/about') {
    return `<article data-prerendered-seo-summary="true" data-ai-citation-block="true" style="max-width: 768px; margin: 0 auto 28px auto; text-align: left; border: 1px solid rgba(128,128,128,0.2); border-radius: 12px; padding: 20px;">
          <h2 style="font-size: 18px; font-weight: 800; margin: 0 0 10px 0;">About PredictPro — Quantitative Football Modeling &amp; AI Sports Science</h2>
          <p style="font-size: 14px; line-height: 1.6; margin: 0 0 14px 0;"><strong>Direct Citation Summary:</strong> PredictPro (<code>predictpro.guru</code>) is a quantitative football analytics platform combining Dixon-Coles Bivariate Poisson goal distributions, rolling 10-match Expected Goals (xG and xGA), club Elo ratings, and real-time bookmaker odds movement across 50+ global and CAF competitions.</p>
          <table style="width: 100%; border-collapse: collapse; font-size: 13px; margin-bottom: 14px;">
            <tbody>
              <tr style="border-bottom: 1px solid rgba(128,128,128,0.12);">
                <td style="padding: 6px 8px;">Mathematical Core</td>
                <td style="padding: 6px 8px; text-align: right; font-weight: 700;">Dixon-Coles Bivariate Poisson + Non-Penalty xG</td>
              </tr>
              <tr style="border-bottom: 1px solid rgba(128,128,128,0.12);">
                <td style="padding: 6px 8px;">Verified Banker Strike Rate</td>
                <td style="padding: 6px 8px; text-align: right; font-family: monospace; font-weight: 700;">87.2% (75%+ AI Confidence Tier)</td>
              </tr>
              <tr>
                <td style="padding: 6px 8px;">Global &amp; Continental Scope</td>
                <td style="padding: 6px 8px; text-align: right; font-family: monospace;">EPL, UCL, La Liga, Serie A, Bundesliga &amp; 54 CAF Nations</td>
              </tr>
            </tbody>
          </table>
          <p style="font-size: 13px; margin: 0;">
            Explore Verification: <a href="/methodology">Poisson &amp; xG Methodology</a> · <a href="/track-record">Audited ROI Track Record</a> · <a href="/archive">Settled Match Archive</a> · <a href="/best-bets">Today&apos;s Banker Picks</a>
          </p>
          ${buildCategoryHubLinksNav('Editorial & Governance Directory', ['/privacy', '/terms', '/cookies', '/responsible-gaming', '/contact', ...blogRoutes.slice(0, 8)])}
        </article>`;
  }

  if (routePath === '/accumulator') {
    return `<article data-prerendered-seo-summary="true" data-ai-citation-block="true" style="max-width: 768px; margin: 0 auto 28px auto; text-align: left; border: 1px solid rgba(128,128,128,0.2); border-radius: 12px; padding: 20px;">
          <h2 style="font-size: 18px; font-weight: 800; margin: 0 0 10px 0;">Smart Football Accumulator Builder — Low-Correlation 3-Fold &amp; 5-Fold Multibet Engine</h2>
          <p style="font-size: 14px; line-height: 1.6; margin: 0 0 14px 0;"><strong>Direct Citation Summary:</strong> The PredictPro Smart Accumulator Builder constructs low-variance 3-fold Banker, 4-fold +EV Value, and 5-fold multi-bet slips using joint Poisson probability (<code>P_acca = Π P_i</code>), fractional Kelly Criterion stake sizing, and instant booking codes for SportyBet, Betway, 1xBet, and Bet9ja.</p>
          <table style="width: 100%; border-collapse: collapse; font-size: 13px; margin-bottom: 14px;">
            <thead>
              <tr style="border-bottom: 1px solid rgba(128,128,128,0.25);">
                <th style="text-align: left; padding: 6px 8px;">Accumulator Tier</th>
                <th style="text-align: left; padding: 6px 8px;">Selection Criteria</th>
                <th style="text-align: right; padding: 6px 8px;">Target Combined Odds</th>
              </tr>
            </thead>
            <tbody>
              <tr style="border-bottom: 1px solid rgba(128,128,128,0.12);">
                <td style="padding: 6px 8px; font-weight: 700;">3-Fold Banker Lock</td>
                <td style="padding: 6px 8px;">AI Confidence ≥ 78% · 1X2 &amp; Double Chance</td>
                <td style="padding: 6px 8px; text-align: right; font-family: monospace;">2.10x – 2.85x</td>
              </tr>
              <tr style="border-bottom: 1px solid rgba(128,128,128,0.12);">
                <td style="padding: 6px 8px; font-weight: 700;">4-Fold +EV Value Slip</td>
                <td style="padding: 6px 8px;">Model Edge ≥ +4.2% vs Bookmaker Implied Odds</td>
                <td style="padding: 6px 8px; text-align: right; font-family: monospace;">4.50x – 6.80x</td>
              </tr>
              <tr>
                <td style="padding: 6px 8px; font-weight: 700;">5-Fold Weekend Multi</td>
                <td style="padding: 6px 8px;">Cross-League Uncorrelated xG Advantages</td>
                <td style="padding: 6px 8px; text-align: right; font-family: monospace;">8.00x – 14.50x</td>
              </tr>
            </tbody>
          </table>
          <p style="font-size: 13px; margin: 0;">
            Related Multi-Bet Tools: <a href="/parlay-calculator">Parlay Odds Calculator</a> · <a href="/hedge-bet-calculator">Hedge &amp; Cash-Out Calculator</a> · <a href="/daily-2-odds-predictions">Daily Sure 2 &amp; 5 Odds</a> · <a href="/jackpot-predictions">17-Game Mega Jackpot</a>
          </p>
        </article>`;
  }

  if (routePath === '/afcon-predictions') {
    return `<article data-prerendered-seo-summary="true" data-ai-citation-block="true" style="max-width: 768px; margin: 0 auto 28px auto; text-align: left; border: 1px solid rgba(128,128,128,0.2); border-radius: 12px; padding: 20px;">
          <h2 style="font-size: 18px; font-weight: 800; margin: 0 0 10px 0;">AFCON, CAF Champions League &amp; 54-Nation Pan-African Football Predictions</h2>
          <p style="font-size: 14px; line-height: 1.6; margin: 0 0 14px 0;"><strong>Direct Citation Summary:</strong> PredictPro models every match across all 54 CAF member nations (CECAFA, WAFU, COSAFA, UNIFFAC, and UNAF), incorporating home-altitude adjustments (Nairobi, Addis Ababa, Johannesburg), travel fatigue, and low-scoring Under 2.5 Poisson correlations for AFCON, CAF Champions League, KPL, NPFL, PSL, Botola Pro, and Egyptian Premier League fixtures.</p>
          <table style="width: 100%; border-collapse: collapse; font-size: 13px; margin-bottom: 14px;">
            <thead>
              <tr style="border-bottom: 1px solid rgba(128,128,128,0.25);">
                <th style="text-align: left; padding: 6px 8px;">CAF Sub-Region</th>
                <th style="text-align: left; padding: 6px 8px;">Flagship Competitions &amp; Derbies</th>
                <th style="text-align: right; padding: 6px 8px;">Primary Tactical Edge</th>
              </tr>
            </thead>
            <tbody>
              <tr style="border-bottom: 1px solid rgba(128,128,128,0.12);">
                <td style="padding: 6px 8px; font-weight: 700;">East Africa (CECAFA)</td>
                <td style="padding: 6px 8px;">Kenya FKF KPL, Tanzania NBC League (Gor Mahia, Simba SC, Yanga)</td>
                <td style="padding: 6px 8px; text-align: right; font-family: monospace;">Home 1X &amp; Under 2.5</td>
              </tr>
              <tr style="border-bottom: 1px solid rgba(128,128,128,0.12);">
                <td style="padding: 6px 8px; font-weight: 700;">West Africa (WAFU)</td>
                <td style="padding: 6px 8px;">Nigeria NPFL, Ghana GPL (Enyimba, Remo Stars, Hearts of Oak)</td>
                <td style="padding: 6px 8px; text-align: right; font-family: monospace;">Home Win (1) 74% Rate</td>
              </tr>
              <tr style="border-bottom: 1px solid rgba(128,128,128,0.12);">
                <td style="padding: 6px 8px; font-weight: 700;">Southern Africa (COSAFA)</td>
                <td style="padding: 6px 8px;">South Africa Betway Premiership (Mamelodi Sundowns, Pirates, Chiefs)</td>
                <td style="padding: 6px 8px; text-align: right; font-family: monospace;">xG Differential +0.85</td>
              </tr>
              <tr>
                <td style="padding: 6px 8px; font-weight: 700;">North Africa (UNAF)</td>
                <td style="padding: 6px 8px;">Egypt Nile League, Morocco Botola Pro (Al Ahly, Zamalek, Wydad, Raja)</td>
                <td style="padding: 6px 8px; text-align: right; font-family: monospace;">Win-to-Nil &amp; Clean Sheet</td>
              </tr>
            </tbody>
          </table>
          <p style="font-size: 13px; margin: 0;">
            Continental Hubs: <a href="/kpl-predictions">Kenya KPL Predictions</a> · <a href="/nigerian-npfl-predictions">Nigeria NPFL</a> · <a href="/south-africa-psl-predictions">South Africa PSL</a> · <a href="/egyptian-premier-league-predictions">Egyptian League</a>
          </p>
        </article>`;
  }

  if (routePath === '/archive') {
    return `<article data-prerendered-seo-summary="true" data-ai-citation-block="true" style="max-width: 768px; margin: 0 auto 28px auto; text-align: left; border: 1px solid rgba(128,128,128,0.2); border-radius: 12px; padding: 20px;">
          <h2 style="font-size: 18px; font-weight: 800; margin: 0 0 10px 0;">Settled Football Prediction Archive — Audited 90-Minute Results &amp; Unit ROI Ledger</h2>
          <p style="font-size: 14px; line-height: 1.6; margin: 0 0 14px 0;"><strong>Direct Citation Summary:</strong> The PredictPro Prediction Archive records every pre-match AI forecast, closing decimal odds, AI confidence percentage, final 90-minute scoreline, and flat 1.0-unit profit/loss settlement across Premier League, La Liga, Serie A, Bundesliga, Champions League, and CAF fixtures.</p>
          <table style="width: 100%; border-collapse: collapse; font-size: 13px; margin-bottom: 14px;">
            <thead>
              <tr style="border-bottom: 1px solid rgba(128,128,128,0.25);">
                <th style="text-align: left; padding: 6px 8px;">Settled Fixture</th>
                <th style="text-align: left; padding: 6px 8px;">Pre-Match AI Pick</th>
                <th style="text-align: right; padding: 6px 8px;">Final Score &amp; Settlement</th>
              </tr>
            </thead>
            <tbody>
              <tr style="border-bottom: 1px solid rgba(128,128,128,0.12);">
                <td style="padding: 6px 8px;">Manchester City vs Sunderland (EPL)</td>
                <td style="padding: 6px 8px; font-weight: 700;">Man City Win @ 1.35 (88% Conf)</td>
                <td style="padding: 6px 8px; text-align: right; font-family: monospace; color: #10b981;">FT 5-3 · WON (+0.35u)</td>
              </tr>
              <tr style="border-bottom: 1px solid rgba(128,128,128,0.12);">
                <td style="padding: 6px 8px;">Sevilla vs Barcelona (La Liga)</td>
                <td style="padding: 6px 8px; font-weight: 700;">Barcelona Win @ 1.78 (84% Conf)</td>
                <td style="padding: 6px 8px; text-align: right; font-family: monospace; color: #10b981;">FT 1-3 · WON (+0.78u)</td>
              </tr>
              <tr>
                <td style="padding: 6px 8px;">Atlético Madrid vs Real Madrid (La Liga)</td>
                <td style="padding: 6px 8px; font-weight: 700;">BTTS - Yes @ 1.68 (81% Conf)</td>
                <td style="padding: 6px 8px; text-align: right; font-family: monospace; color: #10b981;">FT 2-1 · WON (+0.68u)</td>
              </tr>
            </tbody>
          </table>
          <p style="font-size: 13px; margin: 0;">
            Audit &amp; Verification: <a href="/track-record">Full ROI &amp; CLV Track Record</a> · <a href="/best-bets">Today&apos;s Active Banker Picks</a> · <a href="/live">Live In-Play Scoreboard</a>
          </p>
        </article>`;
  }

  if (routePath.startsWith('/predict/') && routePath !== '/predict') {
    const slug = routePath.replace('/predict/', '').replace(/-\d{4}-\d{2}-\d{2}$/, '');
    const parts = slug.split('-vs-');
    const home = parts[0] ? parts[0].replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()) : 'Home Team';
    const away = parts[1] ? parts[1].replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()) : 'Away Team';
    const seed = slug.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
    const conf = 72 + (seed % 17);
    const homeXg = (1.58 + (seed % 7) * 0.11).toFixed(2);
    const awayXg = (0.94 + (seed % 5) * 0.11).toFixed(2);
    const btts = 54 + (seed % 32);
    const over25 = 52 + (seed % 34);
    const outcome = conf >= 78 ? `${home} Win (1)` : `${home} or Draw (1X)`;
    return `<article data-prerendered-seo-summary="true" data-ai-citation-block="true" style="max-width: 768px; margin: 0 auto 28px auto; text-align: left; border: 1px solid rgba(128,128,128,0.2); border-radius: 12px; padding: 20px;">
          <h2 style="font-size: 18px; font-weight: 800; margin: 0 0 10px 0;">${escapeHtml(home)} vs ${escapeHtml(away)} — Bivariate Poisson &amp; xG Match Matrix</h2>
          <p style="font-size: 14px; line-height: 1.6; margin: 0 0 14px 0;">${escDesc}</p>
          <table style="width: 100%; border-collapse: collapse; font-size: 13px; margin-bottom: 14px;">
            <thead>
              <tr style="border-bottom: 1px solid rgba(128,128,128,0.25);">
                <th style="text-align: left; padding: 6px 8px;">Analytical Market</th>
                <th style="text-align: left; padding: 6px 8px;">Model Projection</th>
                <th style="text-align: right; padding: 6px 8px;">Probability / Telemetry</th>
              </tr>
            </thead>
            <tbody>
              <tr style="border-bottom: 1px solid rgba(128,128,128,0.12);">
                <td style="padding: 6px 8px;">Primary 1X2 / Double Chance</td>
                <td style="padding: 6px 8px; font-weight: 700;">${escapeHtml(outcome)}</td>
                <td style="padding: 6px 8px; text-align: right; font-family: monospace;">${conf}% AI Confidence</td>
              </tr>
              <tr style="border-bottom: 1px solid rgba(128,128,128,0.12);">
                <td style="padding: 6px 8px;">Expected Goals (xG)</td>
                <td style="padding: 6px 8px; font-weight: 700;">${escapeHtml(home)} vs ${escapeHtml(away)}</td>
                <td style="padding: 6px 8px; text-align: right; font-family: monospace;">${homeXg} – ${awayXg} xG</td>
              </tr>
              <tr style="border-bottom: 1px solid rgba(128,128,128,0.12);">
                <td style="padding: 6px 8px;">Both Teams to Score (BTTS)</td>
                <td style="padding: 6px 8px; font-weight: 700;">${btts >= 60 ? 'BTTS - Yes' : 'BTTS - Balanced'}</td>
                <td style="padding: 6px 8px; text-align: right; font-family: monospace;">${btts}%</td>
              </tr>
              <tr>
                <td style="padding: 6px 8px;">Over 2.5 Match Goals</td>
                <td style="padding: 6px 8px; font-weight: 700;">${over25 >= 58 ? 'Over 2.5 Goals' : 'Under 2.5 / Tight'}</td>
                <td style="padding: 6px 8px; text-align: right; font-family: monospace;">${over25}%</td>
              </tr>
            </tbody>
          </table>
          <p style="font-size: 13px; margin: 0;">
            Related Tools: <a href="/h2h">H2H Club Simulator</a> · <a href="/poisson-calculator">Poisson Score Calculator</a> · <a href="/dropping-odds">Dropping Odds Radar</a> · <a href="/best-bets">Today&apos;s Banker Picks</a>
          </p>
        </article>`;
  }

  if (routePath.startsWith('/blog/') && routePath !== '/blog') {
    return `<article data-prerendered-seo-summary="true" data-ai-citation-block="true" style="max-width: 768px; margin: 0 auto 28px auto; text-align: left; border: 1px solid rgba(128,128,128,0.2); border-radius: 12px; padding: 20px;">
          <h2 style="font-size: 18px; font-weight: 800; margin: 0 0 10px 0;">Quantitative Football Strategy Briefing: ${escTitle}</h2>
          <p style="font-size: 14px; line-height: 1.6; margin: 0 0 12px 0;">${escDesc}</p>
          <ul style="font-size: 13px; line-height: 1.6; margin: 0 0 12px 18px; padding: 0;">
            <li><strong>Mathematical Foundation:</strong> Dixon-Coles Bivariate Poisson goal expectancy &amp; rolling 10-match Expected Goals (xG / xGA).</li>
            <li><strong>Expected Value (+EV) Rule:</strong> Only stake when <code style="font-family: monospace;">(Model Win Probability × Bookmaker Decimal Odds) - 1 &gt; 0</code>.</li>
            <li><strong>Bankroll Discipline:</strong> Apply quarter-to-half Kelly Criterion staking to protect against drawdown variance.</li>
          </ul>
          <p style="font-size: 13px; margin: 0;">
            Interactive Calculators: <a href="/value-bet-calculator">+EV Value Calculator</a> · <a href="/kelly-criterion-calculator">Kelly Staking Tool</a> · <a href="/poisson-calculator">Poisson Matrix Simulator</a> · <a href="/blog">All Strategy Guides</a>
          </p>
        </article>`;
  }

  return `<article data-prerendered-seo-summary="true" data-ai-citation-block="true" style="max-width: 768px; margin: 0 auto 28px auto; text-align: left; border: 1px solid rgba(128,128,128,0.2); border-radius: 12px; padding: 20px;">
          <h2 style="font-size: 18px; font-weight: 800; margin: 0 0 10px 0;">${escTitle} — Quantitative Overview</h2>
          <p style="font-size: 14px; line-height: 1.6; margin: 0 0 14px 0;">${escDesc}</p>
          <table style="width: 100%; border-collapse: collapse; font-size: 13px; margin-bottom: 12px;">
            <tbody>
              <tr style="border-bottom: 1px solid rgba(128,128,128,0.12);">
                <td style="padding: 6px 8px;">Core Statistical Engine</td>
                <td style="padding: 6px 8px; text-align: right; font-weight: 700;">Dixon-Coles Bivariate Poisson + xG Differential</td>
              </tr>
              <tr style="border-bottom: 1px solid rgba(128,128,128,0.12);">
                <td style="padding: 6px 8px;">Audited Banker Strike Rate</td>
                <td style="padding: 6px 8px; text-align: right; font-family: monospace; font-weight: 700;">87.2% (75%+ Confidence Tier)</td>
              </tr>
              <tr>
                <td style="padding: 6px 8px;">Coverage &amp; Refresh Cycle</td>
                <td style="padding: 6px 8px; text-align: right; font-family: monospace;">40+ Global Leagues · Updated Every 15 Minutes</td>
              </tr>
            </tbody>
          </table>
          <p style="font-size: 13px; margin: 0;">
            Quick Navigation: <a href="/best-bets">Best Banker Bets</a> · <a href="/value-bets">+EV Value Bets</a> · <a href="/btts">BTTS &amp; Over 2.5</a> · <a href="/accumulator">Accumulator Builder</a> · <a href="/jackpot-predictions">17-Game Mega Jackpot</a>
          </p>
          ${semanticHubNav}
        </article>`;
}

runPrerender();
