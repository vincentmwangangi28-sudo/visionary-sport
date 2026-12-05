#!/usr/bin/env node
/**
 * PredictPro Dynamic Sitemap Generator
 * Generates public/sitemap.xml with live timestamp and comprehensive URLs:
 * - Core landing & tool pages
 * - League hubs (EPL, UCL, La Liga, Serie A, Bundesliga, KPL, MLS, etc.)
 * - Mega Jackpot prediction portals (17 games)
 * - Strategy & betting guides
 * - Match prediction dynamic routes
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const SITEMAP_PATH = path.join(ROOT_DIR, 'public', 'sitemap.xml');
const YANDEX_SITEMAP_PATH = path.join(ROOT_DIR, 'public', 'sitemap-yandex.xml');

const BASE_URL = process.env.SITE_URL || 'https://www.predictpro.guru';
const TODAY = new Date().toISOString().split('T')[0];

const CORE_PAGES = [
  { path: '/', priority: 1.0, freq: 'daily', title: 'PredictPro - AI Football Predictions & Live Match Intelligence' },
  { path: '/best-bets', priority: 0.95, freq: 'daily', title: 'Best AI Football Banker Bets Today - Top Confidence Picks' },
  { path: '/upcoming', priority: 0.95, freq: 'daily', title: 'Upcoming Football Fixtures & Match Predictions' },
  { path: '/predict', priority: 0.95, freq: 'daily', title: 'AI Match Predictor & Custom Football Simulator' },
  { path: '/live', priority: 0.95, freq: 'hourly', title: 'Live Football Scores, In-Play AI Odds & Minute Trackers' },
  { path: '/value-bets', priority: 0.90, freq: 'daily', title: 'Value Bets (+EV) & Expected Value Football Calculator' },
  { path: '/streaks', priority: 0.90, freq: 'daily', title: 'AI Football Streaks & Winning Trends Radar - Over 2.5 & BTTS' },
  { path: '/h2h', priority: 0.90, freq: 'daily', title: 'AI Football Head-to-Head (H2H) Comparison & Poisson Simulator' },
  { path: '/correct-score', priority: 0.90, freq: 'daily', title: 'AI Correct Score Predictions & Scoreline Probabilities' },
  { path: '/btts', priority: 0.90, freq: 'daily', title: 'Both Teams to Score (BTTS) Tips & Goal Market Analysis' },
  { path: '/accumulator', priority: 0.90, freq: 'daily', title: 'AI Accumulator Builder & Multibet Slip Optimizer' },
  { path: '/standings', priority: 0.85, freq: 'daily', title: 'Real-Time Football League Standings & Form Tables' },
  { path: '/dropping-odds', priority: 0.85, freq: 'hourly', title: 'Dropping Odds Radar & Bookmaker Volume Tracker' },
  { path: '/screener', priority: 0.85, freq: 'daily', title: 'AI Football Match Screener & Probability Filter' },
  { path: '/recommendations', priority: 0.85, freq: 'daily', title: 'Personalized AI Match Recommendations' },
  { path: '/tournaments', priority: 0.85, freq: 'weekly', title: 'Global Football Leagues & Tournaments Directory' },
  { path: '/track-record', priority: 0.85, freq: 'daily', title: 'Verified AI Prediction Track Record & Audited ROI' },
  { path: '/statistics', priority: 0.80, freq: 'weekly', title: 'Football Statistics, Head-to-Head & xG Matrices' },
  { path: '/highlights', priority: 0.80, freq: 'daily', title: 'Football Video Highlights & Match Replays' },
  { path: '/players', priority: 0.90, freq: 'daily', title: 'Player Profiles, Form Ratings & Goalscorer Stats' },
  { path: '/player-props', priority: 0.90, freq: 'daily', title: 'Interactive Football Player Prop Simulator: Anytime Goalscorer & Shots on Target' },
  { path: '/teams', priority: 0.90, freq: 'daily', title: 'Club Expected Goals (xG) Analytics & Fixture Difficulty Rating (FDR) Hub' },
  { path: '/insights', priority: 0.80, freq: 'daily', title: 'Tactical Match Insights & Statistical Previews' },
  { path: '/news', priority: 0.80, freq: 'hourly', title: 'Football News, Transfer Intel & Team News' },
  { path: '/tipsters', priority: 0.75, freq: 'weekly', title: 'Top AI Tipster Profiles & Verified Win Rates' },
  { path: '/bankroll', priority: 0.75, freq: 'weekly', title: 'Bankroll Manager & Kelly Criterion Staking Calculator' },
  { path: '/sports', priority: 0.75, freq: 'weekly', title: 'Multi-Sport AI Predictions (Basketball, Tennis)' },
  { path: '/methodology', priority: 0.75, freq: 'monthly', title: 'PredictPro AI Modeling Methodology, Poisson & xG' },
  { path: '/archive', priority: 0.75, freq: 'daily', title: 'Past Match Prediction Archive & Settlement Results' },
  { path: '/leaderboard', priority: 0.75, freq: 'daily', title: 'Community Prediction Leaderboard & Tipster Rankings' },
  { path: '/about', priority: 0.70, freq: 'monthly', title: 'About PredictPro - AI Sports Analytics Platform' },
  { path: '/responsible-gaming', priority: 0.75, freq: 'monthly', title: 'Responsible Gaming & 18+ Age Restriction Policy' },
  { path: '/privacy', priority: 0.70, freq: 'monthly', title: 'Privacy Policy - GDPR & Google AdSense Compliance' },
  { path: '/terms', priority: 0.70, freq: 'monthly', title: 'Terms of Service & User Agreement' },
  { path: '/cookies', priority: 0.70, freq: 'monthly', title: 'Cookie Policy & Advertising Transparency' },
  { path: '/contact', priority: 0.70, freq: 'monthly', title: 'Contact Us & Editorial Support Desk' },
  { path: '/sitemap', priority: 0.70, freq: 'daily', title: 'HTML Predictions Directory & Sitemap' },
  { path: '/seo-indexing', priority: 0.70, freq: 'daily', title: 'Google Indexing & Search Engine Management Console' },
  { path: '/widgets', priority: 0.85, freq: 'weekly', title: 'Free Embeddable AI Football Predictions Widgets & Odds Feeds' },
  { path: '/shop', priority: 0.90, freq: 'daily', title: 'PredictPro VIP Club: Premium AI Football Tips & Banker Passes' },
  { path: '/bet-of-the-day', priority: 0.95, freq: 'daily', title: 'Bet of the Day: Daily AI Banker & High-Confidence Lock' },
  { path: '/over-under-predictions', priority: 0.90, freq: 'daily', title: 'Over/Under 2.5 Goals Predictions & Poisson Goal Probabilities' },
  { path: '/double-chance-predictions', priority: 0.90, freq: 'daily', title: 'Double Chance Predictions Today (1X / X2): 89% AI Strike Rate' },
  { path: '/draw-predictions', priority: 0.90, freq: 'daily', title: 'Draw Predictions Today (X Tips): High-Odds Stalemate Picks' },
  { path: '/halftime-fulltime-predictions', priority: 0.90, freq: 'daily', title: 'HT/FT Predictions Today: Half-Time/Full-Time (4.50+ Odds)' },
  { path: '/poisson-calculator', priority: 0.90, freq: 'weekly', title: 'Poisson Football Calculator & Expected Goals Score Simulator' },
  { path: '/sure-win-predictions', priority: 0.95, freq: 'daily', title: 'Sure Win Predictions Today: 88%+ AI Confidence Banker Bets' },
  { path: '/corners-predictions', priority: 0.90, freq: 'daily', title: 'Corner Predictions Today: Over 8.5, 9.5 & 10.5 Match Corners Stats' },
  { path: '/cards-predictions', priority: 0.90, freq: 'daily', title: 'Cards & Bookings Predictions Today: Yellow & Red Card Stats' },
  { path: '/over-1-5-goals-predictions', priority: 0.90, freq: 'daily', title: 'Over 1.5 Goals Predictions Today: 85%+ High-Probability Multi-Bet Tips' },
  { path: '/value-bet-calculator', priority: 0.90, freq: 'weekly', title: 'Value Bet Calculator (+EV): Sports Betting Expected Value Tool' },
  { path: '/kelly-criterion-calculator', priority: 0.90, freq: 'weekly', title: 'Kelly Criterion Calculator: Sports Betting Bankroll Staking Tool' },
  { path: '/tomorrow-predictions', priority: 0.95, freq: 'daily', title: "Tomorrow's Football Predictions: Early AI Betting Tips & xG Odds" },
  { path: '/weekend-predictions', priority: 0.95, freq: 'daily', title: 'Weekend Football Predictions: Saturday & Sunday Banker Acca Tips' },
  { path: '/asian-handicap-predictions', priority: 0.90, freq: 'daily', title: 'Asian Handicap Predictions Today: -0.5, -0.75 & -1.5 Football Tips' },
  { path: '/draw-no-bet-predictions', priority: 0.90, freq: 'daily', title: 'Draw No Bet Predictions Today (DNB): Safe Football Refund Tips' },
  { path: '/win-to-nil-predictions', priority: 0.90, freq: 'daily', title: 'Win to Nil & Clean Sheet Predictions Today: Defensive xGA Tips' },
  { path: '/arbitrage-calculator', priority: 0.90, freq: 'weekly', title: 'Arbitrage Betting Calculator: 2-Way & 3-Way Surebet Staking Tool' },
  { path: '/odds-converter', priority: 0.90, freq: 'weekly', title: 'Betting Odds Converter & Implied Probability Calculator (UK/US/EU)' },
  { path: '/first-half-goals-predictions', priority: 0.90, freq: 'daily', title: 'Over 0.5 First Half Goals Predictions Today: 1H Goal AI Tips' },
  { path: '/over-3-5-goals-predictions', priority: 0.90, freq: 'daily', title: 'Over 3.5 Goals Predictions Today: High-Scoring 4+ Goal AI Tips' },
  { path: '/both-teams-to-score-and-win-predictions', priority: 0.90, freq: 'daily', title: 'BTTS & Win Predictions Today: Both Teams to Score + Over 2.5 Tips' },
  { path: '/anytime-goalscorer-predictions', priority: 0.90, freq: 'daily', title: 'Anytime Goalscorer Predictions Today: Player xG & Shots on Target' },
  { path: '/parlay-calculator', priority: 0.90, freq: 'weekly', title: 'Parlay & Accumulator Odds Calculator: Multi-Bet Payout Tool' },
  { path: '/system-bet-calculator', priority: 0.90, freq: 'weekly', title: 'System Bet Calculator: Trixie, Yankee, Patent & Lucky 15 Tool' },
  { path: '/hedge-bet-calculator', priority: 0.90, freq: 'weekly', title: 'Hedge Bet Calculator: Lock In Profit vs Bookmaker Cash-Out Tool' },
  { path: '/margin-calculator', priority: 0.90, freq: 'weekly', title: 'Bookmaker Margin & No-Vig Fair Odds Calculator (Overround Tool)' },
  { path: '/under-2-5-goals-predictions', priority: 0.90, freq: 'daily', title: 'Under 2.5 Goals Predictions Today: Low-Scoring AI Tips' },
  { path: '/under-3-5-goals-predictions', priority: 0.90, freq: 'daily', title: 'Under 3.5 Goals Predictions Today: Low-Variance 88%+ Safety Picks' },
  { path: '/multigoals-predictions', priority: 0.90, freq: 'daily', title: 'Multigoals Predictions Today: 1-3, 2-4 & 2-5 Goal Band Tips' },
  { path: '/btts-no-predictions', priority: 0.90, freq: 'daily', title: 'BTTS No (NG) Predictions Today: Clean Sheet Defensive xGA Locks' },
  { path: '/win-and-over-1-5-predictions', priority: 0.90, freq: 'daily', title: 'Win & Over 1.5 Goals Combo Predictions Today: 1X2 + 2+ Goals' },
  { path: '/home-win-predictions', priority: 0.90, freq: 'daily', title: 'Home Win (1) Predictions Today: High-xG Home Advantage Picks' },
  { path: '/away-win-predictions', priority: 0.90, freq: 'daily', title: 'Away Win (2) Predictions Today: Road Favorite xG Value Picks' },
  { path: '/second-half-goals-predictions', priority: 0.90, freq: 'daily', title: 'Second Half Goals Predictions Today: 2H Over 1.5 & Late xG Tips' },
  { path: '/handicap-1x2-predictions', priority: 0.90, freq: 'daily', title: 'European Handicap (-1) Predictions Today: 3-Way Goal Margin Tips' },
  { path: '/rollover-bets-predictions', priority: 0.95, freq: 'daily', title: 'Rollover Bets Predictions Today: 7-Day 1.50 & 2.00 Odds Challenge' },
  { path: '/daily-2-odds-predictions', priority: 0.95, freq: 'daily', title: 'Sure 2 Odds, 3 Odds & 5 Odds Predictions Today: Daily AI Slips' },
  { path: '/bet-builder-predictions', priority: 0.90, freq: 'daily', title: 'Bet Builder Predictions Today: Same-Game Parlay (SGP) AI Tips' },
  { path: '/both-halves-predictions', priority: 0.90, freq: 'daily', title: 'Score in Both Halves & Win Both Halves Predictions Today' },
  { path: '/dutching-calculator', priority: 0.90, freq: 'weekly', title: 'Dutching Calculator: Equal-Profit Multi-Outcome & Correct Score Tool' },
  { path: '/roi-yield-calculator', priority: 0.90, freq: 'weekly', title: 'Betting ROI & Yield Calculator: Break-Even Win Rate Tool' },
  { path: '/today-predictions', priority: 0.95, freq: 'daily', title: "Today's Football Predictions: Daily AI Match Tips & Odds" },
  { path: '/2-odds-predictions', priority: 0.90, freq: 'daily', title: 'Sure 2 Odds Predictions Today: Daily 2.00+ Rollover Banker Tips' },
  { path: '/5-odds-predictions', priority: 0.90, freq: 'daily', title: 'Sure 5 Odds & 10 Odds Predictions Today: Daily Acca Slips' },
  { path: '/slip-generator', priority: 0.95, freq: 'daily', title: 'AI Slip Generator & Universal Bookmaker Booking Code Converter | PredictPro' },
  { path: '/booking-code-converter', priority: 0.95, freq: 'daily', title: 'Universal Bet Booking Code Converter: SportyBet, Betika, SportPesa & 1xBet' },
  { path: '/jackpot-generator', priority: 0.95, freq: 'daily', title: '17-Game Mega & Midweek Jackpot Combination Generator (SportPesa, Betika & Mozzart)' },
  { path: '/in-play-predictions', priority: 0.95, freq: 'hourly', title: 'Live In-Play Football Predictions, APPM Momentum & Next-Goal Alert Radar' },
  { path: '/set-piece-specialists', priority: 0.95, freq: 'daily', title: 'Designated Penalty Takers, Free-Kick Specialists & Corner Aerial Threat Hub' },
  { path: '/sharp-money-splits', priority: 0.95, freq: 'hourly', title: 'Sharp Money, Public Betting Splits & Reverse Line Movement (RLM) Scanner' },
  { path: '/injury-lineup-impact', priority: 0.95, freq: 'daily', title: 'Confirmed Lineups, Key Injury & Suspension xG Impact Analyzer' },
  { path: '/stadium-altitude-weather', priority: 0.90, freq: 'daily', title: 'Stadium Altitude, Weather, Pitch Surface & Travel Fatigue xG Modifier Hub' },
  { path: '/tactical-mismatch-matrix', priority: 0.90, freq: 'daily', title: 'Tactical Style Mismatch, PPDA Press & Coaching DNA Matrix' },
  { path: '/referee-stats-predictions', priority: 0.95, freq: 'daily', title: 'Referee Card Stats, VAR Penalty Rates & Bookings Predictions Today' },
  { path: '/booking-codes', priority: 0.95, freq: 'daily', title: 'Free SportyBet, 1xBet, Bet9ja, SportPesa & Betika Booking Codes Today' },
  { path: '/code-converter', priority: 0.90, freq: 'daily', title: 'Free Bet Code Converter: Convert SportyBet, 1xBet, Bet9ja & Betway Codes' },
  { path: '/rewards', priority: 0.75, freq: 'daily', title: 'Daily Rewards, Coin Wheel & Prediction Unlocks | PredictPro' },
  { path: '/performance', priority: 0.75, freq: 'weekly', title: 'Personal Football Betting Performance & ROI Tracker | PredictPro' },
  { path: '/bet-tracker', priority: 0.90, freq: 'daily', title: 'Bet Tracker & ROI Ledger | ESPN Auto-Settlement | PredictPro' },
  { path: '/in-play-edge', priority: 0.90, freq: 'hourly', title: 'In-Play Momentum & Late-Goal Radar | Live xG Pressure' },
  { path: '/social-card-studio', priority: 0.85, freq: 'weekly', title: 'Social Slip & Match Card Studio | High-DPI PNG Exporter' },
  { path: '/tournament-simulator', priority: 0.85, freq: 'daily', title: 'Monte Carlo Tournament Group Simulator | 10,000 Runs' },
  { path: '/live-multiview', priority: 0.90, freq: 'hourly', title: 'Multi-Match Live Command Grid | 2x2 Simultaneous Pitch Tracker' },
  { path: '/pro-command-center', priority: 0.90, freq: 'daily', title: 'Pro Matchday Command Center & SGP Builder | PredictPro' },
  { path: '/closing-line-value', priority: 0.90, freq: 'hourly', title: 'Closing Line Value (CLV) & Steam Move Radar | PredictPro' },
  { path: '/sgp-builder', priority: 0.90, freq: 'daily', title: 'Same-Game Parlay (SGP) Copula Correlation Lab | PredictPro' },
  { path: '/pitch-telemetry', priority: 0.85, freq: 'daily', title: '2D Pitch Shot Map, xT Grid & Pass Network Telemetry' },
  { path: '/xpts-standings', priority: 0.90, freq: 'daily', title: 'Expected Points (xPTS) Justice Standings & Regression Radar' },
  { path: '/bracket-simulator', priority: 0.85, freq: 'weekly', title: 'Tournament Knockout Bracket & Title Odds Simulator' },
  { path: '/community-slips', priority: 0.85, freq: 'daily', title: 'Community Copy-Bet Feed & Verified Slip Leaderboard' },
  { path: '/cashout-calculator', priority: 0.90, freq: 'weekly', title: 'Acca Cash-Out & Live Hedge Calculator | Lock In Profit' },
  { path: '/arbitrage-finder', priority: 0.90, freq: 'hourly', title: 'Multi-Bookmaker Arbitrage & Surebet Matrix | PredictPro' },
  { path: '/rollover-challenge', priority: 0.90, freq: 'daily', title: 'Compound Rollover & Profit-Skim Ladder Simulator | PredictPro' },
  { path: '/asian-handicap-calculator', priority: 0.90, freq: 'weekly', title: 'Quarter-Ball Asian Handicap & Goal Line Split Matrix | PredictPro' },
  { path: '/syndicate-pools', priority: 0.85, freq: 'daily', title: '17-Game Jackpot Syndicate Pools & Private Mini-Leagues | PredictPro' },
  { path: '/corner-stats-scanner', priority: 0.90, freq: 'daily', title: 'Corner Kick Tempo, 1st-Half Corners & Set-Piece Scanner | PredictPro' },
  { path: '/cash-out-calculator', priority: 0.90, freq: 'weekly', title: 'Cash-Out Equity & Live Hedge Optimizer | PredictPro' },
  { path: '/referee-stats-scanner', priority: 0.90, freq: 'daily', title: 'Referee Discipline, Yellow/Red Card & Booking Points Matrix' },
  { path: '/player-props-lab', priority: 0.90, freq: 'daily', title: 'Player Shots on Target (SoT) & Anytime Goalscorer Poisson Lab' },
  { path: '/trixie-yankee-calculator', priority: 0.90, freq: 'weekly', title: 'System Bet & Permutation Simulator: Trixie, Yankee, Lucky 15' },
  { path: '/pick-em-challenge', priority: 0.85, freq: 'daily', title: "Daily 5-Match Pick'em Challenge & Coin Leaderboard" },
  { path: '/alert-center', priority: 0.85, freq: 'daily', title: 'Telegram, Browser Push & Custom Match Alert Center' },
  { path: '/referrals', priority: 0.80, freq: 'weekly', title: 'Viral Referral Hub & VIP Coin Rewards | PredictPro' },
  { path: '/ahrefs-opportunities', priority: 0.85, freq: 'daily', title: 'Ahrefs 12-Pillar Organic Search & Technical SEO Hub' },
  { path: '/over-0-5-goals-predictions', priority: 0.90, freq: 'daily', title: 'Over 0.5 Goals Predictions Today: High-Probability Rollover Anchors' },
  { path: '/double-chance-and-under-3-5-predictions', priority: 0.90, freq: 'daily', title: 'Double Chance & Under 3.5 Goals Combo Predictions Today (1X / X2)' },
  { path: '/home-over-1-5-goals-predictions', priority: 0.90, freq: 'daily', title: 'Home Team Over 1.5 Goals Predictions & Host Attacking xG Picks' },
  { path: '/win-and-over-2-5-predictions', priority: 0.90, freq: 'daily', title: 'Win & Over 2.5 Goals Combo Predictions: Match Winner + 3+ Goals' },
  { path: '/away-over-1-5-goals-predictions', priority: 0.90, freq: 'daily', title: 'Away Team Over 1.5 Goals Predictions & Road Transition xG Picks' },
  { path: '/double-chance-and-btts-predictions', priority: 0.90, freq: 'daily', title: 'Double Chance & BTTS Combo Predictions Today (1X / X2 + GG)' },
  { path: '/under-1-5-goals-predictions', priority: 0.90, freq: 'daily', title: 'Under 1.5 Goals Predictions Today: Elite Defensive xGA Picks' },
  { path: '/shots-on-target-predictions', priority: 0.90, freq: 'daily', title: 'Shots on Target Predictions Today: Team & Match Tempo xG Props' },
  { path: '/clean-sheet-predictions', priority: 0.90, freq: 'daily', title: 'Clean Sheet Predictions Today: Team Defensive xGA Shutout Models' },
  { path: '/first-half-btts-predictions', priority: 0.90, freq: 'daily', title: 'First Half BTTS Predictions Today: 1H Both Teams to Score Odds' },
  { path: '/score-draw-predictions', priority: 0.90, freq: 'daily', title: 'Score Draw Predictions Today (1-1 / 2-2): BTTS + Draw Picks' },
  { path: '/winning-margin-predictions', priority: 0.90, freq: 'daily', title: 'Winning Margin (2+ Goals) Predictions: Margin Spread Splits' },
  { path: '/asian-goal-lines-predictions', priority: 0.90, freq: 'daily', title: 'Asian Goal Lines (2.25 / 2.75) Predictions: Quarter-Ball Edges' },
  { path: '/first-half-over-0-5-predictions', priority: 0.90, freq: 'daily', title: 'First Half Over 0.5 Goals Predictions: 42% 1H Poisson Lambda Picks' },
  { path: '/first-half-over-1-5-predictions', priority: 0.90, freq: 'daily', title: 'First Half Over 1.5 Goals Predictions: Fast-Start High-Tempo Picks' },
  { path: '/second-half-over-1-5-predictions', priority: 0.90, freq: 'daily', title: 'Second Half Over 1.5 Goals Predictions: 58% Late-Goal Variance Edge' },
  { path: '/team-over-0-5-goals-predictions', priority: 0.90, freq: 'daily', title: 'Team Over 0.5 Goals Predictions: 82%+ Acca & Rollover Scorers' },
  { path: '/exact-2-3-goals-predictions', priority: 0.90, freq: 'daily', title: 'Exact 2–3 Goals Band Predictions: Poisson Total Goal Clusters' },
  { path: '/win-either-half-predictions', priority: 0.90, freq: 'daily', title: 'Win Either Half Predictions Today: Favorite Half-Split Insurance' },
  { path: '/in-play-repricer', priority: 0.95, freq: 'always', title: 'Live Minute & Red-Card In-Play Re-Pricer & Cash-Out Equity Auditor' },
  { path: '/first-team-to-score-predictions', priority: 0.90, freq: 'daily', title: 'First Team to Score Predictions: Competing Hazard Poisson Model' },
  { path: '/highest-scoring-half-predictions', priority: 0.90, freq: 'daily', title: 'Highest Scoring Half Predictions: 44/56 Split Poisson Matrix' },
  { path: '/early-goal-15-minutes-predictions', priority: 0.90, freq: 'daily', title: "Early Goal 1'–15' Window Predictions: Fast-Start Poisson Intensity" },
  { path: '/late-goal-75-90-predictions', priority: 0.90, freq: 'daily', title: "Late Goal 76'–90+' Window Predictions: Tactical Fatigue xG Surge" },
  { path: '/goal-in-both-halves-predictions', priority: 0.90, freq: 'daily', title: 'Goal in Both Halves Predictions: Joint 1H & 2H Poisson Probabilities' },
  { path: '/odd-even-goals-predictions', priority: 0.90, freq: 'daily', title: 'Odd or Even Total Goals Predictions: Exact Analytical Skellam Parity' },
  { path: '/h2h/north-london-derby-arsenal-vs-tottenham', priority: 0.85, freq: 'daily', title: 'North London Derby: Arsenal vs Tottenham H2H & xG Stats' },
  { path: '/h2h/el-clasico-real-madrid-vs-barcelona', priority: 0.85, freq: 'daily', title: 'El Clásico: Real Madrid vs Barcelona H2H & xG Stats' },
  { path: '/h2h/manchester-derby-man-city-vs-man-united', priority: 0.85, freq: 'daily', title: 'Manchester Derby: Man City vs Man United H2H & xG' },
  { path: '/h2h/der-klassiker-bayern-vs-dortmund', priority: 0.85, freq: 'daily', title: 'Der Klassiker: Bayern Munich vs Dortmund H2H & xG' },
  { path: '/h2h/derby-della-madonnina-inter-vs-ac-milan', priority: 0.85, freq: 'daily', title: 'Derby della Madonnina: Inter vs AC Milan H2H & xG' },
  { path: '/h2h/old-firm-celtic-vs-rangers', priority: 0.85, freq: 'daily', title: 'Old Firm Derby: Celtic vs Rangers H2H & xG Stats' },
  { path: '/h2h/le-classique-psg-vs-marseille', priority: 0.85, freq: 'daily', title: 'Le Classique: PSG vs Marseille H2H & xG Stats' },
  { path: '/h2h/superclasico-river-plate-vs-boca-juniors', priority: 0.85, freq: 'daily', title: 'Superclásico: River Plate vs Boca Juniors H2H & xG' },
  { path: '/h2h/mashemeji-derby-gor-mahia-vs-afc-leopards', priority: 0.85, freq: 'daily', title: 'Mashemeji Derby: Gor Mahia vs AFC Leopards H2H & xG' },
  { path: '/h2h/el-trafico-la-galaxy-vs-lafc', priority: 0.85, freq: 'daily', title: 'El Tráfico: LA Galaxy vs LAFC H2H & xG Stats' },
  { path: '/h2h/eternal-derby-dinamo-zagreb-vs-hajduk-split', priority: 0.85, freq: 'daily', title: 'Eternal Derby: Dinamo Zagreb vs Hajduk Split H2H' },
  { path: '/h2h/prague-derby-slavia-vs-sparta', priority: 0.85, freq: 'daily', title: 'Prague Derby: Slavia Prague vs Sparta Prague H2H' },
  { path: '/h2h/wsl-london-derby-chelsea-women-vs-arsenal-women', priority: 0.85, freq: 'daily', title: 'WSL London Derby: Chelsea Women vs Arsenal Women H2H' },
  { path: '/asian-handicap-minus-0-25-predictions', priority: 0.90, freq: 'daily', title: 'Asian Handicap -0.25 Predictions: Quarter-Ball 50/50 Split Edges' },
  { path: '/asian-handicap-minus-0-75-predictions', priority: 0.90, freq: 'daily', title: 'Asian Handicap -0.75 Predictions: Margin Half-Win Poisson Value' },
  { path: '/asian-handicap-plus-0-25-predictions', priority: 0.90, freq: 'daily', title: 'Asian Handicap +0.25 Underdog Predictions & Draw Half-Win Picks' },
  { path: '/home-over-2-5-goals-predictions', priority: 0.90, freq: 'daily', title: 'Home Team Over 2.5 Goals Predictions: High-npxG Attack Outliers' },
  { path: '/winning-margin-1-goal-predictions', priority: 0.90, freq: 'daily', title: 'Winning Margin Exactly 1 Goal Predictions: Bivariate Poisson Sums' },
  { path: '/away-under-0-5-goals-predictions', priority: 0.90, freq: 'daily', title: 'Away Team Under 0.5 Goals (Home Clean Sheet) Poisson Locks' },
  { path: '/clv-calibration-auditor', priority: 0.95, freq: 'daily', title: 'Historical CLV & Brier Score Calibration Auditor | PredictPro' },
  { path: '/ah-dutching-lab', priority: 0.95, freq: 'daily', title: 'Interactive Asian Handicap & Correct Score Dutching Lab | PredictPro' },
  { path: '/lineup-shock-analyzer', priority: 0.95, freq: 'daily', title: 'AI Starting XI Lineup Shock & Tactical PPDA Delta Analyzer' },
];

const LEAGUE_PAGES = [
  { path: '/premier-league-predictions', priority: 0.95, freq: 'daily', title: 'Premier League Predictions & AI Betting Tips' },
  { path: '/fa-cup-predictions', priority: 0.95, freq: 'daily', title: 'FA Cup Predictions Today: English Knockout Cup AI Tips' },
  { path: '/carabao-cup-predictions', priority: 0.90, freq: 'daily', title: 'Carabao Cup Predictions Today: EFL League Cup AI Tips' },
  { path: '/coupe-de-france-predictions', priority: 0.90, freq: 'daily', title: 'Coupe de France Predictions Today: French Knockout Cup Odds' },
  { path: '/copa-sudamericana-predictions', priority: 0.90, freq: 'daily', title: 'Copa Sudamericana Predictions Today: CONMEBOL xG & Odds' },
  { path: '/austrian-bundesliga-predictions', priority: 0.90, freq: 'daily', title: 'Austrian Bundesliga Predictions Today: Salzburg & Sturm Graz' },
  { path: '/swiss-super-league-predictions', priority: 0.90, freq: 'daily', title: 'Swiss Super League Predictions Today: Young Boys & FC Basel' },
  { path: '/danish-superliga-predictions', priority: 0.90, freq: 'daily', title: 'Danish Superliga Predictions Today: FC Copenhagen & Midtjylland' },
  { path: '/norwegian-eliteserien-predictions', priority: 0.90, freq: 'daily', title: 'Norwegian Eliteserien Predictions Today: Bodo/Glimt & Molde' },
  { path: '/swedish-allsvenskan-predictions', priority: 0.90, freq: 'daily', title: 'Swedish Allsvenskan Predictions Today: Malmo FF & Hammarby' },
  { path: '/champions-league-predictions', priority: 0.95, freq: 'daily', title: 'UEFA Champions League Predictions & Odds' },
  { path: '/europa-league-predictions', priority: 0.95, freq: 'daily', title: 'UEFA Europa League Predictions & Conference League AI Odds' },
  { path: '/conference-league-predictions', priority: 0.95, freq: 'daily', title: 'UEFA Conference League Predictions & AI Betting Tips' },
  { path: '/la-liga-predictions', priority: 0.95, freq: 'daily', title: 'La Liga AI Predictions & Match Previews' },
  { path: '/bundesliga-predictions', priority: 0.95, freq: 'daily', title: 'Bundesliga Predictions & Form Analysis' },
  { path: '/serie-a-predictions', priority: 0.95, freq: 'daily', title: 'Serie A Predictions & Tactical Insights' },
  { path: '/ligue-1-predictions', priority: 0.95, freq: 'daily', title: 'French Ligue 1 AI Predictions: PSG, Marseille & xG Odds' },
  { path: '/championship-predictions', priority: 0.95, freq: 'daily', title: 'English Championship Predictions & AI Betting Tips 2026/27' },
  { path: '/efl-league-one-predictions', priority: 0.90, freq: 'daily', title: 'EFL League One AI Predictions & Expected Goals Tips Today' },
  { path: '/laliga-2-predictions', priority: 0.90, freq: 'daily', title: 'Spanish LaLiga 2 Predictions Today: Segunda División xG & 1X2' },
  { path: '/copa-del-rey-predictions', priority: 0.90, freq: 'daily', title: 'Spanish Copa del Rey AI Predictions & Knockout Cup Odds' },
  { path: '/dfb-pokal-predictions', priority: 0.90, freq: 'daily', title: 'German DFB-Pokal Predictions Today: Knockout Cup Over 2.5 & BTTS' },
  { path: '/coppa-italia-predictions', priority: 0.90, freq: 'daily', title: 'Italian Coppa Italia Predictions Today: Knockout Tie xG & DNB' },
  { path: '/afc-champions-league-predictions', priority: 0.90, freq: 'daily', title: 'AFC Champions League Elite Predictions: Al-Hilal, Al-Nassr & Asia xG' },
  { path: '/eredivisie-predictions', priority: 0.95, freq: 'daily', title: 'Dutch Eredivisie AI Predictions: Ajax, PSV, Feyenoord & xG Tips' },
  { path: '/primeira-liga-predictions', priority: 0.95, freq: 'daily', title: 'Portuguese Primeira Liga Predictions: Benfica, Sporting CP & Porto' },
  { path: '/belgian-pro-league-predictions', priority: 0.90, freq: 'daily', title: 'Belgian Pro League Predictions Today: Jupiler League AI Tips' },
  { path: '/turkish-super-lig-predictions', priority: 0.95, freq: 'daily', title: 'Turkish Süper Lig Predictions Today: Galatasaray & Fenerbahçe Tips' },
  { path: '/greek-super-league-predictions', priority: 0.90, freq: 'daily', title: 'Greek Super League Predictions: Olympiacos, PAOK, AEK & Panathinaikos' },
  { path: '/copa-libertadores-predictions', priority: 0.95, freq: 'daily', title: 'Copa Libertadores AI Predictions: South American Odds & Tips' },
  { path: '/saudi-pro-league-predictions', priority: 0.95, freq: 'daily', title: 'Saudi Pro League Predictions Today: Al-Hilal, Al-Nassr & SPL Tips' },
  { path: '/j-league-predictions', priority: 0.90, freq: 'daily', title: 'Japan J1 League Predictions Today: Early Kickoff xG & Corners Tips' },
  { path: '/australian-a-league-predictions', priority: 0.90, freq: 'daily', title: 'Australian A-League Predictions Today: Over 2.5 Goals & Corners Tips' },
  { path: '/brazilian-serie-a-predictions', priority: 0.95, freq: 'daily', title: 'Brazilian Serie A Predictions Today: Brasileirão AI Tips & Odds' },
  { path: '/argentina-primera-predictions', priority: 0.90, freq: 'daily', title: 'Argentina Primera División Predictions: Liga Profesional AI Tips' },
  { path: '/liga-mx-predictions', priority: 0.95, freq: 'daily', title: 'Liga MX Predictions Today: Club América, Monterrey & Mexican Tips' },
  { path: '/mls-predictions', priority: 0.95, freq: 'daily', title: 'MLS Predictions Today: Inter Miami, LAFC & Major League Soccer Tips' },
  { path: '/scottish-premiership-predictions', priority: 0.95, freq: 'daily', title: 'Scottish Premiership Predictions Today: Celtic, Rangers & SPFL Tips' },
  { path: '/south-africa-psl-predictions', priority: 0.95, freq: 'daily', title: 'South Africa PSL Predictions Today: Betway Premiership AI Tips' },
  { path: '/nigerian-npfl-predictions', priority: 0.95, freq: 'daily', title: 'Nigeria NPFL Predictions Today: Enyimba, Remo Stars & Rangers Tips' },
  { path: '/egyptian-premier-league-predictions', priority: 0.95, freq: 'daily', title: 'Egyptian Premier League Predictions Today: Al Ahly & Zamalek Tips' },
  { path: '/tanzania-premier-league-predictions', priority: 0.95, freq: 'daily', title: 'Tanzania NBC Premier League Predictions: Simba SC, Yanga & Azam Tips' },
  { path: '/ghana-premier-league-predictions', priority: 0.95, freq: 'daily', title: 'Ghana Premier League Predictions Today: Asante Kotoko & Hearts of Oak' },
  { path: '/morocco-botola-pro-predictions', priority: 0.95, freq: 'daily', title: 'Morocco Botola Pro Predictions Today: Raja, Wydad & AS FAR Tips' },
  { path: '/caf-champions-league-predictions', priority: 0.95, freq: 'daily', title: 'CAF Champions League Predictions Today: Al Ahly, Sundowns & Esperance' },
  { path: '/uganda-premier-league-predictions', priority: 0.90, freq: 'daily', title: 'Uganda Premier League Predictions Today: Vipers SC, KCCA & SC Villa' },
  { path: '/k-league-predictions', priority: 0.90, freq: 'daily', title: 'South Korea K League 1 Predictions Today: Ulsan HD, Jeonbuk & FC Seoul' },
  { path: '/world-cup-predictions', priority: 0.90, freq: 'daily', title: 'FIFA World Cup 2026 Predictions & Qualifying Tips' },
  { path: '/afcon-predictions', priority: 0.90, freq: 'daily', title: 'AFCON Predictions & African Football Odds' },
  { path: '/kpl-predictions', priority: 0.90, freq: 'daily', title: 'FKF Kenya Premier League Predictions & M-Pesa Tips' },
  { path: '/jackpot-predictions', priority: 0.95, freq: 'daily', title: 'SportPesa Mega Jackpot & Betika Grand AI Predictions (17 Games)' },
  { path: '/midweek-jackpot-predictions', priority: 0.95, freq: 'daily', title: 'Midweek Jackpot Predictions Today: 13 & 15 Games AI Banker Tips' },
  { path: '/us-soccer-predictions', priority: 0.90, freq: 'daily', title: 'US Soccer Picks, MLS Moneyline & Champions League Odds' },
  { path: '/uefa-nations-league-predictions', priority: 0.90, freq: 'daily', title: 'UEFA Nations League Predictions & International xG Models' },
  { path: '/2-bundesliga-predictions', priority: 0.90, freq: 'daily', title: 'German 2. Bundesliga Predictions, Standings & Over 2.5 Tips' },
  { path: '/serie-b-predictions', priority: 0.90, freq: 'daily', title: 'Italian Serie B Predictions, Defensive xGA & Under 2.5 Tips' },
  { path: '/ligue-2-predictions', priority: 0.90, freq: 'daily', title: 'French Ligue 2 Predictions, Clean Sheet & Under 2.5 xG Tips' },
  { path: '/efl-league-two-predictions', priority: 0.90, freq: 'daily', title: 'EFL League Two AI Predictions & English Weekend Acca Picks' },
  { path: '/ekstraklasa-predictions', priority: 0.90, freq: 'daily', title: 'Polish Ekstraklasa Predictions Today: Lech Poznań & Legia xG' },
  { path: '/czech-first-league-predictions', priority: 0.90, freq: 'daily', title: 'Czech First League Predictions Today: Slavia Prague & Sparta' },
  { path: '/croatian-hnl-predictions', priority: 0.90, freq: 'daily', title: 'Croatian HNL Predictions Today: Dinamo Zagreb & Hajduk Split' },
  { path: '/colombian-primera-a-predictions', priority: 0.90, freq: 'daily', title: 'Colombian Primera A Predictions: Atlético Nacional & Millonarios' },
  { path: '/chilean-primera-predictions', priority: 0.90, freq: 'daily', title: 'Chilean Primera División Predictions: Colo-Colo & Univ. de Chile' },
  { path: '/chinese-super-league-predictions', priority: 0.90, freq: 'daily', title: 'Chinese Super League Predictions: Shanghai Port & Shenhua xG' },
  { path: '/indian-super-league-predictions', priority: 0.90, freq: 'daily', title: 'Indian Super League Predictions: Mohun Bagan & Mumbai City' },
  { path: '/womens-super-league-predictions', priority: 0.90, freq: 'daily', title: "Women's Super League (WSL) Predictions: Chelsea & Arsenal xG" },
  { path: '/womens-champions-league-predictions', priority: 0.90, freq: 'daily', title: "UEFA Women's Champions League (UWCL) Predictions & xG Odds" },
  { path: '/club-world-cup-predictions', priority: 0.90, freq: 'daily', title: 'FIFA Club World Cup Predictions Today: Knockout xG & Spreads' },
  { path: '/concacaf-champions-cup-predictions', priority: 0.90, freq: 'daily', title: 'CONCACAF Champions Cup Predictions: Liga MX vs MLS xG' },
  { path: '/uefa-world-cup-qualifiers-predictions', priority: 0.90, freq: 'daily', title: 'UEFA World Cup Qualifiers Predictions: European Groups xG & Elo' },
  { path: '/conmebol-world-cup-qualifiers-predictions', priority: 0.90, freq: 'daily', title: 'CONMEBOL World Cup Qualifiers Predictions: Altitude & xG Models' },
  { path: '/caf-world-cup-qualifiers-predictions', priority: 0.90, freq: 'daily', title: 'CAF World Cup Qualifiers Predictions: African Group Stage xG' },
  { path: '/nwsl-predictions', priority: 0.90, freq: 'daily', title: 'NWSL Predictions Today: US Women’s Soccer Parity & xG Models' },
  { path: '/frauen-bundesliga-predictions', priority: 0.90, freq: 'daily', title: 'Frauen-Bundesliga Predictions: Bayern, Wolfsburg & Over 2.5 xG' },
  { path: '/liga-f-predictions', priority: 0.90, freq: 'daily', title: 'Spanish Liga F Predictions: Barcelona Femení, Real Madrid & Margins' },
  { path: '/eerste-divisie-predictions', priority: 0.90, freq: 'daily', title: 'Dutch Eerste Divisie Predictions: High-Scoring Over 2.5 & BTTS xG' },
  { path: '/turkish-1-lig-predictions', priority: 0.90, freq: 'daily', title: 'Turkish TFF 1. Lig Predictions: Home Edge & Promotion Race xG' },
  { path: '/scottish-championship-predictions', priority: 0.90, freq: 'daily', title: 'Scottish Championship Predictions: Physical Tempo & BTTS xG Picks' },
  { path: '/romanian-liga-1-predictions', priority: 0.90, freq: 'daily', title: 'Romanian Liga 1 (SuperLiga) Predictions: Under 2.5 & Clean Sheets' },
  { path: '/uae-pro-league-predictions', priority: 0.90, freq: 'daily', title: 'UAE ADNOC Pro League Predictions: Al-Ain, Shabab Al-Ahli & xG' },
  { path: '/qatar-stars-league-predictions', priority: 0.90, freq: 'daily', title: 'Qatar Stars League Predictions: Al-Sadd, Al-Duhail & Over 2.5 xG' },
  { path: '/afc-world-cup-qualifiers-predictions', priority: 0.90, freq: 'daily', title: 'AFC World Cup Qualifiers Predictions: Asian Qualifying xG & Elo' },
  { path: '/ecuador-ligapro-predictions', priority: 0.90, freq: 'daily', title: 'Ecuador LigaPro Serie A Predictions: Quito Altitude & xG Models' },
  { path: '/uruguay-primera-predictions', priority: 0.90, freq: 'daily', title: 'Uruguay Primera División Predictions: Peñarol & Nacional xG Tips' },
  { path: '/peru-liga-1-predictions', priority: 0.90, freq: 'daily', title: 'Peru Liga 1 Te Apuesto Predictions: Cusco Altitude & Home Edge' },
  { path: '/concacaf-nations-league-predictions', priority: 0.90, freq: 'daily', title: 'CONCACAF Nations League Predictions: International Group xG' },
  { path: '/finnish-veikkausliiga-predictions', priority: 0.90, freq: 'daily', title: 'Finnish Veikkausliiga Predictions: HJK, KuPS & Summer Turf xG' },
  { path: '/irish-premier-division-predictions', priority: 0.90, freq: 'daily', title: 'League of Ireland Premier Division Predictions: Shamrock & Shelbourne' },
  { path: '/slovak-nike-liga-predictions', priority: 0.90, freq: 'daily', title: 'Slovak Niké Liga Predictions: Slovan Bratislava & Spartak Trnava' },
  { path: '/copa-do-brasil-predictions', priority: 0.90, freq: 'daily', title: 'Copa do Brasil AI Predictions & Knockout xG Odds' },
  { path: '/knvb-beker-predictions', priority: 0.90, freq: 'daily', title: 'Dutch KNVB Beker Cup Predictions: Ajax, PSV & Feyenoord' },
  { path: '/taca-de-portugal-predictions', priority: 0.90, freq: 'daily', title: 'Taça de Portugal Cup Predictions: Benfica, Porto & Sporting CP' },
  { path: '/copa-argentina-predictions', priority: 0.90, freq: 'daily', title: 'Copa Argentina AI Predictions & Neutral-Venue Cup Odds' },
  { path: '/caf-confederation-cup-predictions', priority: 0.90, freq: 'daily', title: 'CAF Confederation Cup Predictions: Zamalek, RS Berkane & Pyramids' },
  { path: '/liga-portugal-2-predictions', priority: 0.90, freq: 'daily', title: 'Liga Portugal 2 Predictions: Segunda Liga Under 2.5 & xG' },
  { path: '/belgian-challenger-pro-league-predictions', priority: 0.90, freq: 'daily', title: 'Belgian Challenger Pro League Predictions & Over 2.5 xG' },
  { path: '/japanese-j2-league-predictions', priority: 0.90, freq: 'daily', title: 'Japanese J2 League Predictions & Early-Kickoff BTTS xG' },
  { path: '/scottish-league-cup-predictions', priority: 0.90, freq: 'daily', title: 'Scottish League Cup Predictions: Celtic, Rangers & Knockout Odds' },
  { path: '/paraguayan-primera-division-predictions', priority: 0.90, freq: 'daily', title: 'Paraguayan Primera División Predictions: Cerro Porteño & Olimpia' },
];

const BLOG_POSTS = [
  { slug: 'how-to-read-football-predictions', title: 'How to Read AI Football Predictions Like a Pro', priority: 0.80 },
  { slug: 'expected-goals-xg-betting-model-explained', title: 'Expected Goals (xG) & xGA Football Betting Model Explained: How to Beat Bookmaker Lines', priority: 0.85 },
  { slug: 'halftime-fulltime-ht-ft-predictions-strategy', title: 'Half-Time / Full-Time (HT/FT) Football Predictions: Mathematical Turnaround & Draw-Win Strategy', priority: 0.85 },
  { slug: 'value-betting-explained', title: 'Value Betting in Football: A Complete Guide to Positive Expected Value', priority: 0.80 },
  { slug: 'asian-handicap-betting-explained', title: 'Asian Handicap Betting Explained: -0.5, -0.75 & -1.5 Goal Lines', priority: 0.85 },
  { slug: 'draw-no-bet-vs-double-chance-strategy', title: 'Draw No Bet (DNB) vs Double Chance (1X/X2): Mathematical ROI Guide', priority: 0.85 },
  { slug: 'closing-line-value-clv-dropping-odds', title: 'Closing Line Value (CLV) & Dropping Odds: How to Beat Sharp Steam', priority: 0.85 },
  { slug: 'bankroll-management-football', title: 'Bankroll Management for Football Bettors: Kelly Criterion', priority: 0.80 },
  { slug: 'premier-league-prediction-guide-2026', title: 'Premier League 2026/27 Season Prediction Guide', priority: 0.80 },
  { slug: 'champions-league-group-stage-tips', title: 'Champions League 36-Team Swiss Phase: How to Bet Smart Using AI', priority: 0.80 },
  { slug: 'btts-over-under-strategy', title: 'BTTS and Over/Under 2.5: The Stats Behind Goal Markets', priority: 0.80 },
  { slug: 'kpl-betting-guide-kenya', title: 'Kenya Premier League (FKF) Betting Guide 2026/27 & M-Pesa Payouts', priority: 0.80 },
  { slug: 'accumulator-building-strategy', title: 'How to Build a Winning Football Accumulator with Low Correlation', priority: 0.80 },
  { slug: 'correct-score-prediction-tips', title: 'Correct Score Betting: How Poisson Matrices Predict Exact Scorelines', priority: 0.80 },
  { slug: 'sportpesa-mega-jackpot-prediction-17-games', title: 'SportPesa Mega Jackpot Prediction: How to Win 17 Games Using AI', priority: 0.85 },
  { slug: 'us-soccer-betting-guide-mls-odds', title: 'US Soccer & MLS Betting Guide: Moneyline, Spreads & AI Picks', priority: 0.80 },
  { slug: 'universal-bet-code-converter-sportybet-1xbet-bet9ja', title: 'Universal Bet Code Converter: How to Convert SportyBet, 1xBet, Bet9ja & Betway Slips', priority: 0.90 },
  { slug: 'bivariate-poisson-dixon-coles-score-matrix-guide', title: 'Bivariate Poisson & Dixon-Coles Score Matrix: How PredictPro Calculates Exact Scorelines', priority: 0.90 },
  { slug: '2-score-correct-score-dutching-strategy', title: '2-Score Correct Score Dutching Strategy: Mathematical Stake Sizing for High-Odds Value', priority: 0.85 },
  { slug: 'referee-cards-corners-prop-modeling', title: 'Referee Discipline & Corner Prop Modeling: Predicting Cards and Corners with xG Tempo', priority: 0.85 },
  { slug: 'multigoals-betting-strategy-1-3-2-4-goals', title: 'Multigoals Betting Strategy (1–3 & 2–4 Goals): Poisson Goal-Band Probability Guide', priority: 0.85 },
  { slug: 'btts-no-ng-clean-sheet-predictions-guide', title: 'BTTS No (NG) & Clean Sheet Predictions: Modeling Defensive xGA Suppression', priority: 0.85 },
  { slug: 'under-3-5-and-over-1-5-safe-accumulator-guide', title: 'Under 3.5 vs Over 1.5 Goals: Low-Variance Accumulator Construction Guide', priority: 0.85 },
  { slug: 'xpts-expected-points-regression-betting-guide', title: 'Expected Points (xPTS) Regression Guide: Spotting Unlucky Football Value Bets', priority: 0.85 },
  { slug: 'european-second-division-xg-under-2-5-strategy', title: 'European 2nd Division xG & Under 2.5 Strategy: 2. Bundesliga, Serie B & Ligue 2', priority: 0.85 },
  { slug: 'double-chance-and-under-3-5-combo-betting-guide', title: 'Double Chance & Under 3.5 Goals Combo Betting Guide: Modeling 1X/X2 + U3.5', priority: 0.85 },
  { slug: 'nordic-alpine-summer-leagues-xg-modeling-guide', title: 'Nordic & Alpine League xG Strategy: Austrian Bundesliga, Swiss Super League, Eliteserien & Allsvenskan', priority: 0.85 },
  { slug: 'win-and-over-2-5-goals-combo-expected-value-math', title: 'Win & Over 2.5 Goals Combo Strategy: Pricing 1 & O2.5 / 2 & O2.5 via Bivariate Poisson', priority: 0.85 },
  { slug: 'away-team-over-1-5-goals-transition-xg-strategy', title: 'Away Team Over 1.5 Goals Strategy: Isolating Road Transition xG & Fragile Home Press', priority: 0.85 },
  { slug: 'pre-match-vs-post-match-xg-variance-calibration', title: 'Pre-Match xG Projections vs Post-Match Finishing Variance: Calibrating Model Edges', priority: 0.85 },
  { slug: 'shots-on-target-xg-conversion-props-guide', title: 'Shots on Target Modeling: xG-to-SoT Conversion & Props Guide', priority: 0.85 },
  { slug: 'first-half-btts-and-clean-sheet-poisson-guide', title: 'First Half BTTS & Clean Sheet Poisson Strategy Guide', priority: 0.85 },
  { slug: 'asian-goal-lines-2-25-and-2-75-variance-math', title: 'Asian Goal Lines 2.25 & 2.75 Split-Staking Math Guide', priority: 0.85 },
  { slug: 'womens-football-and-eastern-europe-xg-edges', title: "Women's Super League & Eastern Europe xG Market Edges", priority: 0.85 },
  { slug: 'score-draw-and-winning-margin-portfolio-guide', title: 'Score Draw & Winning Margin 2+ Poisson Strategy Guide', priority: 0.85 },
  { slug: 'world-cup-qualifiers-home-advantage-travel-decay', title: 'World Cup Qualifiers Home Advantage, Altitude & Travel Decay xG Guide', priority: 0.85 },
  { slug: 'womens-football-nwsl-liga-f-frauen-bundesliga-xg', title: "Women's Football xG Analytics: NWSL, Liga F & Frauen-Bundesliga Edges", priority: 0.85 },
  { slug: 'first-half-second-half-split-poisson-goals-guide', title: 'First-Half vs Second-Half Split Poisson Goals Strategy (42/58 Rule)', priority: 0.85 },
  { slug: 'eliminating-correlated-legs-multi-bet-accumulators', title: 'Eliminating Hidden Correlated Legs in Multi-Bet Accumulator Slips', priority: 0.85 },
  { slug: 'player-prop-xg-per-90-goalscorer-valuation-guide', title: 'Player Prop xG/90 & Anytime Goalscorer Valuation Guide', priority: 0.85 },
  { slug: 'time-of-goal-1-15-and-76-90-poisson-curves-guide', title: "Time-of-Goal Poisson Curves: Early 1'–15' & Late 76'–90+' Windows", priority: 0.85 },
  { slug: 'highest-scoring-half-and-odd-even-parity-math', title: 'Highest Scoring Half (44/56 Split) & Skellam Odd/Even Goals Math', priority: 0.85 },
  { slug: 'in-play-red-card-repricing-and-cashout-equity-guide', title: 'In-Play Red-Card Re-Pricing & Fair Cash-Out Equity Auditing', priority: 0.85 },
  { slug: 'matchday-portfolio-diversification-kelly-telegram-guide', title: 'Matchday Portfolio Diversification, Fractional Kelly & Telegram Tiers', priority: 0.85 },
  { slug: 'mena-andean-altitude-and-nordic-summer-xg-guide', title: 'MENA Pro Leagues, Andean Altitude & Nordic Summer xG Calibration', priority: 0.85 },
  { slug: 'quarter-ball-asian-handicap-minus-025-075-math', title: 'Quarter-Ball Asian Handicap Math: Mastering -0.25, -0.75 & +0.25 Split Stakes', priority: 0.85 },
  { slug: 'brier-score-and-clv-calibration-auditing-guide', title: 'Brier Score, Log-Loss & Closing Line Value (CLV): Auditing True Model Edge', priority: 0.85 },
  { slug: 'correct-score-dutching-with-asian-handicap-hedge', title: 'Correct Score Dutching Paired with Quarter-Ball Asian Handicap Hedges', priority: 0.85 },
  { slug: 'starting-xi-lineup-shock-and-ppda-tactical-deltas', title: 'Starting XI Lineup Shock: Quantifying Missing Strikers & PPDA Tempo Shifts', priority: 0.85 },
  { slug: 'global-cup-knockouts-and-emerging-tier2-xg-guide', title: 'Global Cup Knockouts & Emerging Tier-2 Leagues: Pricing Asymmetric Motivation', priority: 0.85 },
];

const CLUB_ANALYTICS_SLUGS = [
  'arsenal',
  'manchester-city',
  'liverpool',
  'chelsea',
  'manchester-united',
  'tottenham',
  'newcastle-united',
  'aston-villa',
  'real-madrid',
  'barcelona',
  'atletico-madrid',
  'bayern-munich',
  'borussia-dortmund',
  'bayer-leverkusen',
  'inter-milan',
  'ac-milan',
  'juventus',
  'napoli',
  'psg',
  'benfica',
  'sporting-cp',
  'fc-porto',
  'ajax',
  'psv-eindhoven',
  'feyenoord',
  'galatasaray',
  'fenerbahce',
  'celtic',
  'rangers',
  'al-hilal',
  'al-nassr',
  'inter-miami',
  'al-ahly',
  'mamelodi-sundowns',
  'orlando-pirates',
  'gor-mahia',
  'kaizer-chiefs',
  'young-africans',
  'simba-sc',
  'raja-casablanca',
  'enyimba',
  'rb-leipzig',
  'vfb-stuttgart',
  'eintracht-frankfurt',
  'athletic-bilbao',
  'real-sociedad',
  'villarreal',
  'atalanta',
  'as-roma',
  'lazio',
  'marseille',
  'as-monaco',
  'lyon',
  'lille',
  'flamengo',
  'palmeiras',
  'boca-juniors',
  'river-plate',
  'club-america',
  'rb-salzburg',
  'sturm-graz',
  'young-boys',
  'fc-basel',
  'fc-copenhagen',
  'fc-midtjylland',
  'bodo-glimt',
  'malmo-ff',
  'lech-poznan',
  'rakow-czestochowa',
  'legia-warsaw',
  'jagiellonia-bialystok',
  'slavia-prague',
  'sparta-prague',
  'viktoria-plzen',
  'banik-ostrava',
  'dinamo-zagreb',
  'hajduk-split',
  'hnk-rijeka',
  'nk-osijek',
  'atletico-nacional',
  'millonarios',
  'america-de-cali',
  'junior-fc',
  'colo-colo',
  'universidad-de-chile',
  'universidad-catolica',
  'shanghai-port',
  'shanghai-shenhua',
  'shandong-taishan',
  'beijing-guoan',
  'mohun-bagan-sg',
  'mumbai-city-fc',
  'fc-goa',
  'kerala-blasters',
  'chelsea-women',
  'arsenal-women',
  'man-city-women',
  'man-united-women',
  'barcelona-femeni',
  'lyon-feminin',
  'wolfsburg-women',
  'monterrey',
  'tigres-uanl',
  'columbus-crew',
  'lafc',
  'botafogo',
  'olympiacos',
  'al-ain',
  'shabab-al-ahli',
  'al-wasl',
  'al-jazira',
  'al-sadd',
  'al-duhail',
  'al-gharaffa',
  'al-rayyan',
  'independiente-del-valle',
  'ldu-quito',
  'barcelona-sc',
  'emelec',
  'penarol',
  'nacional-montevideo',
  'universitario-deportes',
  'alianza-lima',
  'sporting-cristal',
  'melgar',
  'hjk-helsinki',
  'kups',
  'ilves',
  'shamrock-rovers',
  'shelbourne',
  'st-patricks-athletic',
  'slovan-bratislava',
  'spartak-trnava',
  'msk-zilina',
  'dac-dunajska-streda',
  'orlando-pride',
  'kansas-city-current',
  'gotham-fc',
  'washington-spirit',
  'portland-thorns',
  'san-diego-wave',
  'bayern-munich-women',
  'eintracht-frankfurt-women',
  'hoffenheim-women',
  'real-madrid-femenino',
  'atletico-madrid-femenino',
  'levante-las-planas',
  'argentina-national-team',
  'brazil-national-team',
  'france-national-team',
  'england-national-team',
  'spain-national-team',
  'germany-national-team',
  'portugal-national-team',
  'netherlands-national-team',
  'colombia-national-team',
  'uruguay-national-team',
  'ecuador-national-team',
  'usa-national-team',
  'mexico-national-team',
  'japan-national-team',
  'south-korea-national-team',
  'iran-national-team',
  'australia-national-team',
  'morocco-national-team',
  'nigeria-national-team',
  'kenya-harambee-stars',
  'brighton',
  'west-ham',
  'brentford',
  'fulham',
  'crystal-palace',
  'bournemouth',
  'leeds-united',
  'burnley',
  'sheffield-united',
  'sunderland',
  'middlesbrough',
  'coventry-city',
  'girona',
  'real-betis',
  'sevilla',
  'valencia',
  'fiorentina',
  'bologna',
  'torino',
  'werder-bremen',
  'sc-freiburg',
  'borussia-monchengladbach',
  'ogc-nice',
  'stade-rennais',
  'rc-lens',
  'braga',
  'fc-volendam',
  'excelsior-rotterdam',
  'cambuur',
  'de-graafschap',
  'fcsb',
  'cfr-cluj',
  'rapid-bucuresti',
  'universitatea-craiova',
  'hearts',
  'hibernian',
  'aberdeen',
  'dundee-united',
  'besiktas',
  'trabzonspor',
  'al-ittihad',
  'al-ahli-jeddah',
  'wydad-ac',
  'esperance-tunis',
  'asante-kotoko',
  'afc-leopards',
  'tusker-fc',
  'ulsan-hd',
  'corinthians',
  'sao-paulo',
  'atletico-mineiro',
  'gremio',
  'internacional',
  'cruzeiro',
  'bahia',
  'fortaleza',
  'racing-club',
  'san-lorenzo',
  'independiente',
  'estudiantes-la-plata',
  'velez-sarsfield',
  'talleres-cordoba',
  'rosario-central',
  'az-alkmaar',
  'fc-twente',
  'fc-utrecht',
  'go-ahead-eagles',
  'heerenveen',
  'nec-nijmegen',
  'vitoria-guimaraes',
  'famalicao',
  'gil-vicente',
  'rio-ave',
  'leixoes',
  'penafiel',
  'pacos-ferreira',
  'academico-viseu',
  'club-brugge',
  'anderlecht',
  'union-saint-gilloise',
  'genk',
  'sk-beveren',
  'zulte-waregem',
  'rwdm',
  'vissel-kobe',
  'yokohama-f-marinos',
  'kawasaki-frontale',
  'urawa-red-diamonds',
  'sanfrecce-hiroshima',
  'jef-united-chiba',
  'montedio-yamagata',
  'vegalta-sendai',
  'zamalek',
  'rs-berkane',
  'usm-alger',
  'pyramids-fc',
  'simba-queens',
  'asec-mimosas',
  'tp-mazembe',
  'cerro-porteno',
  'club-olimpia',
  'club-libertad',
  'club-guarani',
  'sportivo-luqueno',
  'kilmarnock',
  'motherwell',
  'st-mirren',
  'ross-county',
  'falkirk',
  'nottingham-forest',
  'everton',
  'wolves',
  'leicester-city',
  'southampton',
  'ipswich-town',
  'osasuna',
  'celta-vigo',
  'rayo-vallecano',
  'getafe',
  'udinese',
  'genoa',
  'mainz-05',
  'augsburg',
  'italy-national-team',
  'belgium-national-team',
  'croatia-national-team',
  'denmark-national-team',
  'senegal-national-team',
  'egypt-national-team',
  'seattle-sounders',
  'philadelphia-union',
  'fc-cincinnati',
  'roma-femminile',
];

// Canonical redirect map synchronized with public/_redirects so no 301-source slug is ever emitted
const CANONICAL_MATCH_SLUG_REDIRECTS = {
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

export function sanitizeTeamSlug(name) {
  return String(name || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

export function canonicalizeMatchSlug(rawSlug) {
  const cleaned = String(rawSlug || '')
    .toLowerCase()
    .replace(/^\/predict\//, '')
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/(^-|-$)/g, '');
  return CANONICAL_MATCH_SLUG_REDIRECTS[cleaned] || cleaned;
}

export function formatMatchSlug(homeTeam, awayTeam) {
  return canonicalizeMatchSlug(`${sanitizeTeamSlug(homeTeam)}-vs-${sanitizeTeamSlug(awayTeam)}`);
}

// Key Featured Match Slugs
const FEATURED_MATCH_SLUGS = [
  'arsenal-vs-chelsea',
  'liverpool-vs-manchester-city',
  'real-madrid-vs-barcelona',
  'bayern-munich-vs-borussia-dortmund',
  'inter-milan-vs-ac-milan',
  'manchester-united-vs-tottenham',
  'psg-vs-marseille',
  'gor-mahia-vs-afc-leopards',
  'simba-sc-vs-young-africans',
  'kaizer-chiefs-vs-orlando-pirates',
  'mamelodi-sundowns-vs-orlando-pirates',
  'enyimba-vs-rangers-international',
  'hearts-of-oak-vs-asante-kotoko',
  'al-ahly-vs-zamalek',
  'wydad-ac-vs-raja-casablanca',
  'tp-mazembe-vs-as-vita-club',
  'juventus-vs-napoli',
  'atletico-madrid-vs-sevilla',
  'la-galaxy-vs-lafc',
  'inter-miami-vs-new-york-red-bulls',
  'celtic-vs-rangers',
  'boca-juniors-vs-river-plate',
  'benfica-vs-sporting-cp',
  'galatasaray-vs-fenerbahce',
  'ajax-vs-feyenoord',
  'club-america-vs-chivas',
  'al-hilal-vs-al-nassr',
  'flamengo-vs-palmeiras',
];

function extractLocalActiveMatchSlugs() {
  const discovered = [];
  try {
    const mockPredsPath = path.join(ROOT_DIR, 'src', 'data', 'mockPredictions.ts');
    if (fs.existsSync(mockPredsPath)) {
      const content = fs.readFileSync(mockPredsPath, 'utf8');
      const blockRegex = /["']?home_team["']?:\s*['"]([^'"]+)['"][\s\S]*?["']?away_team["']?:\s*['"]([^'"]+)['"](?:[\s\S]*?["']?league["']?:\s*['"]([^'"]+)['"])?/g;
      let match;
      while ((match = blockRegex.exec(content)) !== null) {
        const homeTeam = match[1].trim();
        const awayTeam = match[2].trim();
        const league = (match[3] || 'Football').trim();
        const slug = formatMatchSlug(homeTeam, awayTeam);
        if (slug && slug.includes('-vs-')) {
          discovered.push({
            slug,
            homeTeam,
            awayTeam,
            league,
            lastmod: TODAY,
          });
        }
      }
    }
  } catch {
    // ignore read error
  }
  return discovered;
}

function formatPlayerProfileSlug(name) {
  return String(name || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

function extractIndexedPlayerProfiles() {
  const players = [];
  const seenSlugs = new Set();
  try {
    const elitePlayersPath = path.join(ROOT_DIR, 'src', 'data', 'elitePlayers.ts');
    if (fs.existsSync(elitePlayersPath)) {
      const content = fs.readFileSync(elitePlayersPath, 'utf8');
      const blockRegex = /id:\s*\d+[\s\S]*?name:\s*(['"])((?:(?!\1).)+)\1[\s\S]*?team:\s*(['"])((?:(?!\3).)+)\3/g;
      let match;
      while ((match = blockRegex.exec(content)) !== null) {
        const name = match[2].trim();
        const team = match[4].trim();
        const slug = formatPlayerProfileSlug(name);
        if (slug && !seenSlugs.has(slug)) {
          seenSlugs.add(slug);
          players.push({
            path: `/players/${slug}`,
            priority: 0.85,
            freq: 'daily',
            title: `${name} (${team}) xG/90 & Goalscorer Prop Simulator`,
          });
        }
      }
    }
  } catch {
    // ignore read error
  }
  return players;
}

const PLAYER_PROFILE_PAGES = extractIndexedPlayerProfiles();

export async function crawlActiveMatchSlugsFromSupabase() {
  const supabaseUrl =
    process.env.VITE_SUPABASE_URL ||
    process.env.SUPABASE_URL ||
    'https://bhgjlhgevyggkhyytulv.supabase.co';
  const supabaseKey =
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
    process.env.VITE_SUPABASE_ANON_KEY ||
    'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJoZ2psaGdldnlnZ2toeXl0dWx2Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzc2NzYzNzksImV4cCI6MjA5MzI1MjM3OX0.2Ol0F5WXfWD-T3rqeWwHQ4VCFaqKyaGXIfU3urNn5nQ';

  const crawled = [];
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 2500);

  try {
    const headers = {
      apikey: supabaseKey,
      Authorization: `Bearer ${supabaseKey}`,
      Accept: 'application/json',
    };

    const [predsRes, matchesRes] = await Promise.all([
      fetch(
        `${supabaseUrl}/rest/v1/predictions?select=home_team,away_team,league,match_date,status&order=match_date.desc&limit=200`,
        { method: 'GET', headers, signal: controller.signal }
      ).catch(() => null),
      fetch(
        `${supabaseUrl}/rest/v1/matches?select=home_team,away_team,league,match_date,kickoff_time,status&order=match_date.desc&limit=200`,
        { method: 'GET', headers, signal: controller.signal }
      ).catch(() => null),
    ]);

    if (predsRes && predsRes.ok) {
      const rows = await predsRes.json().catch(() => []);
      if (Array.isArray(rows)) {
        for (const r of rows) {
          const home = String(r?.home_team || '').trim();
          const away = String(r?.away_team || '').trim();
          const status = String(r?.status || 'active').toLowerCase();
          if (home && away && status !== 'archived' && status !== 'cancelled') {
            crawled.push({
              slug: formatMatchSlug(home, away),
              homeTeam: home,
              awayTeam: away,
              league: String(r?.league || 'Football'),
              lastmod: String(r?.match_date || TODAY).split('T')[0] || TODAY,
            });
          }
        }
      }
    }

    if (matchesRes && matchesRes.ok) {
      const rows = await matchesRes.json().catch(() => []);
      if (Array.isArray(rows)) {
        for (const r of rows) {
          const home = String(r?.home_team || '').trim();
          const away = String(r?.away_team || '').trim();
          const status = String(r?.status || 'active').toLowerCase();
          if (home && away && status !== 'archived' && status !== 'cancelled') {
            crawled.push({
              slug: formatMatchSlug(home, away),
              homeTeam: home,
              awayTeam: away,
              league: String(r?.league || 'Football'),
              lastmod: String(r?.match_date || r?.kickoff_time || TODAY).split('T')[0] || TODAY,
            });
          }
        }
      }
    }
  } catch {
    // Non-blocking fallback when offline
  } finally {
    clearTimeout(timeoutId);
  }

  // Merge Supabase crawled matches + local active fixtures + featured canonical derbies
  const mergedMap = new Map();
  for (const item of [...crawled, ...extractLocalActiveMatchSlugs()]) {
    const canonicalSlug = canonicalizeMatchSlug(item.slug);
    if (canonicalSlug && canonicalSlug.includes('-vs-') && !mergedMap.has(canonicalSlug)) {
      const [canonHomeSlug, canonAwaySlug] = canonicalSlug.split('-vs-');
      const isRedirected = canonicalSlug !== item.slug;
      const homeLabel = isRedirected
        ? canonHomeSlug.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ')
        : item.homeTeam;
      const awayLabel = isRedirected
        ? canonAwaySlug.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ')
        : item.awayTeam;
      mergedMap.set(canonicalSlug, {
        slug: canonicalSlug,
        homeTeam: homeLabel,
        awayTeam: awayLabel,
        league: item.league || 'Football',
        lastmod: item.lastmod || TODAY,
      });
    }
  }

  for (const rawFeatured of FEATURED_MATCH_SLUGS) {
    const canonicalSlug = canonicalizeMatchSlug(rawFeatured);
    if (canonicalSlug && !mergedMap.has(canonicalSlug)) {
      const [hSlug, aSlug] = canonicalSlug.split('-vs-');
      const homeLabel = (hSlug || '').split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
      const awayLabel = (aSlug || '').split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
      mergedMap.set(canonicalSlug, {
        slug: canonicalSlug,
        homeTeam: homeLabel,
        awayTeam: awayLabel,
        league: 'Global Football',
        lastmod: TODAY,
      });
    }
  }

  return Array.from(mergedMap.values());
}

function escapeXml(unsafe) {
  return String(unsafe)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function buildSitemapXml(crawledMatches = null) {
  const urlEntries = [];
  const activeMatches = Array.isArray(crawledMatches) && crawledMatches.length > 0
    ? crawledMatches
    : FEATURED_MATCH_SLUGS.map(slug => {
        const canonicalSlug = canonicalizeMatchSlug(slug);
        const [h, a] = canonicalSlug.split('-vs-');
        return {
          slug: canonicalSlug,
          homeTeam: (h || '').replace(/-/g, ' ').toUpperCase(),
          awayTeam: (a || '').replace(/-/g, ' ').toUpperCase(),
          league: 'Football',
          lastmod: TODAY,
        };
      });

  // Core & indexed player profile pages
  for (const page of [...CORE_PAGES, ...PLAYER_PROFILE_PAGES]) {
    urlEntries.push({
      loc: `${BASE_URL}${page.path}`,
      lastmod: TODAY,
      changefreq: page.freq,
      priority: page.priority.toFixed(2),
      title: page.title,
    });
  }

  // League pages
  for (const page of LEAGUE_PAGES) {
    urlEntries.push({
      loc: `${BASE_URL}${page.path}`,
      lastmod: TODAY,
      changefreq: page.freq,
      priority: page.priority.toFixed(2),
      title: page.title,
    });
  }

  // Blog posts
  for (const post of BLOG_POSTS) {
    urlEntries.push({
      loc: `${BASE_URL}/blog/${post.slug}`,
      lastmod: TODAY,
      changefreq: 'weekly',
      priority: post.priority.toFixed(2),
      title: post.title,
    });
  }

  // Blog hub
  urlEntries.push({
    loc: `${BASE_URL}/blog`,
    lastmod: TODAY,
    changefreq: 'daily',
    priority: '0.85',
    title: 'Football Betting Strategy Blog & AI Prediction Guides',
  });

  // Club Expected Goals (xG) & FDR Hubs
  for (const clubSlug of CLUB_ANALYTICS_SLUGS) {
    const clubLabel = clubSlug
      .split('-')
      .map(s => s.charAt(0).toUpperCase() + s.slice(1))
      .join(' ');
    urlEntries.push({
      loc: `${BASE_URL}/teams/${clubSlug}`,
      lastmod: TODAY,
      changefreq: 'daily',
      priority: '0.85',
      title: `${clubLabel} xG Stats, Poisson Ratings & Fixture Difficulty (FDR)`,
    });
  }

  // Match pages (Dynamically crawled from Supabase + active matchday slate)
  for (const m of activeMatches) {
    urlEntries.push({
      loc: `${BASE_URL}/predict/${m.slug}`,
      lastmod: m.lastmod || TODAY,
      changefreq: 'daily',
      priority: '0.85',
      title: `${m.homeTeam} vs ${m.awayTeam} AI Prediction, 6x6 Poisson Matrix & Match Odds`,
    });
  }

  const xmlNodes = urlEntries.map(entry => {
    return `  <url>
    <loc>${escapeXml(entry.loc)}</loc>
    <lastmod>${entry.lastmod}</lastmod>
    <changefreq>${entry.changefreq}</changefreq>
    <priority>${entry.priority}</priority>
    <xhtml:link rel="alternate" hreflang="x-default" href="${escapeXml(entry.loc)}" />
    <xhtml:link rel="alternate" hreflang="en" href="${escapeXml(entry.loc)}" />
    <image:image>
      <image:loc>${escapeXml(`${BASE_URL}/og-image.jpg`)}</image:loc>
      <image:title>${escapeXml(entry.title || 'PredictPro AI Football Analytics')}</image:title>
      <image:caption>${escapeXml(`${entry.title || 'PredictPro'} — Expected Goals (xG) & Bivariate Poisson Football Analytics`)}</image:caption>
    </image:image>
  </url>`;
  }).join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:xhtml="http://www.w3.org/1999/xhtml"
        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${xmlNodes}
</urlset>
`;
}

export function buildMatchesSitemapXml(crawledMatches = []) {
  const activeMatches = Array.isArray(crawledMatches) && crawledMatches.length > 0
    ? crawledMatches
    : FEATURED_MATCH_SLUGS.map(slug => {
        const canonicalSlug = canonicalizeMatchSlug(slug);
        const [h, a] = canonicalSlug.split('-vs-');
        return {
          slug: canonicalSlug,
          homeTeam: (h || '').replace(/-/g, ' ').toUpperCase(),
          awayTeam: (a || '').replace(/-/g, ' ').toUpperCase(),
          league: 'Football',
          lastmod: TODAY,
        };
      });

  const matchNodes = activeMatches.map(m => {
    const loc = `${BASE_URL}/predict/${m.slug}`;
    const title = `${m.homeTeam} vs ${m.awayTeam} Prediction, Expected Goals (xG) & 6x6 Score Matrix (${m.league || 'Football'})`;
    const ogImg = `${BASE_URL}/api/og?home=${encodeURIComponent(m.homeTeam)}&away=${encodeURIComponent(m.awayTeam)}&league=${encodeURIComponent(m.league || 'Football')}`;
    return `  <url>
    <loc>${escapeXml(loc)}</loc>
    <lastmod>${m.lastmod || TODAY}</lastmod>
    <changefreq>hourly</changefreq>
    <priority>0.85</priority>
    <xhtml:link rel="alternate" hreflang="x-default" href="${escapeXml(loc)}" />
    <xhtml:link rel="alternate" hreflang="en" href="${escapeXml(loc)}" />
    <image:image>
      <image:loc>${escapeXml(ogImg)}</image:loc>
      <image:title>${escapeXml(title)}</image:title>
    </image:image>
  </url>`;
  });

  const clubNodes = CLUB_ANALYTICS_SLUGS.map(clubSlug => {
    const loc = `${BASE_URL}/teams/${clubSlug}`;
    const clubLabel = clubSlug
      .split('-')
      .map(s => s.charAt(0).toUpperCase() + s.slice(1))
      .join(' ');
    const title = `${clubLabel} xG Stats, Poisson Ratings & Fixture Difficulty (FDR)`;
    return `  <url>
    <loc>${escapeXml(loc)}</loc>
    <lastmod>${TODAY}</lastmod>
    <changefreq>daily</changefreq>
    <priority>0.85</priority>
    <xhtml:link rel="alternate" hreflang="x-default" href="${escapeXml(loc)}" />
    <xhtml:link rel="alternate" hreflang="en" href="${escapeXml(loc)}" />
    <image:image>
      <image:loc>${escapeXml(`${BASE_URL}/og-image.jpg`)}</image:loc>
      <image:title>${escapeXml(title)}</image:title>
    </image:image>
  </url>`;
  });

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:xhtml="http://www.w3.org/1999/xhtml"
        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${[...matchNodes, ...clubNodes].join('\n')}
</urlset>
`;
}

export function buildYandexSitemapXml(crawledMatches = null) {
  const fullXml = buildSitemapXml(crawledMatches);
  return fullXml
    .replace(/\s*xmlns:xhtml="http:\/\/www\.w3\.org\/1999\/xhtml"/, '')
    .replace(/\s*xmlns:image="http:\/\/www\.google\.com\/schemas\/sitemap-image\/1\.1"/, '')
    .replace(/\n\s*<xhtml:link[^>]*\/>/g, '')
    .replace(/\n\s*<image:image>[\s\S]*?<\/image:image>/g, '');
}

function buildUrlsetFromEntries(entries) {
  const nodes = entries.map(entry => `  <url>
    <loc>${escapeXml(entry.loc)}</loc>
    <lastmod>${entry.lastmod}</lastmod>
    <changefreq>${entry.changefreq}</changefreq>
    <priority>${entry.priority}</priority>
    <xhtml:link rel="alternate" hreflang="x-default" href="${escapeXml(entry.loc)}" />
    <xhtml:link rel="alternate" hreflang="en" href="${escapeXml(entry.loc)}" />
  </url>`).join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${nodes}
</urlset>
`;
}

export function buildDiscoverNewsSitemapXml(crawledMatches = null) {
  const activeMatches = Array.isArray(crawledMatches) && crawledMatches.length > 0
    ? crawledMatches.slice(0, 20)
    : FEATURED_MATCH_SLUGS.slice(0, 12).map(slug => ({
        slug: canonicalizeMatchSlug(slug),
        homeTeam: slug.split('-vs-')[0].replace(/-/g, ' ').toUpperCase(),
        awayTeam: (slug.split('-vs-')[1] || '').replace(/-/g, ' ').toUpperCase(),
      }));

  const discoverEntries = [
    ...BLOG_POSTS.map(post => ({
      loc: `${BASE_URL}/blog/${post.slug}`,
      title: post.title,
      priority: post.priority.toFixed(2),
      freq: 'daily',
    })),
    {
      loc: `${BASE_URL}/today-predictions`,
      title: "Today's Football Predictions: Daily AI Match Tips, Expected Goals (xG) & Fair Odds",
      priority: '0.95',
      freq: 'hourly',
    },
    {
      loc: `${BASE_URL}/slip-generator`,
      title: 'Smart Bet Slip Generator & Universal Booking Code Converter (SportyBet, 1xBet, Bet9ja)',
      priority: '0.95',
      freq: 'daily',
    },
    ...activeMatches.map(m => ({
      loc: `${BASE_URL}/predict/${m.slug}`,
      title: `${m.homeTeam} vs ${m.awayTeam} AI Prediction, Expected Goals (xG) & Score Matrix`,
      priority: '0.85',
      freq: 'daily',
    })),
  ];

  const nodes = discoverEntries.map(entry => `  <url>
    <loc>${escapeXml(entry.loc)}</loc>
    <lastmod>${TODAY}</lastmod>
    <changefreq>${entry.freq}</changefreq>
    <priority>${entry.priority}</priority>
    <news:news>
      <news:publication>
        <news:name>PredictPro AI Football Analytics</news:name>
        <news:language>en</news:language>
      </news:publication>
      <news:publication_date>${TODAY}T08:00:00Z</news:publication_date>
      <news:title>${escapeXml(entry.title)}</news:title>
      <news:keywords>football predictions, Expected Goals xG, Poisson distribution, PredictPro, sports analytics</news:keywords>
    </news:news>
    <image:image>
      <image:loc>${escapeXml(`${BASE_URL}/og-image.jpg`)}</image:loc>
      <image:title>${escapeXml(entry.title)}</image:title>
      <image:caption>${escapeXml(`${entry.title} — PredictPro Quantitative Football Analytics`)}</image:caption>
    </image:image>
  </url>`).join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:news="http://www.google.com/schemas/sitemap-news/0.9"
        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${nodes}
</urlset>
`;
}

export function buildSitemapIndexXml() {
  const subSitemaps = [
    `${BASE_URL}/sitemap-core.xml`,
    `${BASE_URL}/sitemap-leagues.xml`,
    `${BASE_URL}/sitemap-matches.xml`,
    `${BASE_URL}/sitemap-blog.xml`,
    `${BASE_URL}/sitemap-discover-news.xml`,
    `${BASE_URL}/sitemap-yandex.xml`,
  ];
  const nodes = subSitemaps.map(loc => `  <sitemap>
    <loc>${escapeXml(loc)}</loc>
    <lastmod>${TODAY}</lastmod>
  </sitemap>`).join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${nodes}
</sitemapindex>
`;
}

async function runSitemapGenerator() {
  const crawledMatches = await crawlActiveMatchSlugsFromSupabase();

  // Write master sitemaps
  const xml = buildSitemapXml(crawledMatches);
  const yandexXml = buildYandexSitemapXml(crawledMatches);
  const discoverXml = buildDiscoverNewsSitemapXml(crawledMatches);
  const matchesXml = buildMatchesSitemapXml(crawledMatches);

  fs.writeFileSync(SITEMAP_PATH, xml, 'utf8');
  fs.writeFileSync(YANDEX_SITEMAP_PATH, yandexXml, 'utf8');
  fs.writeFileSync(path.join(ROOT_DIR, 'public', 'sitemap-discover-news.xml'), discoverXml, 'utf8');
  fs.writeFileSync(path.join(ROOT_DIR, 'public', 'sitemap-matches.xml'), matchesXml, 'utf8');

  // Write category sub-sitemaps & sitemap-index.xml
  const coreEntries = [...CORE_PAGES, ...PLAYER_PROFILE_PAGES].map(page => ({
    loc: `${BASE_URL}${page.path}`,
    lastmod: TODAY,
    changefreq: page.freq,
    priority: page.priority.toFixed(2),
  }));
  const leagueEntries = LEAGUE_PAGES.map(page => ({
    loc: `${BASE_URL}${page.path}`,
    lastmod: TODAY,
    changefreq: page.freq,
    priority: page.priority.toFixed(2),
  }));
  const blogEntries = [
    { loc: `${BASE_URL}/blog`, lastmod: TODAY, changefreq: 'daily', priority: '0.85' },
    ...BLOG_POSTS.map(post => ({
      loc: `${BASE_URL}/blog/${post.slug}`,
      lastmod: TODAY,
      changefreq: 'weekly',
      priority: post.priority.toFixed(2),
    })),
  ];

  fs.writeFileSync(path.join(ROOT_DIR, 'public', 'sitemap-core.xml'), buildUrlsetFromEntries(coreEntries), 'utf8');
  fs.writeFileSync(path.join(ROOT_DIR, 'public', 'sitemap-leagues.xml'), buildUrlsetFromEntries(leagueEntries), 'utf8');
  fs.writeFileSync(path.join(ROOT_DIR, 'public', 'sitemap-blog.xml'), buildUrlsetFromEntries(blogEntries), 'utf8');
  fs.writeFileSync(path.join(ROOT_DIR, 'public', 'sitemap-index.xml'), buildSitemapIndexXml(), 'utf8');

  const urlCount = (xml.match(/<loc>/g) || []).length;
  const matchUrlCount = (matchesXml.match(/<loc>/g) || []).length;
  console.log(`✅ [Sitemap Generator] Crawled ${crawledMatches.length} active match slugs from Supabase & matchday slate`);
  console.log(`✅ [Sitemap Generator] Published ${matchUrlCount} match/club URLs to public/sitemap-matches.xml`);
  console.log(`✅ [Sitemap Generator] Wrote ${urlCount} total indexed URLs to ${SITEMAP_PATH}, ${YANDEX_SITEMAP_PATH}, sitemap-discover-news.xml, and sitemap-index.xml`);
  console.log(`📅 Generated date: ${TODAY}`);
  console.log(`🌐 Base URL: ${BASE_URL}`);
}

await runSitemapGenerator();



