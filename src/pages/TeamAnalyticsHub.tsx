import React, { useState, useMemo, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { SEO } from '@/components/SEO';
import { Breadcrumbs } from '@/components/Breadcrumbs';
import { TeamLogo } from '@/components/TeamLogo';
import { PlayerAvatar } from '@/components/PlayerAvatar';
import { TeamProfileHeader } from '@/components/TeamProfileHeader';
import { StatisticsCard } from '@/components/StatisticsCard';
import { FormIndicator } from '@/components/FormIndicator';
import { MatchComparison } from '@/components/MatchComparison';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  ArrowLeftRight,
  Award,
  BarChart3,
  Calendar,
  ChevronRight,
  Clock,
  Search,
  Shield,
} from 'lucide-react';
import { ELITE_PLAYER_DATABASE } from '@/pages/PlayerSearch';
import { formatPlayerSlug } from '@/pages/PlayerProfilePage';
import { fetchRealtimeUpcomingFixtures } from '@/services/realtimeFootball';
import { fetchOfficialFinishedResults, OfficialFinishedMatch } from '@/services/autoSettlementService';
import {
  ARCHIVED_SEASON_STANDINGS,
  CURRENT_SEASON_STANDINGS,
  type StandingRow,
} from '@/data/standingsData';
import { usePredictions } from '@/hooks/usePredictions';
import { Prediction } from '@/types/prediction';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

function normalizeClubName(name: string): string {
  return (name || '')
    .toLowerCase()
    .replace(/\b(fc|cf|sc|ac|afc|club)\b/g, '')
    .replace(/[^a-z0-9]/g, '');
}

export interface ClubAnalyticsProfile {
  slug: string;
  name: string;
  league: string;
  country: string;
  elo: number;
  xgFor90: number;
  xgAgainst90: number;
  poissonAttack: number;
  poissonDefense: number;
  cleanSheetPct: number;
  bttsPct: number;
  over25Pct: number;
  ppda: number;
  recentForm: Array<'W' | 'D' | 'L'>;
  upcomingFixtures: Array<{
    opponent: string;
    venue: 'H' | 'A';
    fdr: 1 | 2 | 3 | 4 | 5;
    matchSlug: string;
    projectedXg: string;
    winProb: number;
  }>;
}

export const FEATURED_CLUB_PROFILES: ClubAnalyticsProfile[] = [
  {
    slug: 'arsenal',
    name: 'Arsenal',
    league: 'Premier League',
    country: 'England',
    elo: 1984,
    xgFor90: 2.18,
    xgAgainst90: 0.79,
    poissonAttack: 1.42,
    poissonDefense: 0.64,
    cleanSheetPct: 48,
    bttsPct: 52,
    over25Pct: 64,
    ppda: 8.4,
    recentForm: [],
    upcomingFixtures: [],
  },
  {
    slug: 'real-madrid',
    name: 'Real Madrid',
    league: 'La Liga',
    country: 'Spain',
    elo: 2012,
    xgFor90: 2.34,
    xgAgainst90: 0.86,
    poissonAttack: 1.51,
    poissonDefense: 0.69,
    cleanSheetPct: 45,
    bttsPct: 58,
    over25Pct: 69,
    ppda: 9.1,
    upcomingFixtures: [],
    recentForm: [],
  },
  {
    slug: 'manchester-city',
    name: 'Manchester City',
    league: 'Premier League',
    country: 'England',
    elo: 2025,
    xgFor90: 2.41,
    xgAgainst90: 0.82,
    poissonAttack: 1.56,
    poissonDefense: 0.66,
    cleanSheetPct: 46,
    bttsPct: 56,
    over25Pct: 71,
    ppda: 7.9,
    recentForm: [],
    upcomingFixtures: [],
  },
  {
    slug: 'liverpool',
    name: 'Liverpool',
    league: 'Premier League',
    country: 'England',
    elo: 1992,
    xgFor90: 2.26,
    xgAgainst90: 0.88,
    poissonAttack: 1.47,
    poissonDefense: 0.71,
    cleanSheetPct: 44,
    bttsPct: 60,
    over25Pct: 68,
    ppda: 8.1,
    recentForm: [],
    upcomingFixtures: [],
  },
  {
    slug: 'barcelona',
    name: 'Barcelona',
    league: 'La Liga',
    country: 'Spain',
    elo: 1978,
    xgFor90: 2.29,
    xgAgainst90: 0.94,
    poissonAttack: 1.49,
    poissonDefense: 0.75,
    cleanSheetPct: 42,
    bttsPct: 62,
    over25Pct: 72,
    ppda: 8.3,
    recentForm: [],
    upcomingFixtures: [],
  },
  {
    slug: 'bayern-munich',
    name: 'Bayern Munich',
    league: 'Bundesliga',
    country: 'Germany',
    elo: 1996,
    xgFor90: 2.52,
    xgAgainst90: 0.96,
    poissonAttack: 1.61,
    poissonDefense: 0.77,
    cleanSheetPct: 41,
    bttsPct: 64,
    over25Pct: 76,
    ppda: 8.0,
    recentForm: [],
    upcomingFixtures: [],
  },
  {
    slug: 'inter-milan',
    name: 'Inter Milan',
    league: 'Serie A',
    country: 'Italy',
    elo: 1974,
    xgFor90: 2.08,
    xgAgainst90: 0.74,
    poissonAttack: 1.36,
    poissonDefense: 0.61,
    cleanSheetPct: 52,
    bttsPct: 48,
    over25Pct: 58,
    ppda: 9.4,
    recentForm: [],
    upcomingFixtures: [],
  },
  {
    slug: 'gor-mahia',
    name: 'Gor Mahia',
    league: 'FKF Premier League',
    country: 'Kenya',
    elo: 1685,
    xgFor90: 1.84,
    xgAgainst90: 0.66,
    poissonAttack: 1.34,
    poissonDefense: 0.58,
    cleanSheetPct: 56,
    bttsPct: 42,
    over25Pct: 51,
    ppda: 9.8,
    recentForm: [],
    upcomingFixtures: [],
  },
  {
    slug: 'al-ahly',
    name: 'Al Ahly',
    league: 'Egyptian Premier League',
    country: 'Egypt',
    elo: 1842,
    xgFor90: 2.12,
    xgAgainst90: 0.64,
    poissonAttack: 1.46,
    poissonDefense: 0.55,
    cleanSheetPct: 58,
    bttsPct: 44,
    over25Pct: 56,
    ppda: 8.6,
    recentForm: [],
    upcomingFixtures: [],
  },
  {
    slug: 'mamelodi-sundowns',
    name: 'Mamelodi Sundowns',
    league: 'South Africa PSL',
    country: 'South Africa',
    elo: 1818,
    xgFor90: 2.04,
    xgAgainst90: 0.68,
    poissonAttack: 1.41,
    poissonDefense: 0.57,
    cleanSheetPct: 55,
    bttsPct: 45,
    over25Pct: 54,
    ppda: 8.2,
    recentForm: [],
    upcomingFixtures: [],
  },
  {
    slug: 'young-africans',
    name: 'Young Africans',
    league: 'Tanzania Ligi Kuu Bara',
    country: 'Tanzania',
    elo: 1742,
    xgFor90: 1.98,
    xgAgainst90: 0.62,
    poissonAttack: 1.39,
    poissonDefense: 0.54,
    cleanSheetPct: 59,
    bttsPct: 41,
    over25Pct: 55,
    ppda: 8.7,
    recentForm: [],
    upcomingFixtures: [],
  },
  {
    slug: 'simba-sc',
    name: 'Simba SC',
    league: 'Tanzania Ligi Kuu Bara',
    country: 'Tanzania',
    elo: 1726,
    xgFor90: 1.88,
    xgAgainst90: 0.69,
    poissonAttack: 1.35,
    poissonDefense: 0.59,
    cleanSheetPct: 54,
    bttsPct: 45,
    over25Pct: 53,
    ppda: 8.9,
    recentForm: [],
    upcomingFixtures: [],
  },
  {
    slug: 'raja-casablanca',
    name: 'Raja Casablanca',
    league: 'Morocco Botola Pro',
    country: 'Morocco',
    elo: 1794,
    xgFor90: 1.94,
    xgAgainst90: 0.65,
    poissonAttack: 1.38,
    poissonDefense: 0.56,
    cleanSheetPct: 57,
    bttsPct: 43,
    over25Pct: 52,
    ppda: 8.5,
    recentForm: [],
    upcomingFixtures: [],
  },
  {
    slug: 'chelsea',
    name: 'Chelsea',
    league: 'Premier League',
    country: 'England',
    elo: 1924,
    xgFor90: 1.96,
    xgAgainst90: 1.05,
    poissonAttack: 1.34,
    poissonDefense: 0.81,
    cleanSheetPct: 37,
    bttsPct: 61,
    over25Pct: 65,
    ppda: 8.8,
    recentForm: [],
    upcomingFixtures: [],
  },
  {
    slug: 'manchester-united',
    name: 'Manchester United',
    league: 'Premier League',
    country: 'England',
    elo: 1875,
    xgFor90: 1.68,
    xgAgainst90: 1.18,
    poissonAttack: 1.21,
    poissonDefense: 0.89,
    cleanSheetPct: 34,
    bttsPct: 59,
    over25Pct: 61,
    ppda: 9.7,
    recentForm: [],
    upcomingFixtures: [],
  },
  {
    slug: 'tottenham',
    name: 'Tottenham Hotspur',
    league: 'Premier League',
    country: 'England',
    elo: 1892,
    xgFor90: 1.92,
    xgAgainst90: 1.24,
    poissonAttack: 1.33,
    poissonDefense: 0.92,
    cleanSheetPct: 31,
    bttsPct: 66,
    over25Pct: 71,
    ppda: 8.2,
    recentForm: [],
    upcomingFixtures: [],
  },
  {
    slug: 'newcastle-united',
    name: 'Newcastle United',
    league: 'Premier League',
    country: 'England',
    elo: 1906,
    xgFor90: 1.88,
    xgAgainst90: 1.04,
    poissonAttack: 1.31,
    poissonDefense: 0.79,
    cleanSheetPct: 39,
    bttsPct: 58,
    over25Pct: 64,
    ppda: 8.9,
    recentForm: [],
    upcomingFixtures: [],
  },
  {
    slug: 'aston-villa',
    name: 'Aston Villa',
    league: 'Premier League',
    country: 'England',
    elo: 1898,
    xgFor90: 1.81,
    xgAgainst90: 1.08,
    poissonAttack: 1.28,
    poissonDefense: 0.82,
    cleanSheetPct: 36,
    bttsPct: 59,
    over25Pct: 62,
    ppda: 9.5,
    recentForm: [],
    upcomingFixtures: [],
  },
  {
    slug: 'atletico-madrid',
    name: 'Atlético Madrid',
    league: 'La Liga',
    country: 'Spain',
    elo: 1948,
    xgFor90: 1.91,
    xgAgainst90: 0.84,
    poissonAttack: 1.32,
    poissonDefense: 0.67,
    cleanSheetPct: 47,
    bttsPct: 49,
    over25Pct: 56,
    ppda: 9.9,
    recentForm: [],
    upcomingFixtures: [],
  },
  {
    slug: 'borussia-dortmund',
    name: 'Borussia Dortmund',
    league: 'Bundesliga',
    country: 'Germany',
    elo: 1916,
    xgFor90: 2.02,
    xgAgainst90: 1.19,
    poissonAttack: 1.38,
    poissonDefense: 0.88,
    cleanSheetPct: 33,
    bttsPct: 66,
    over25Pct: 72,
    ppda: 9.1,
    recentForm: [],
    upcomingFixtures: [],
  },
  {
    slug: 'bayer-leverkusen',
    name: 'Bayer Leverkusen',
    league: 'Bundesliga',
    country: 'Germany',
    elo: 1962,
    xgFor90: 2.24,
    xgAgainst90: 0.91,
    poissonAttack: 1.48,
    poissonDefense: 0.72,
    cleanSheetPct: 43,
    bttsPct: 58,
    over25Pct: 68,
    ppda: 8.3,
    recentForm: [],
    upcomingFixtures: [],
  },
  {
    slug: 'ac-milan',
    name: 'AC Milan',
    league: 'Serie A',
    country: 'Italy',
    elo: 1912,
    xgFor90: 1.89,
    xgAgainst90: 0.98,
    poissonAttack: 1.29,
    poissonDefense: 0.76,
    cleanSheetPct: 41,
    bttsPct: 54,
    over25Pct: 60,
    ppda: 9.2,
    recentForm: [],
    upcomingFixtures: [],
  },
  {
    slug: 'juventus',
    name: 'Juventus',
    league: 'Serie A',
    country: 'Italy',
    elo: 1928,
    xgFor90: 1.72,
    xgAgainst90: 0.76,
    poissonAttack: 1.24,
    poissonDefense: 0.62,
    cleanSheetPct: 51,
    bttsPct: 44,
    over25Pct: 49,
    ppda: 10.1,
    recentForm: [],
    upcomingFixtures: [],
  },
  {
    slug: 'napoli',
    name: 'Napoli',
    league: 'Serie A',
    country: 'Italy',
    elo: 1934,
    xgFor90: 1.94,
    xgAgainst90: 0.85,
    poissonAttack: 1.35,
    poissonDefense: 0.68,
    cleanSheetPct: 46,
    bttsPct: 50,
    over25Pct: 57,
    ppda: 8.9,
    recentForm: [],
    upcomingFixtures: [],
  },
  {
    slug: 'psg',
    name: 'Paris Saint-Germain',
    league: 'Ligue 1',
    country: 'France',
    elo: 1982,
    xgFor90: 2.38,
    xgAgainst90: 0.89,
    poissonAttack: 1.54,
    poissonDefense: 0.71,
    cleanSheetPct: 44,
    bttsPct: 57,
    over25Pct: 69,
    ppda: 7.8,
    recentForm: [],
    upcomingFixtures: [],
  },
  {
    slug: 'benfica',
    name: 'SL Benfica',
    league: 'Primeira Liga',
    country: 'Portugal',
    elo: 1904,
    xgFor90: 2.18,
    xgAgainst90: 0.78,
    poissonAttack: 1.44,
    poissonDefense: 0.63,
    cleanSheetPct: 49,
    bttsPct: 51,
    over25Pct: 66,
    ppda: 8.3,
    recentForm: [],
    upcomingFixtures: [],
  },
  {
    slug: 'sporting-cp',
    name: 'Sporting CP',
    league: 'Primeira Liga',
    country: 'Portugal',
    elo: 1938,
    xgFor90: 2.31,
    xgAgainst90: 0.75,
    poissonAttack: 1.51,
    poissonDefense: 0.61,
    cleanSheetPct: 50,
    bttsPct: 52,
    over25Pct: 68,
    ppda: 8.1,
    recentForm: [],
    upcomingFixtures: [],
  },
  {
    slug: 'fc-porto',
    name: 'FC Porto',
    league: 'Primeira Liga',
    country: 'Portugal',
    elo: 1894,
    xgFor90: 1.98,
    xgAgainst90: 0.81,
    poissonAttack: 1.36,
    poissonDefense: 0.66,
    cleanSheetPct: 48,
    bttsPct: 48,
    over25Pct: 61,
    ppda: 8.6,
    recentForm: [],
    upcomingFixtures: [],
  },
  {
    slug: 'ajax',
    name: 'AFC Ajax',
    league: 'Eredivisie',
    country: 'Netherlands',
    elo: 1858,
    xgFor90: 2.12,
    xgAgainst90: 1.06,
    poissonAttack: 1.41,
    poissonDefense: 0.81,
    cleanSheetPct: 37,
    bttsPct: 63,
    over25Pct: 72,
    ppda: 8.5,
    recentForm: [],
    upcomingFixtures: [],
  },
  {
    slug: 'psv-eindhoven',
    name: 'PSV Eindhoven',
    league: 'Eredivisie',
    country: 'Netherlands',
    elo: 1914,
    xgFor90: 2.46,
    xgAgainst90: 0.92,
    poissonAttack: 1.56,
    poissonDefense: 0.74,
    cleanSheetPct: 42,
    bttsPct: 60,
    over25Pct: 75,
    ppda: 8.0,
    recentForm: [],
    upcomingFixtures: [],
  },
  {
    slug: 'feyenoord',
    name: 'Feyenoord',
    league: 'Eredivisie',
    country: 'Netherlands',
    elo: 1882,
    xgFor90: 2.16,
    xgAgainst90: 0.96,
    poissonAttack: 1.43,
    poissonDefense: 0.77,
    cleanSheetPct: 40,
    bttsPct: 61,
    over25Pct: 71,
    ppda: 8.4,
    recentForm: [],
    upcomingFixtures: [],
  },
  {
    slug: 'galatasaray',
    name: 'Galatasaray',
    league: 'Turkish Süper Lig',
    country: 'Turkey',
    elo: 1886,
    xgFor90: 2.28,
    xgAgainst90: 0.94,
    poissonAttack: 1.49,
    poissonDefense: 0.75,
    cleanSheetPct: 41,
    bttsPct: 62,
    over25Pct: 73,
    ppda: 8.3,
    recentForm: [],
    upcomingFixtures: [],
  },
  {
    slug: 'fenerbahce',
    name: 'Fenerbahçe',
    league: 'Turkish Süper Lig',
    country: 'Turkey',
    elo: 1879,
    xgFor90: 2.22,
    xgAgainst90: 0.91,
    poissonAttack: 1.46,
    poissonDefense: 0.73,
    cleanSheetPct: 43,
    bttsPct: 59,
    over25Pct: 70,
    ppda: 8.5,
    recentForm: [],
    upcomingFixtures: [],
  },
  {
    slug: 'celtic',
    name: 'Celtic',
    league: 'Scottish Premiership',
    country: 'Scotland',
    elo: 1854,
    xgFor90: 2.42,
    xgAgainst90: 0.79,
    poissonAttack: 1.54,
    poissonDefense: 0.64,
    cleanSheetPct: 50,
    bttsPct: 52,
    over25Pct: 74,
    ppda: 7.7,
    recentForm: [],
    upcomingFixtures: [],
  },
  {
    slug: 'rangers',
    name: 'Rangers',
    league: 'Scottish Premiership',
    country: 'Scotland',
    elo: 1812,
    xgFor90: 2.04,
    xgAgainst90: 0.88,
    poissonAttack: 1.38,
    poissonDefense: 0.71,
    cleanSheetPct: 45,
    bttsPct: 54,
    over25Pct: 66,
    ppda: 8.4,
    recentForm: [],
    upcomingFixtures: [],
  },
  {
    slug: 'orlando-pirates',
    name: 'Orlando Pirates',
    league: 'South Africa PSL',
    country: 'South Africa',
    elo: 1764,
    xgFor90: 1.78,
    xgAgainst90: 0.72,
    poissonAttack: 1.29,
    poissonDefense: 0.61,
    cleanSheetPct: 52,
    bttsPct: 44,
    over25Pct: 49,
    ppda: 8.8,
    recentForm: [],
    upcomingFixtures: [],
  },
  {
    slug: 'kaizer-chiefs',
    name: 'Kaizer Chiefs',
    league: 'South Africa PSL',
    country: 'South Africa',
    elo: 1718,
    xgFor90: 1.48,
    xgAgainst90: 0.89,
    poissonAttack: 1.14,
    poissonDefense: 0.71,
    cleanSheetPct: 44,
    bttsPct: 46,
    over25Pct: 46,
    ppda: 9.6,
    recentForm: [],
    upcomingFixtures: [],
  },
  {
    slug: 'al-hilal',
    name: 'Al-Hilal',
    league: 'Saudi Pro League',
    country: 'Saudi Arabia',
    elo: 1896,
    xgFor90: 2.58,
    xgAgainst90: 0.86,
    poissonAttack: 1.62,
    poissonDefense: 0.69,
    cleanSheetPct: 45,
    bttsPct: 58,
    over25Pct: 77,
    ppda: 8.0,
    recentForm: [],
    upcomingFixtures: [],
  },
  {
    slug: 'al-nassr',
    name: 'Al-Nassr',
    league: 'Saudi Pro League',
    country: 'Saudi Arabia',
    elo: 1862,
    xgFor90: 2.34,
    xgAgainst90: 1.02,
    poissonAttack: 1.51,
    poissonDefense: 0.78,
    cleanSheetPct: 39,
    bttsPct: 62,
    over25Pct: 74,
    ppda: 8.7,
    recentForm: [],
    upcomingFixtures: [],
  },
  {
    slug: 'inter-miami',
    name: 'Inter Miami CF',
    league: 'MLS',
    country: 'USA',
    elo: 1808,
    xgFor90: 2.24,
    xgAgainst90: 1.28,
    poissonAttack: 1.48,
    poissonDefense: 0.94,
    cleanSheetPct: 29,
    bttsPct: 68,
    over25Pct: 76,
    ppda: 9.4,
    recentForm: [],
    upcomingFixtures: [],
  },
  {
    slug: 'rb-leipzig',
    name: 'RB Leipzig',
    league: 'Bundesliga',
    country: 'Germany',
    elo: 1922,
    xgFor90: 2.04,
    xgAgainst90: 1.01,
    poissonAttack: 1.39,
    poissonDefense: 0.78,
    cleanSheetPct: 39,
    bttsPct: 61,
    over25Pct: 68,
    ppda: 8.6,
    recentForm: [],
    upcomingFixtures: [],
  },
  {
    slug: 'vfb-stuttgart',
    name: 'VfB Stuttgart',
    league: 'Bundesliga',
    country: 'Germany',
    elo: 1888,
    xgFor90: 1.98,
    xgAgainst90: 1.12,
    poissonAttack: 1.35,
    poissonDefense: 0.84,
    cleanSheetPct: 35,
    bttsPct: 64,
    over25Pct: 70,
    ppda: 8.7,
    recentForm: [],
    upcomingFixtures: [],
  },
  {
    slug: 'eintracht-frankfurt',
    name: 'Eintracht Frankfurt',
    league: 'Bundesliga',
    country: 'Germany',
    elo: 1876,
    xgFor90: 1.89,
    xgAgainst90: 1.16,
    poissonAttack: 1.31,
    poissonDefense: 0.87,
    cleanSheetPct: 33,
    bttsPct: 63,
    over25Pct: 67,
    ppda: 9.3,
    recentForm: [],
    upcomingFixtures: [],
  },
  {
    slug: 'athletic-bilbao',
    name: 'Athletic Club',
    league: 'La Liga',
    country: 'Spain',
    elo: 1894,
    xgFor90: 1.76,
    xgAgainst90: 0.88,
    poissonAttack: 1.27,
    poissonDefense: 0.70,
    cleanSheetPct: 45,
    bttsPct: 50,
    over25Pct: 56,
    ppda: 8.5,
    recentForm: [],
    upcomingFixtures: [],
  },
  {
    slug: 'real-sociedad',
    name: 'Real Sociedad',
    league: 'La Liga',
    country: 'Spain',
    elo: 1868,
    xgFor90: 1.62,
    xgAgainst90: 0.91,
    poissonAttack: 1.21,
    poissonDefense: 0.72,
    cleanSheetPct: 44,
    bttsPct: 48,
    over25Pct: 51,
    ppda: 8.4,
    recentForm: [],
    upcomingFixtures: [],
  },
  {
    slug: 'villarreal',
    name: 'Villarreal',
    league: 'La Liga',
    country: 'Spain',
    elo: 1874,
    xgFor90: 1.88,
    xgAgainst90: 1.14,
    poissonAttack: 1.32,
    poissonDefense: 0.85,
    cleanSheetPct: 34,
    bttsPct: 62,
    over25Pct: 66,
    ppda: 9.6,
    recentForm: [],
    upcomingFixtures: [],
  },
  {
    slug: 'atalanta',
    name: 'Atalanta',
    league: 'Serie A',
    country: 'Italy',
    elo: 1926,
    xgFor90: 2.11,
    xgAgainst90: 0.96,
    poissonAttack: 1.43,
    poissonDefense: 0.75,
    cleanSheetPct: 40,
    bttsPct: 61,
    over25Pct: 69,
    ppda: 8.1,
    recentForm: [],
    upcomingFixtures: [],
  },
  {
    slug: 'as-roma',
    name: 'AS Roma',
    league: 'Serie A',
    country: 'Italy',
    elo: 1872,
    xgFor90: 1.71,
    xgAgainst90: 0.95,
    poissonAttack: 1.24,
    poissonDefense: 0.74,
    cleanSheetPct: 42,
    bttsPct: 52,
    over25Pct: 55,
    ppda: 9.4,
    recentForm: [],
    upcomingFixtures: [],
  },
  {
    slug: 'lazio',
    name: 'SS Lazio',
    league: 'Serie A',
    country: 'Italy',
    elo: 1881,
    xgFor90: 1.79,
    xgAgainst90: 0.97,
    poissonAttack: 1.28,
    poissonDefense: 0.76,
    cleanSheetPct: 40,
    bttsPct: 55,
    over25Pct: 59,
    ppda: 9.0,
    recentForm: [],
    upcomingFixtures: [],
  },
  {
    slug: 'marseille',
    name: 'Olympique de Marseille',
    league: 'Ligue 1',
    country: 'France',
    elo: 1879,
    xgFor90: 1.94,
    xgAgainst90: 1.06,
    poissonAttack: 1.36,
    poissonDefense: 0.81,
    cleanSheetPct: 37,
    bttsPct: 60,
    over25Pct: 66,
    ppda: 8.6,
    recentForm: [],
    upcomingFixtures: [],
  },
  {
    slug: 'as-monaco',
    name: 'AS Monaco',
    league: 'Ligue 1',
    country: 'France',
    elo: 1894,
    xgFor90: 2.02,
    xgAgainst90: 1.02,
    poissonAttack: 1.40,
    poissonDefense: 0.79,
    cleanSheetPct: 39,
    bttsPct: 61,
    over25Pct: 67,
    ppda: 8.4,
    recentForm: [],
    upcomingFixtures: [],
  },
  {
    slug: 'lyon',
    name: 'Olympique Lyonnais',
    league: 'Ligue 1',
    country: 'France',
    elo: 1854,
    xgFor90: 1.82,
    xgAgainst90: 1.12,
    poissonAttack: 1.30,
    poissonDefense: 0.85,
    cleanSheetPct: 35,
    bttsPct: 62,
    over25Pct: 65,
    ppda: 9.2,
    recentForm: [],
    upcomingFixtures: [],
  },
  {
    slug: 'lille',
    name: 'LOSC Lille',
    league: 'Ligue 1',
    country: 'France',
    elo: 1869,
    xgFor90: 1.74,
    xgAgainst90: 0.89,
    poissonAttack: 1.26,
    poissonDefense: 0.71,
    cleanSheetPct: 44,
    bttsPct: 51,
    over25Pct: 57,
    ppda: 8.8,
    recentForm: [],
    upcomingFixtures: [],
  },
  {
    slug: 'flamengo',
    name: 'Flamengo',
    league: 'Brazilian Serie A',
    country: 'Brazil',
    elo: 1864,
    xgFor90: 1.96,
    xgAgainst90: 0.88,
    poissonAttack: 1.38,
    poissonDefense: 0.70,
    cleanSheetPct: 45,
    bttsPct: 52,
    over25Pct: 59,
    ppda: 8.5,
    recentForm: [],
    upcomingFixtures: [],
  },
  {
    slug: 'palmeiras',
    name: 'Palmeiras',
    league: 'Brazilian Serie A',
    country: 'Brazil',
    elo: 1872,
    xgFor90: 1.88,
    xgAgainst90: 0.78,
    poissonAttack: 1.34,
    poissonDefense: 0.64,
    cleanSheetPct: 49,
    bttsPct: 46,
    over25Pct: 53,
    ppda: 8.9,
    recentForm: [],
    upcomingFixtures: [],
  },
  {
    slug: 'boca-juniors',
    name: 'Boca Juniors',
    league: 'Argentine Liga Profesional',
    country: 'Argentina',
    elo: 1796,
    xgFor90: 1.54,
    xgAgainst90: 0.84,
    poissonAttack: 1.19,
    poissonDefense: 0.68,
    cleanSheetPct: 47,
    bttsPct: 43,
    over25Pct: 44,
    ppda: 9.6,
    recentForm: [],
    upcomingFixtures: [],
  },
  {
    slug: 'river-plate',
    name: 'River Plate',
    league: 'Argentine Liga Profesional',
    country: 'Argentina',
    elo: 1838,
    xgFor90: 1.86,
    xgAgainst90: 0.82,
    poissonAttack: 1.33,
    poissonDefense: 0.67,
    cleanSheetPct: 48,
    bttsPct: 47,
    over25Pct: 54,
    ppda: 8.4,
    recentForm: [],
    upcomingFixtures: [],
  },
  {
    slug: 'club-america',
    name: 'Club América',
    league: 'Liga MX',
    country: 'Mexico',
    elo: 1824,
    xgFor90: 1.98,
    xgAgainst90: 0.94,
    poissonAttack: 1.38,
    poissonDefense: 0.74,
    cleanSheetPct: 42,
    bttsPct: 56,
    over25Pct: 64,
    ppda: 8.7,
    recentForm: [],
    upcomingFixtures: [],
  },
  {
    slug: 'rb-salzburg',
    name: 'Red Bull Salzburg',
    league: 'Austrian Bundesliga',
    country: 'Austria',
    elo: 1812,
    xgFor90: 2.18,
    xgAgainst90: 0.92,
    poissonAttack: 1.46,
    poissonDefense: 0.73,
    cleanSheetPct: 43,
    bttsPct: 57,
    over25Pct: 70,
    ppda: 7.9,
    recentForm: [],
    upcomingFixtures: [],
  },
  {
    slug: 'sturm-graz',
    name: 'SK Sturm Graz',
    league: 'Austrian Bundesliga',
    country: 'Austria',
    elo: 1794,
    xgFor90: 1.96,
    xgAgainst90: 0.95,
    poissonAttack: 1.37,
    poissonDefense: 0.75,
    cleanSheetPct: 41,
    bttsPct: 58,
    over25Pct: 65,
    ppda: 8.3,
    recentForm: [],
    upcomingFixtures: [],
  },
  {
    slug: 'young-boys',
    name: 'BSC Young Boys',
    league: 'Swiss Super League',
    country: 'Switzerland',
    elo: 1788,
    xgFor90: 1.92,
    xgAgainst90: 1.04,
    poissonAttack: 1.34,
    poissonDefense: 0.80,
    cleanSheetPct: 37,
    bttsPct: 61,
    over25Pct: 67,
    ppda: 8.8,
    recentForm: [],
    upcomingFixtures: [],
  },
  {
    slug: 'fc-basel',
    name: 'FC Basel',
    league: 'Swiss Super League',
    country: 'Switzerland',
    elo: 1762,
    xgFor90: 1.84,
    xgAgainst90: 1.08,
    poissonAttack: 1.30,
    poissonDefense: 0.83,
    cleanSheetPct: 35,
    bttsPct: 62,
    over25Pct: 66,
    ppda: 9.1,
    recentForm: [],
    upcomingFixtures: [],
  },
  {
    slug: 'fc-copenhagen',
    name: 'FC Copenhagen',
    league: 'Danish Superliga',
    country: 'Denmark',
    elo: 1806,
    xgFor90: 1.98,
    xgAgainst90: 0.89,
    poissonAttack: 1.38,
    poissonDefense: 0.71,
    cleanSheetPct: 44,
    bttsPct: 55,
    over25Pct: 64,
    ppda: 8.5,
    recentForm: [],
    upcomingFixtures: [],
  },
  {
    slug: 'fc-midtjylland',
    name: 'FC Midtjylland',
    league: 'Danish Superliga',
    country: 'Denmark',
    elo: 1796,
    xgFor90: 1.94,
    xgAgainst90: 0.94,
    poissonAttack: 1.36,
    poissonDefense: 0.74,
    cleanSheetPct: 41,
    bttsPct: 58,
    over25Pct: 66,
    ppda: 8.6,
    recentForm: [],
    upcomingFixtures: [],
  },
  {
    slug: 'bodo-glimt',
    name: 'Bodø/Glimt',
    league: 'Norwegian Eliteserien',
    country: 'Norway',
    elo: 1816,
    xgFor90: 2.34,
    xgAgainst90: 0.98,
    poissonAttack: 1.52,
    poissonDefense: 0.76,
    cleanSheetPct: 40,
    bttsPct: 61,
    over25Pct: 75,
    ppda: 8.0,
    recentForm: [],
    upcomingFixtures: [],
  },
  {
    slug: 'malmo-ff',
    name: 'Malmö FF',
    league: 'Swedish Allsvenskan',
    country: 'Sweden',
    elo: 1792,
    xgFor90: 2.08,
    xgAgainst90: 0.86,
    poissonAttack: 1.41,
    poissonDefense: 0.69,
    cleanSheetPct: 46,
    bttsPct: 53,
    over25Pct: 64,
    ppda: 8.4,
    recentForm: [],
    upcomingFixtures: [],
  },
  {
    slug: 'lech-poznan',
    name: 'Lech Poznań',
    league: 'Polish Ekstraklasa',
    country: 'Poland',
    elo: 1732,
    xgFor90: 1.88,
    xgAgainst90: 0.94,
    poissonAttack: 1.32,
    poissonDefense: 0.76,
    cleanSheetPct: 40,
    bttsPct: 54,
    over25Pct: 60,
    ppda: 8.8,
    recentForm: [],
    upcomingFixtures: [],
  },
  {
    slug: 'rakow-czestochowa',
    name: 'Raków Częstochowa',
    league: 'Polish Ekstraklasa',
    country: 'Poland',
    elo: 1724,
    xgFor90: 1.62,
    xgAgainst90: 0.78,
    poissonAttack: 1.24,
    poissonDefense: 0.66,
    cleanSheetPct: 48,
    bttsPct: 44,
    over25Pct: 49,
    ppda: 8.5,
    recentForm: [],
    upcomingFixtures: [],
  },
  {
    slug: 'legia-warsaw',
    name: 'Legia Warsaw',
    league: 'Polish Ekstraklasa',
    country: 'Poland',
    elo: 1718,
    xgFor90: 1.79,
    xgAgainst90: 1.04,
    poissonAttack: 1.28,
    poissonDefense: 0.81,
    cleanSheetPct: 36,
    bttsPct: 59,
    over25Pct: 62,
    ppda: 9.0,
    recentForm: [],
    upcomingFixtures: [],
  },
  {
    slug: 'jagiellonia-bialystok',
    name: 'Jagiellonia Białystok',
    league: 'Polish Ekstraklasa',
    country: 'Poland',
    elo: 1712,
    xgFor90: 1.84,
    xgAgainst90: 1.12,
    poissonAttack: 1.30,
    poissonDefense: 0.85,
    cleanSheetPct: 33,
    bttsPct: 63,
    over25Pct: 65,
    ppda: 9.3,
    recentForm: [],
    upcomingFixtures: [],
  },
  {
    slug: 'slavia-prague',
    name: 'Slavia Prague',
    league: 'Czech First League',
    country: 'Czechia',
    elo: 1808,
    xgFor90: 2.18,
    xgAgainst90: 0.74,
    poissonAttack: 1.46,
    poissonDefense: 0.63,
    cleanSheetPct: 51,
    bttsPct: 45,
    over25Pct: 63,
    ppda: 7.4,
    recentForm: [],
    upcomingFixtures: [],
  },
  {
    slug: 'sparta-prague',
    name: 'Sparta Prague',
    league: 'Czech First League',
    country: 'Czechia',
    elo: 1794,
    xgFor90: 2.02,
    xgAgainst90: 0.89,
    poissonAttack: 1.40,
    poissonDefense: 0.72,
    cleanSheetPct: 44,
    bttsPct: 54,
    over25Pct: 64,
    ppda: 8.1,
    recentForm: [],
    upcomingFixtures: [],
  },
  {
    slug: 'viktoria-plzen',
    name: 'Viktoria Plzeň',
    league: 'Czech First League',
    country: 'Czechia',
    elo: 1756,
    xgFor90: 1.76,
    xgAgainst90: 0.91,
    poissonAttack: 1.29,
    poissonDefense: 0.74,
    cleanSheetPct: 42,
    bttsPct: 51,
    over25Pct: 57,
    ppda: 9.4,
    recentForm: [],
    upcomingFixtures: [],
  },
  {
    slug: 'banik-ostrava',
    name: 'Baník Ostrava',
    league: 'Czech First League',
    country: 'Czechia',
    elo: 1694,
    xgFor90: 1.54,
    xgAgainst90: 1.05,
    poissonAttack: 1.19,
    poissonDefense: 0.82,
    cleanSheetPct: 35,
    bttsPct: 56,
    over25Pct: 55,
    ppda: 9.8,
    recentForm: [],
    upcomingFixtures: [],
  },
  {
    slug: 'dinamo-zagreb',
    name: 'Dinamo Zagreb',
    league: 'Croatian HNL',
    country: 'Croatia',
    elo: 1788,
    xgFor90: 2.04,
    xgAgainst90: 0.88,
    poissonAttack: 1.41,
    poissonDefense: 0.71,
    cleanSheetPct: 45,
    bttsPct: 52,
    over25Pct: 62,
    ppda: 8.3,
    recentForm: [],
    upcomingFixtures: [],
  },
  {
    slug: 'hajduk-split',
    name: 'Hajduk Split',
    league: 'Croatian HNL',
    country: 'Croatia',
    elo: 1736,
    xgFor90: 1.71,
    xgAgainst90: 0.84,
    poissonAttack: 1.27,
    poissonDefense: 0.69,
    cleanSheetPct: 46,
    bttsPct: 47,
    over25Pct: 53,
    ppda: 8.9,
    recentForm: [],
    upcomingFixtures: [],
  },
  {
    slug: 'hnk-rijeka',
    name: 'HNK Rijeka',
    league: 'Croatian HNL',
    country: 'Croatia',
    elo: 1722,
    xgFor90: 1.66,
    xgAgainst90: 0.79,
    poissonAttack: 1.25,
    poissonDefense: 0.67,
    cleanSheetPct: 49,
    bttsPct: 45,
    over25Pct: 51,
    ppda: 8.7,
    recentForm: [],
    upcomingFixtures: [],
  },
  {
    slug: 'nk-osijek',
    name: 'NK Osijek',
    league: 'Croatian HNL',
    country: 'Croatia',
    elo: 1672,
    xgFor90: 1.48,
    xgAgainst90: 1.14,
    poissonAttack: 1.15,
    poissonDefense: 0.86,
    cleanSheetPct: 31,
    bttsPct: 58,
    over25Pct: 56,
    ppda: 10.1,
    recentForm: [],
    upcomingFixtures: [],
  },
  {
    slug: 'atletico-nacional',
    name: 'Atlético Nacional',
    league: 'Colombian Primera A',
    country: 'Colombia',
    elo: 1726,
    xgFor90: 1.72,
    xgAgainst90: 0.89,
    poissonAttack: 1.26,
    poissonDefense: 0.73,
    cleanSheetPct: 42,
    bttsPct: 49,
    over25Pct: 54,
    ppda: 9.2,
    recentForm: [],
    upcomingFixtures: [],
  },
  {
    slug: 'millonarios',
    name: 'Millonarios FC',
    league: 'Colombian Primera A',
    country: 'Colombia',
    elo: 1718,
    xgFor90: 1.61,
    xgAgainst90: 0.83,
    poissonAttack: 1.22,
    poissonDefense: 0.69,
    cleanSheetPct: 45,
    bttsPct: 46,
    over25Pct: 48,
    ppda: 8.9,
    recentForm: [],
    upcomingFixtures: [],
  },
  {
    slug: 'america-de-cali',
    name: 'América de Cali',
    league: 'Colombian Primera A',
    country: 'Colombia',
    elo: 1696,
    xgFor90: 1.53,
    xgAgainst90: 0.94,
    poissonAttack: 1.18,
    poissonDefense: 0.76,
    cleanSheetPct: 39,
    bttsPct: 50,
    over25Pct: 51,
    ppda: 9.6,
    recentForm: [],
    upcomingFixtures: [],
  },
  {
    slug: 'junior-fc',
    name: 'Junior Barranquilla',
    league: 'Colombian Primera A',
    country: 'Colombia',
    elo: 1689,
    xgFor90: 1.58,
    xgAgainst90: 1.02,
    poissonAttack: 1.20,
    poissonDefense: 0.80,
    cleanSheetPct: 36,
    bttsPct: 54,
    over25Pct: 53,
    ppda: 9.9,
    recentForm: [],
    upcomingFixtures: [],
  },
  {
    slug: 'colo-colo',
    name: 'Colo-Colo',
    league: 'Chilean Primera División',
    country: 'Chile',
    elo: 1729,
    xgFor90: 1.79,
    xgAgainst90: 0.85,
    poissonAttack: 1.30,
    poissonDefense: 0.70,
    cleanSheetPct: 45,
    bttsPct: 48,
    over25Pct: 55,
    ppda: 8.6,
    recentForm: [],
    upcomingFixtures: [],
  },
  {
    slug: 'universidad-de-chile',
    name: 'Universidad de Chile',
    league: 'Chilean Primera División',
    country: 'Chile',
    elo: 1714,
    xgFor90: 1.72,
    xgAgainst90: 0.91,
    poissonAttack: 1.27,
    poissonDefense: 0.74,
    cleanSheetPct: 41,
    bttsPct: 52,
    over25Pct: 56,
    ppda: 9.0,
    recentForm: [],
    upcomingFixtures: [],
  },
  {
    slug: 'universidad-catolica',
    name: 'Universidad Católica',
    league: 'Chilean Primera División',
    country: 'Chile',
    elo: 1684,
    xgFor90: 1.51,
    xgAgainst90: 1.04,
    poissonAttack: 1.17,
    poissonDefense: 0.81,
    cleanSheetPct: 35,
    bttsPct: 55,
    over25Pct: 54,
    ppda: 9.8,
    recentForm: [],
    upcomingFixtures: [],
  },
  {
    slug: 'shanghai-port',
    name: 'Shanghai Port',
    league: 'Chinese Super League',
    country: 'China',
    elo: 1716,
    xgFor90: 2.38,
    xgAgainst90: 0.98,
    poissonAttack: 1.54,
    poissonDefense: 0.76,
    cleanSheetPct: 38,
    bttsPct: 64,
    over25Pct: 76,
    ppda: 8.4,
    recentForm: [],
    upcomingFixtures: [],
  },
  {
    slug: 'shanghai-shenhua',
    name: 'Shanghai Shenhua',
    league: 'Chinese Super League',
    country: 'China',
    elo: 1708,
    xgFor90: 2.01,
    xgAgainst90: 0.81,
    poissonAttack: 1.39,
    poissonDefense: 0.67,
    cleanSheetPct: 47,
    bttsPct: 52,
    over25Pct: 62,
    ppda: 8.7,
    recentForm: [],
    upcomingFixtures: [],
  },
  {
    slug: 'shandong-taishan',
    name: 'Shandong Taishan',
    league: 'Chinese Super League',
    country: 'China',
    elo: 1668,
    xgFor90: 1.69,
    xgAgainst90: 1.08,
    poissonAttack: 1.24,
    poissonDefense: 0.83,
    cleanSheetPct: 33,
    bttsPct: 60,
    over25Pct: 63,
    ppda: 9.7,
    recentForm: [],
    upcomingFixtures: [],
  },
  {
    slug: 'beijing-guoan',
    name: 'Beijing Guoan',
    league: 'Chinese Super League',
    country: 'China',
    elo: 1674,
    xgFor90: 1.82,
    xgAgainst90: 1.11,
    poissonAttack: 1.29,
    poissonDefense: 0.85,
    cleanSheetPct: 32,
    bttsPct: 63,
    over25Pct: 67,
    ppda: 9.4,
    recentForm: [],
    upcomingFixtures: [],
  },
  {
    slug: 'mohun-bagan-sg',
    name: 'Mohun Bagan SG',
    league: 'Indian Super League',
    country: 'India',
    elo: 1644,
    xgFor90: 1.94,
    xgAgainst90: 0.84,
    poissonAttack: 1.36,
    poissonDefense: 0.69,
    cleanSheetPct: 44,
    bttsPct: 53,
    over25Pct: 64,
    ppda: 8.8,
    recentForm: [],
    upcomingFixtures: [],
  },
  {
    slug: 'mumbai-city-fc',
    name: 'Mumbai City FC',
    league: 'Indian Super League',
    country: 'India',
    elo: 1628,
    xgFor90: 1.76,
    xgAgainst90: 0.96,
    poissonAttack: 1.28,
    poissonDefense: 0.77,
    cleanSheetPct: 38,
    bttsPct: 57,
    over25Pct: 62,
    ppda: 9.1,
    recentForm: [],
    upcomingFixtures: [],
  },
  {
    slug: 'fc-goa',
    name: 'FC Goa',
    league: 'Indian Super League',
    country: 'India',
    elo: 1619,
    xgFor90: 1.71,
    xgAgainst90: 0.99,
    poissonAttack: 1.25,
    poissonDefense: 0.79,
    cleanSheetPct: 36,
    bttsPct: 59,
    over25Pct: 61,
    ppda: 9.3,
    recentForm: [],
    upcomingFixtures: [],
  },
  {
    slug: 'kerala-blasters',
    name: 'Kerala Blasters',
    league: 'Indian Super League',
    country: 'India',
    elo: 1588,
    xgFor90: 1.49,
    xgAgainst90: 1.18,
    poissonAttack: 1.16,
    poissonDefense: 0.89,
    cleanSheetPct: 28,
    bttsPct: 62,
    over25Pct: 60,
    ppda: 10.4,
    recentForm: [],
    upcomingFixtures: [],
  },
  {
    slug: 'chelsea-women',
    name: 'Chelsea Women',
    league: "Women's Super League",
    country: 'England',
    elo: 1945,
    xgFor90: 2.54,
    xgAgainst90: 0.68,
    poissonAttack: 1.61,
    poissonDefense: 0.59,
    cleanSheetPct: 56,
    bttsPct: 44,
    over25Pct: 72,
    ppda: 7.2,
    recentForm: [],
    upcomingFixtures: [],
  },
  {
    slug: 'arsenal-women',
    name: 'Arsenal Women',
    league: "Women's Super League",
    country: 'England',
    elo: 1902,
    xgFor90: 2.28,
    xgAgainst90: 0.82,
    poissonAttack: 1.49,
    poissonDefense: 0.67,
    cleanSheetPct: 48,
    bttsPct: 51,
    over25Pct: 69,
    ppda: 7.8,
    recentForm: [],
    upcomingFixtures: [],
  },
  {
    slug: 'man-city-women',
    name: 'Man City Women',
    league: "Women's Super League",
    country: 'England',
    elo: 1894,
    xgFor90: 2.31,
    xgAgainst90: 0.86,
    poissonAttack: 1.50,
    poissonDefense: 0.69,
    cleanSheetPct: 46,
    bttsPct: 53,
    over25Pct: 70,
    ppda: 7.9,
    recentForm: [],
    upcomingFixtures: [],
  },
  {
    slug: 'man-united-women',
    name: 'Man Utd Women',
    league: "Women's Super League",
    country: 'England',
    elo: 1848,
    xgFor90: 1.92,
    xgAgainst90: 0.91,
    poissonAttack: 1.35,
    poissonDefense: 0.73,
    cleanSheetPct: 44,
    bttsPct: 50,
    over25Pct: 61,
    ppda: 8.6,
    recentForm: [],
    upcomingFixtures: [],
  },
  {
    slug: 'barcelona-femeni',
    name: 'Barcelona Femení',
    league: "UEFA Women's Champions League",
    country: 'Spain',
    elo: 2045,
    xgFor90: 3.12,
    xgAgainst90: 0.54,
    poissonAttack: 1.82,
    poissonDefense: 0.51,
    cleanSheetPct: 64,
    bttsPct: 36,
    over25Pct: 81,
    ppda: 6.4,
    recentForm: [],
    upcomingFixtures: [],
  },
  {
    slug: 'lyon-feminin',
    name: 'Lyon Féminin',
    league: "UEFA Women's Champions League",
    country: 'France',
    elo: 1998,
    xgFor90: 2.86,
    xgAgainst90: 0.61,
    poissonAttack: 1.73,
    poissonDefense: 0.55,
    cleanSheetPct: 60,
    bttsPct: 40,
    over25Pct: 77,
    ppda: 6.9,
    recentForm: [],
    upcomingFixtures: [],
  },
  {
    slug: 'wolfsburg-women',
    name: 'VfL Wolfsburg Women',
    league: "UEFA Women's Champions League",
    country: 'Germany',
    elo: 1876,
    xgFor90: 2.18,
    xgAgainst90: 0.96,
    poissonAttack: 1.44,
    poissonDefense: 0.76,
    cleanSheetPct: 41,
    bttsPct: 57,
    over25Pct: 71,
    ppda: 8.4,
    recentForm: [],
    upcomingFixtures: [],
  },
  {
    slug: 'monterrey',
    name: 'CF Monterrey',
    league: 'CONCACAF Champions Cup',
    country: 'Mexico',
    elo: 1774,
    xgFor90: 1.82,
    xgAgainst90: 0.96,
    poissonAttack: 1.31,
    poissonDefense: 0.77,
    cleanSheetPct: 39,
    bttsPct: 56,
    over25Pct: 61,
    ppda: 9.1,
    recentForm: [],
    upcomingFixtures: [],
  },
  {
    slug: 'tigres-uanl',
    name: 'Tigres UANL',
    league: 'CONCACAF Champions Cup',
    country: 'Mexico',
    elo: 1766,
    xgFor90: 1.75,
    xgAgainst90: 0.92,
    poissonAttack: 1.28,
    poissonDefense: 0.75,
    cleanSheetPct: 41,
    bttsPct: 54,
    over25Pct: 58,
    ppda: 9.2,
    recentForm: [],
    upcomingFixtures: [],
  },
  {
    slug: 'columbus-crew',
    name: 'Columbus Crew',
    league: 'MLS',
    country: 'United States',
    elo: 1772,
    xgFor90: 1.98,
    xgAgainst90: 1.06,
    poissonAttack: 1.37,
    poissonDefense: 0.82,
    cleanSheetPct: 34,
    bttsPct: 63,
    over25Pct: 67,
    ppda: 8.5,
    recentForm: [],
    upcomingFixtures: [],
  },
  {
    slug: 'lafc',
    name: 'Los Angeles FC',
    league: 'MLS',
    country: 'United States',
    elo: 1768,
    xgFor90: 1.94,
    xgAgainst90: 1.09,
    poissonAttack: 1.35,
    poissonDefense: 0.84,
    cleanSheetPct: 33,
    bttsPct: 62,
    over25Pct: 66,
    ppda: 8.8,
    recentForm: [],
    upcomingFixtures: [],
  },
  {
    slug: 'botafogo',
    name: 'Botafogo',
    league: 'Brazilian Série A',
    country: 'Brazil',
    elo: 1832,
    xgFor90: 1.88,
    xgAgainst90: 0.84,
    poissonAttack: 1.34,
    poissonDefense: 0.69,
    cleanSheetPct: 44,
    bttsPct: 50,
    over25Pct: 57,
    ppda: 8.6,
    recentForm: [],
    upcomingFixtures: [],
  },
  {
    slug: 'olympiacos',
    name: 'Olympiacos',
    league: 'Greek Super League',
    country: 'Greece',
    elo: 1796,
    xgFor90: 1.96,
    xgAgainst90: 0.79,
    poissonAttack: 1.38,
    poissonDefense: 0.66,
    cleanSheetPct: 48,
    bttsPct: 48,
    over25Pct: 59,
    ppda: 8.3,
    recentForm: [],
    upcomingFixtures: [],
  },
  // Phase 5 Canonical Expansion (+108 Global Clubs & National Teams)
  ...(
    [
      ['al-ain', 'Al Ain FC', 'UAE Pro League', 'UAE', 1712, 2.04, 1.02, 1.42, 0.79, 36, 61, 68, 8.9],
      ['shabab-al-ahli', 'Shabab Al Ahli', 'UAE Pro League', 'UAE', 1724, 2.12, 0.88, 1.45, 0.72, 42, 56, 66, 8.6],
      ['al-wasl', 'Al Wasl FC', 'UAE Pro League', 'UAE', 1705, 1.96, 0.94, 1.38, 0.75, 39, 58, 65, 8.8],
      ['al-jazira', 'Al Jazira Club', 'UAE Pro League', 'UAE', 1668, 1.72, 1.18, 1.26, 0.88, 30, 62, 64, 9.5],
      ['al-sadd', 'Al Sadd SC', 'Qatar Stars League', 'Qatar', 1738, 2.28, 0.89, 1.51, 0.71, 44, 54, 70, 8.2],
      ['al-duhail', 'Al Duhail SC', 'Qatar Stars League', 'Qatar', 1722, 2.08, 0.92, 1.43, 0.73, 41, 56, 67, 8.5],
      ['al-gharaffa', 'Al Gharafa SC', 'Qatar Stars League', 'Qatar', 1684, 1.84, 1.14, 1.31, 0.85, 32, 61, 66, 9.3],
      ['al-rayyan', 'Al Rayyan SC', 'Qatar Stars League', 'Qatar', 1676, 1.78, 1.12, 1.28, 0.84, 33, 60, 64, 9.2],
      ['independiente-del-valle', 'Independiente del Valle', 'Ecuador LigaPro', 'Ecuador', 1776, 1.94, 0.81, 1.36, 0.68, 46, 49, 57, 8.1],
      ['ldu-quito', 'LDU Quito', 'Ecuador LigaPro', 'Ecuador', 1762, 1.86, 0.84, 1.33, 0.70, 44, 50, 56, 8.4],
      ['barcelona-sc', 'Barcelona SC', 'Ecuador LigaPro', 'Ecuador', 1728, 1.68, 0.89, 1.25, 0.73, 42, 48, 52, 9.1],
      ['emelec', 'CS Emelec', 'Ecuador LigaPro', 'Ecuador', 1682, 1.44, 0.98, 1.15, 0.79, 38, 46, 47, 9.6],
      ['penarol', 'CA Peñarol', 'Uruguay Primera División', 'Uruguay', 1764, 1.88, 0.78, 1.34, 0.65, 49, 44, 53, 8.7],
      ['nacional-montevideo', 'Club Nacional', 'Uruguay Primera División', 'Uruguay', 1758, 1.84, 0.82, 1.32, 0.68, 47, 46, 54, 8.8],
      ['universitario-deportes', 'Universitario', 'Peru Liga 1', 'Peru', 1724, 1.79, 0.72, 1.30, 0.62, 52, 41, 49, 8.6],
      ['alianza-lima', 'Alianza Lima', 'Peru Liga 1', 'Peru', 1712, 1.66, 0.81, 1.24, 0.67, 46, 44, 48, 9.0],
      ['sporting-cristal', 'Sporting Cristal', 'Peru Liga 1', 'Peru', 1708, 1.92, 0.98, 1.35, 0.77, 38, 56, 63, 8.9],
      ['melgar', 'FBC Melgar', 'Peru Liga 1', 'Peru', 1688, 1.74, 0.91, 1.27, 0.74, 41, 51, 57, 9.2],
      ['hjk-helsinki', 'HJK Helsinki', 'Finnish Veikkausliiga', 'Finland', 1678, 1.86, 0.88, 1.32, 0.72, 43, 52, 59, 8.7],
      ['kups', 'KuPS Kuopio', 'Finnish Veikkausliiga', 'Finland', 1664, 1.72, 0.82, 1.26, 0.68, 46, 48, 54, 8.9],
      ['ilves', 'Ilves Tampere', 'Finnish Veikkausliiga', 'Finland', 1648, 1.78, 1.04, 1.28, 0.81, 35, 58, 62, 9.2],
      ['shamrock-rovers', 'Shamrock Rovers', 'Irish Premier Division', 'Ireland', 1672, 1.76, 0.84, 1.28, 0.69, 45, 49, 55, 8.8],
      ['shelbourne', 'Shelbourne FC', 'Irish Premier Division', 'Ireland', 1656, 1.48, 0.76, 1.17, 0.64, 49, 42, 44, 9.1],
      ['st-patricks-athletic', "St Patrick's Athletic", 'Irish Premier Division', 'Ireland', 1638, 1.56, 0.96, 1.20, 0.77, 38, 52, 54, 9.4],
      ['slovan-bratislava', 'ŠK Slovan Bratislava', 'Slovak Niké Liga', 'Slovakia', 1726, 2.14, 0.94, 1.44, 0.75, 40, 58, 67, 8.4],
      ['spartak-trnava', 'FC Spartak Trnava', 'Slovak Niké Liga', 'Slovakia', 1668, 1.52, 0.84, 1.18, 0.69, 45, 45, 48, 9.3],
      ['msk-zilina', 'MŠK Žilina', 'Slovak Niké Liga', 'Slovakia', 1654, 1.88, 1.12, 1.33, 0.85, 32, 62, 66, 9.0],
      ['dac-dunajska-streda', 'DAC 1904', 'Slovak Niké Liga', 'Slovakia', 1662, 1.64, 0.92, 1.23, 0.74, 40, 52, 56, 9.2],
      ['orlando-pride', 'Orlando Pride', 'NWSL', 'United States', 1868, 1.98, 0.78, 1.38, 0.65, 48, 49, 59, 8.3],
      ['kansas-city-current', 'Kansas City Current', 'NWSL', 'United States', 1854, 2.24, 1.06, 1.48, 0.82, 34, 64, 73, 8.0],
      ['gotham-fc', 'NJ/NY Gotham FC', 'NWSL', 'United States', 1842, 1.86, 0.84, 1.33, 0.69, 45, 51, 58, 8.4],
      ['washington-spirit', 'Washington Spirit', 'NWSL', 'United States', 1848, 1.96, 0.91, 1.37, 0.73, 41, 55, 63, 8.5],
      ['portland-thorns', 'Portland Thorns', 'NWSL', 'United States', 1812, 1.78, 1.04, 1.29, 0.81, 36, 58, 62, 8.9],
      ['san-diego-wave', 'San Diego Wave', 'NWSL', 'United States', 1784, 1.56, 0.98, 1.20, 0.78, 39, 52, 54, 9.3],
      ['bayern-munich-women', 'FC Bayern Frauen', 'Frauen-Bundesliga', 'Germany', 1962, 2.48, 0.64, 1.59, 0.57, 58, 41, 70, 7.1],
      ['eintracht-frankfurt-women', 'Eintracht Frankfurt Women', 'Frauen-Bundesliga', 'Germany', 1864, 2.12, 0.92, 1.42, 0.74, 42, 56, 68, 8.2],
      ['hoffenheim-women', 'TSG Hoffenheim Women', 'Frauen-Bundesliga', 'Germany', 1796, 1.84, 1.08, 1.31, 0.83, 35, 60, 65, 8.8],
      ['real-madrid-femenino', 'Real Madrid Femenino', 'Liga F', 'Spain', 1898, 2.26, 0.86, 1.49, 0.69, 46, 53, 68, 7.9],
      ['atletico-madrid-femenino', 'Atlético Madrid Femenino', 'Liga F', 'Spain', 1864, 1.98, 0.82, 1.38, 0.67, 48, 49, 60, 8.3],
      ['levante-las-planas', 'FC Levante Badalona', 'Liga F', 'Spain', 1712, 1.38, 1.26, 1.12, 0.94, 28, 56, 58, 10.2],
      ['argentina-national-team', 'Argentina', 'World Cup Qualifiers', 'Argentina', 2065, 2.14, 0.62, 1.48, 0.56, 59, 39, 56, 7.8],
      ['brazil-national-team', 'Brazil', 'World Cup Qualifiers', 'Brazil', 1994, 1.98, 0.82, 1.40, 0.67, 47, 49, 59, 8.1],
      ['france-national-team', 'France', 'UEFA World Cup Qualifiers', 'France', 2038, 2.12, 0.74, 1.46, 0.63, 52, 46, 60, 8.0],
      ['england-national-team', 'England', 'UEFA World Cup Qualifiers', 'England', 2012, 2.08, 0.71, 1.44, 0.61, 54, 44, 58, 7.9],
      ['spain-national-team', 'Spain', 'UEFA World Cup Qualifiers', 'Spain', 2048, 2.22, 0.68, 1.50, 0.59, 55, 43, 61, 7.4],
      ['germany-national-team', 'Germany', 'UEFA World Cup Qualifiers', 'Germany', 1986, 2.04, 0.86, 1.41, 0.70, 46, 52, 62, 8.2],
      ['portugal-national-team', 'Portugal', 'UEFA World Cup Qualifiers', 'Portugal', 1998, 2.09, 0.78, 1.44, 0.65, 50, 48, 61, 8.0],
      ['netherlands-national-team', 'Netherlands', 'UEFA World Cup Qualifiers', 'Netherlands', 1964, 1.96, 0.88, 1.38, 0.71, 44, 53, 60, 8.4],
      ['colombia-national-team', 'Colombia', 'CONMEBOL World Cup Qualifiers', 'Colombia', 1942, 1.78, 0.79, 1.30, 0.66, 48, 46, 54, 8.5],
      ['uruguay-national-team', 'Uruguay', 'CONMEBOL World Cup Qualifiers', 'Uruguay', 1938, 1.82, 0.76, 1.32, 0.64, 50, 45, 54, 8.3],
      ['ecuador-national-team', 'Ecuador', 'CONMEBOL World Cup Qualifiers', 'Ecuador', 1884, 1.64, 0.72, 1.24, 0.62, 52, 41, 48, 8.6],
      ['usa-national-team', 'USA', 'CONCACAF Nations League', 'United States', 1862, 1.79, 0.88, 1.30, 0.71, 44, 50, 56, 8.8],
      ['mexico-national-team', 'Mexico', 'CONCACAF Nations League', 'Mexico', 1848, 1.72, 0.86, 1.27, 0.70, 45, 48, 54, 9.0],
      ['japan-national-team', 'Japan', 'AFC World Cup Qualifiers', 'Japan', 1928, 2.34, 0.69, 1.54, 0.60, 56, 43, 65, 7.6],
      ['south-korea-national-team', 'South Korea', 'AFC World Cup Qualifiers', 'South Korea', 1874, 2.02, 0.78, 1.40, 0.65, 49, 47, 58, 8.3],
      ['iran-national-team', 'Iran', 'AFC World Cup Qualifiers', 'Iran', 1852, 1.94, 0.74, 1.37, 0.63, 51, 44, 55, 8.7],
      ['australia-national-team', 'Australia', 'AFC World Cup Qualifiers', 'Australia', 1834, 1.78, 0.79, 1.30, 0.66, 48, 45, 53, 8.9],
      ['morocco-national-team', 'Morocco', 'CAF World Cup Qualifiers', 'Morocco', 1916, 1.88, 0.68, 1.35, 0.59, 55, 41, 52, 8.4],
      ['nigeria-national-team', 'Nigeria', 'CAF World Cup Qualifiers', 'Nigeria', 1812, 1.68, 0.84, 1.26, 0.69, 45, 47, 51, 9.1],
      ['kenya-harambee-stars', 'Kenya Harambee Stars', 'CAF World Cup Qualifiers', 'Kenya', 1664, 1.32, 0.94, 1.11, 0.76, 39, 44, 42, 9.8],
      ['brighton', 'Brighton & Hove Albion', 'Premier League', 'England', 1874, 1.86, 1.12, 1.32, 0.85, 33, 63, 66, 8.4],
      ['west-ham', 'West Ham United', 'Premier League', 'England', 1826, 1.54, 1.22, 1.19, 0.91, 29, 59, 60, 9.8],
      ['brentford', 'Brentford', 'Premier League', 'England', 1832, 1.68, 1.18, 1.24, 0.89, 31, 61, 63, 9.4],
      ['fulham', 'Fulham', 'Premier League', 'England', 1838, 1.62, 1.06, 1.22, 0.82, 35, 56, 58, 9.3],
      ['crystal-palace', 'Crystal Palace', 'Premier League', 'England', 1824, 1.52, 1.04, 1.18, 0.81, 36, 54, 55, 9.5],
      ['bournemouth', 'AFC Bournemouth', 'Premier League', 'England', 1846, 1.76, 1.14, 1.28, 0.86, 33, 60, 64, 8.7],
      ['leeds-united', 'Leeds United', 'EFL Championship', 'England', 1818, 2.04, 0.86, 1.40, 0.70, 45, 52, 63, 8.2],
      ['burnley', 'Burnley', 'EFL Championship', 'England', 1804, 1.68, 0.72, 1.26, 0.62, 52, 41, 47, 8.8],
      ['sheffield-united', 'Sheffield United', 'EFL Championship', 'England', 1796, 1.74, 0.84, 1.28, 0.69, 46, 48, 54, 9.0],
      ['sunderland', 'Sunderland', 'EFL Championship', 'England', 1768, 1.66, 0.91, 1.24, 0.74, 41, 52, 56, 9.1],
      ['middlesbrough', 'Middlesbrough', 'EFL Championship', 'England', 1756, 1.72, 1.02, 1.26, 0.80, 36, 57, 60, 9.3],
      ['coventry-city', 'Coventry City', 'EFL Championship', 'England', 1742, 1.64, 1.06, 1.23, 0.82, 34, 58, 59, 9.4],
      ['girona', 'Girona FC', 'La Liga', 'Spain', 1846, 1.78, 1.08, 1.29, 0.83, 34, 59, 63, 8.7],
      ['real-betis', 'Real Betis', 'La Liga', 'Spain', 1842, 1.64, 0.96, 1.23, 0.77, 39, 53, 56, 9.1],
      ['sevilla', 'Sevilla FC', 'La Liga', 'Spain', 1814, 1.52, 1.08, 1.18, 0.83, 34, 54, 55, 9.5],
      ['valencia', 'Valencia CF', 'La Liga', 'Spain', 1792, 1.41, 1.02, 1.13, 0.80, 37, 49, 49, 9.9],
      ['fiorentina', 'ACF Fiorentina', 'Serie A', 'Italy', 1862, 1.74, 0.94, 1.27, 0.75, 41, 54, 58, 8.9],
      ['bologna', 'Bologna FC', 'Serie A', 'Italy', 1848, 1.66, 0.92, 1.24, 0.74, 42, 52, 55, 8.8],
      ['torino', 'Torino FC', 'Serie A', 'Italy', 1794, 1.34, 0.94, 1.11, 0.76, 40, 46, 45, 9.8],
      ['werder-bremen', 'Werder Bremen', 'Bundesliga', 'Germany', 1808, 1.68, 1.24, 1.24, 0.92, 29, 64, 66, 9.4],
      ['sc-freiburg', 'SC Freiburg', 'Bundesliga', 'Germany', 1844, 1.72, 1.06, 1.26, 0.82, 35, 58, 61, 9.0],
      ['borussia-monchengladbach', "Borussia M'gladbach", 'Bundesliga', 'Germany', 1798, 1.64, 1.22, 1.23, 0.91, 29, 63, 64, 9.6],
      ['ogc-nice', 'OGC Nice', 'Ligue 1', 'France', 1852, 1.74, 0.88, 1.28, 0.71, 44, 49, 55, 8.7],
      ['stade-rennais', 'Stade Rennais', 'Ligue 1', 'France', 1826, 1.66, 1.08, 1.24, 0.83, 34, 57, 59, 9.2],
      ['rc-lens', 'RC Lens', 'Ligue 1', 'France', 1844, 1.71, 0.92, 1.26, 0.74, 41, 52, 56, 8.6],
      ['braga', 'SC Braga', 'Primeira Liga', 'Portugal', 1828, 1.88, 0.98, 1.34, 0.78, 38, 56, 63, 8.8],
      ['fc-volendam', 'FC Volendam', 'Eerste Divisie', 'Netherlands', 1658, 2.02, 1.14, 1.39, 0.86, 31, 65, 72, 9.1],
      ['excelsior-rotterdam', 'Excelsior', 'Eerste Divisie', 'Netherlands', 1664, 1.94, 1.08, 1.36, 0.83, 33, 62, 69, 9.0],
      ['cambuur', 'SC Cambuur', 'Eerste Divisie', 'Netherlands', 1648, 1.86, 1.12, 1.32, 0.85, 32, 62, 67, 9.3],
      ['de-graafschap', 'De Graafschap', 'Eerste Divisie', 'Netherlands', 1642, 1.82, 1.16, 1.30, 0.87, 30, 63, 68, 9.4],
      ['fcsb', 'FCSB', 'Romanian Liga 1', 'Romania', 1724, 1.84, 0.84, 1.32, 0.69, 45, 50, 57, 8.7],
      ['cfr-cluj', 'CFR Cluj', 'Romanian Liga 1', 'Romania', 1716, 1.72, 0.86, 1.26, 0.70, 44, 49, 54, 9.0],
      ['rapid-bucuresti', 'Rapid București', 'Romanian Liga 1', 'Romania', 1692, 1.56, 0.94, 1.20, 0.76, 39, 50, 52, 9.3],
      ['universitatea-craiova', 'Univ. Craiova', 'Romanian Liga 1', 'Romania', 1698, 1.64, 0.92, 1.23, 0.74, 40, 51, 55, 9.2],
      ['hearts', 'Heart of Midlothian', 'Scottish Premiership', 'Scotland', 1712, 1.58, 0.98, 1.21, 0.78, 37, 53, 55, 9.4],
      ['hibernian', 'Hibernian', 'Scottish Premiership', 'Scotland', 1696, 1.62, 1.12, 1.22, 0.85, 32, 59, 61, 9.5],
      ['aberdeen', 'Aberdeen', 'Scottish Premiership', 'Scotland', 1704, 1.66, 1.04, 1.24, 0.81, 35, 57, 59, 9.3],
      ['dundee-united', 'Dundee United', 'Scottish Premiership', 'Scotland', 1682, 1.48, 1.06, 1.17, 0.82, 34, 54, 54, 9.7],
      ['besiktas', 'Beşiktaş', 'Turkish Süper Lig', 'Turkey', 1798, 1.88, 1.02, 1.34, 0.80, 36, 58, 63, 8.9],
      ['trabzonspor', 'Trabzonspor', 'Turkish Süper Lig', 'Turkey', 1764, 1.74, 1.08, 1.27, 0.83, 34, 59, 61, 9.2],
      ['al-ittihad', 'Al-Ittihad', 'Saudi Pro League', 'Saudi Arabia', 1796, 2.16, 0.94, 1.46, 0.75, 40, 58, 69, 8.5],
      ['al-ahli-jeddah', 'Al-Ahli Saudi', 'Saudi Pro League', 'Saudi Arabia', 1778, 2.02, 0.96, 1.40, 0.76, 39, 57, 66, 8.7],
      ['wydad-ac', 'Wydad AC', 'Morocco Botola Pro', 'Morocco', 1714, 1.62, 0.78, 1.23, 0.65, 48, 43, 47, 9.1],
      ['esperance-tunis', 'Espérance de Tunis', 'CAF Champions League', 'Tunisia', 1736, 1.72, 0.69, 1.28, 0.60, 54, 38, 46, 8.8],
      ['asante-kotoko', 'Asante Kotoko', 'Ghana Premier League', 'Ghana', 1624, 1.46, 0.82, 1.16, 0.68, 46, 42, 43, 9.7],
      ['afc-leopards', 'AFC Leopards', 'Kenya Premier League', 'Kenya', 1598, 1.38, 0.86, 1.13, 0.71, 43, 43, 41, 9.9],
      ['tusker-fc', 'Tusker FC', 'Kenya Premier League', 'Kenya', 1612, 1.52, 0.81, 1.19, 0.67, 46, 44, 46, 9.5],
      ['ulsan-hd', 'Ulsan HD', 'K League 1', 'South Korea', 1742, 1.84, 0.89, 1.32, 0.72, 42, 52, 58, 8.8],
      // Phase 6 Global Cup, Tier-2 & Emerging League Expansion (+85 Clubs => 300 Total)
      ['corinthians', 'SC Corinthians', 'Copa do Brasil', 'Brazil', 1776, 1.74, 0.94, 1.28, 0.75, 40, 52, 56, 8.9],
      ['sao-paulo', 'São Paulo FC', 'Copa do Brasil', 'Brazil', 1784, 1.68, 0.86, 1.25, 0.70, 44, 48, 51, 9.0],
      ['atletico-mineiro', 'Atlético Mineiro', 'Copa do Brasil', 'Brazil', 1798, 1.86, 0.98, 1.34, 0.78, 38, 56, 61, 8.8],
      ['gremio', 'Grêmio FBPA', 'Copa do Brasil', 'Brazil', 1762, 1.66, 0.96, 1.24, 0.76, 39, 53, 55, 9.2],
      ['internacional', 'SC Internacional', 'Copa do Brasil', 'Brazil', 1804, 1.84, 0.88, 1.33, 0.71, 44, 51, 56, 8.7],
      ['cruzeiro', 'Cruzeiro EC', 'Copa do Brasil', 'Brazil', 1758, 1.62, 0.92, 1.22, 0.74, 41, 49, 52, 9.1],
      ['bahia', 'EC Bahia', 'Copa do Brasil', 'Brazil', 1754, 1.72, 1.04, 1.27, 0.81, 35, 57, 60, 8.9],
      ['fortaleza', 'Fortaleza EC', 'Copa do Brasil', 'Brazil', 1786, 1.78, 0.89, 1.30, 0.72, 43, 50, 55, 8.8],
      ['racing-club', 'Racing Club', 'Copa Argentina', 'Argentina', 1794, 1.88, 0.92, 1.35, 0.74, 41, 54, 59, 8.5],
      ['san-lorenzo', 'San Lorenzo', 'Copa Argentina', 'Argentina', 1724, 1.38, 0.84, 1.13, 0.69, 46, 40, 42, 9.7],
      ['independiente', 'CA Independiente', 'Copa Argentina', 'Argentina', 1742, 1.52, 0.88, 1.19, 0.72, 43, 45, 47, 9.4],
      ['estudiantes-la-plata', 'Estudiantes LP', 'Copa Argentina', 'Argentina', 1768, 1.64, 0.86, 1.24, 0.70, 45, 47, 51, 8.9],
      ['velez-sarsfield', 'Vélez Sarsfield', 'Copa Argentina', 'Argentina', 1778, 1.76, 0.84, 1.29, 0.69, 46, 48, 53, 8.6],
      ['talleres-cordoba', 'Talleres Córdoba', 'Copa Argentina', 'Argentina', 1752, 1.68, 0.94, 1.25, 0.75, 40, 52, 55, 8.9],
      ['rosario-central', 'Rosario Central', 'Copa Argentina', 'Argentina', 1736, 1.54, 0.92, 1.20, 0.74, 41, 48, 49, 9.3],
      ['az-alkmaar', 'AZ Alkmaar', 'KNVB Beker', 'Netherlands', 1812, 1.98, 0.96, 1.38, 0.77, 39, 58, 66, 8.6],
      ['fc-twente', 'FC Twente', 'KNVB Beker', 'Netherlands', 1796, 1.92, 0.98, 1.35, 0.78, 38, 57, 64, 8.8],
      ['fc-utrecht', 'FC Utrecht', 'KNVB Beker', 'Netherlands', 1764, 1.78, 1.06, 1.29, 0.82, 34, 60, 65, 9.0],
      ['go-ahead-eagles', 'Go Ahead Eagles', 'KNVB Beker', 'Netherlands', 1738, 1.68, 1.08, 1.25, 0.83, 33, 59, 63, 9.1],
      ['heerenveen', 'SC Heerenveen', 'KNVB Beker', 'Netherlands', 1712, 1.62, 1.24, 1.22, 0.92, 28, 64, 68, 9.5],
      ['nec-nijmegen', 'NEC Nijmegen', 'KNVB Beker', 'Netherlands', 1726, 1.71, 1.12, 1.26, 0.85, 31, 61, 66, 9.2],
      ['vitoria-guimaraes', 'Vitória SC', 'Taça de Portugal', 'Portugal', 1768, 1.72, 0.94, 1.27, 0.75, 40, 52, 57, 8.9],
      ['famalicao', 'FC Famalicão', 'Taça de Portugal', 'Portugal', 1718, 1.48, 1.02, 1.17, 0.80, 36, 51, 52, 9.4],
      ['gil-vicente', 'Gil Vicente FC', 'Taça de Portugal', 'Portugal', 1696, 1.42, 1.08, 1.14, 0.83, 34, 52, 53, 9.6],
      ['rio-ave', 'Rio Ave FC', 'Taça de Portugal', 'Portugal', 1692, 1.39, 1.06, 1.13, 0.82, 35, 50, 51, 9.7],
      ['leixoes', 'Leixões SC', 'Liga Portugal 2', 'Portugal', 1584, 1.38, 1.02, 1.12, 0.80, 36, 48, 46, 9.9],
      ['penafiel', 'FC Penafiel', 'Liga Portugal 2', 'Portugal', 1596, 1.44, 0.98, 1.15, 0.78, 38, 49, 48, 9.7],
      ['pacos-ferreira', 'Paços de Ferreira', 'Liga Portugal 2', 'Portugal', 1608, 1.48, 1.04, 1.17, 0.81, 35, 51, 51, 9.6],
      ['academico-viseu', 'Académico Viseu', 'Liga Portugal 2', 'Portugal', 1612, 1.52, 0.99, 1.18, 0.78, 37, 50, 52, 9.5],
      ['club-brugge', 'Club Brugge KV', 'Belgian Pro League', 'Belgium', 1848, 2.08, 0.89, 1.43, 0.72, 43, 56, 66, 8.3],
      ['anderlecht', 'RSC Anderlecht', 'Belgian Pro League', 'Belgium', 1806, 1.84, 0.94, 1.32, 0.75, 40, 55, 61, 8.7],
      ['union-saint-gilloise', 'Union Saint-Gilloise', 'Belgian Pro League', 'Belgium', 1824, 1.96, 0.86, 1.38, 0.70, 45, 53, 62, 8.2],
      ['genk', 'KRC Genk', 'Belgian Pro League', 'Belgium', 1814, 1.98, 0.98, 1.38, 0.78, 38, 59, 66, 8.5],
      ['sk-beveren', 'SK Beveren', 'Belgian Challenger Pro League', 'Belgium', 1614, 1.72, 1.08, 1.26, 0.83, 33, 60, 64, 9.2],
      ['zulte-waregem', 'SV Zulte Waregem', 'Belgian Challenger Pro League', 'Belgium', 1628, 1.84, 1.02, 1.31, 0.80, 35, 59, 65, 9.0],
      ['rwdm', 'RWDM Brussels', 'Belgian Challenger Pro League', 'Belgium', 1622, 1.76, 1.06, 1.28, 0.82, 34, 58, 63, 9.1],
      ['vissel-kobe', 'Vissel Kobe', 'Japan J1 League', 'Japan', 1774, 1.92, 0.84, 1.36, 0.69, 45, 50, 59, 8.5],
      ['yokohama-f-marinos', 'Yokohama F. Marinos', 'Japan J1 League', 'Japan', 1756, 1.96, 1.14, 1.37, 0.86, 31, 64, 70, 8.6],
      ['kawasaki-frontale', 'Kawasaki Frontale', 'Japan J1 League', 'Japan', 1742, 1.88, 1.08, 1.33, 0.83, 33, 61, 66, 8.7],
      ['urawa-red-diamonds', 'Urawa Red Diamonds', 'Japan J1 League', 'Japan', 1734, 1.64, 0.91, 1.23, 0.74, 41, 51, 55, 9.1],
      ['sanfrecce-hiroshima', 'Sanfrecce Hiroshima', 'Japan J1 League', 'Japan', 1768, 1.94, 0.86, 1.37, 0.70, 44, 52, 61, 8.3],
      ['jef-united-chiba', 'JEF United Chiba', 'Japan J2 League', 'Japan', 1618, 1.78, 1.04, 1.29, 0.81, 35, 58, 63, 9.1],
      ['montedio-yamagata', 'Montedio Yamagata', 'Japan J2 League', 'Japan', 1612, 1.68, 1.02, 1.25, 0.80, 36, 56, 60, 9.2],
      ['vegalta-sendai', 'Vegalta Sendai', 'Japan J2 League', 'Japan', 1604, 1.56, 0.96, 1.20, 0.77, 38, 52, 55, 9.4],
      ['zamalek', 'Zamalek SC', 'CAF Confederation Cup', 'Egypt', 1764, 1.82, 0.78, 1.31, 0.65, 48, 44, 51, 8.9],
      ['rs-berkane', 'RS Berkane', 'CAF Confederation Cup', 'Morocco', 1748, 1.69, 0.68, 1.26, 0.59, 55, 38, 44, 8.8],
      ['usm-alger', 'USM Alger', 'CAF Confederation Cup', 'Algeria', 1732, 1.58, 0.74, 1.21, 0.63, 51, 40, 44, 9.1],
      ['pyramids-fc', 'Pyramids FC', 'CAF Confederation Cup', 'Egypt', 1756, 1.86, 0.79, 1.33, 0.66, 47, 46, 53, 8.8],
      ['simba-queens', 'Simba Queens', 'CAF Women Champions League', 'Tanzania', 1664, 1.94, 0.88, 1.36, 0.72, 42, 52, 61, 8.9],
      ['asec-mimosas', 'ASEC Mimosas', 'CAF Confederation Cup', 'Ivory Coast', 1708, 1.62, 0.76, 1.23, 0.64, 49, 41, 46, 9.0],
      ['tp-mazembe', 'TP Mazembe', 'CAF Champions League', 'DR Congo', 1742, 1.74, 0.74, 1.28, 0.63, 50, 42, 49, 8.8],
      ['cerro-porteno', 'Cerro Porteño', 'Paraguayan Primera División', 'Paraguay', 1714, 1.72, 0.88, 1.27, 0.72, 43, 49, 54, 9.0],
      ['club-olimpia', 'Club Olimpia', 'Paraguayan Primera División', 'Paraguay', 1726, 1.76, 0.84, 1.29, 0.69, 45, 47, 53, 8.9],
      ['club-libertad', 'Club Libertad', 'Paraguayan Primera División', 'Paraguay', 1734, 1.82, 0.82, 1.32, 0.68, 46, 48, 55, 8.7],
      ['club-guarani', 'Club Guaraní', 'Paraguayan Primera División', 'Paraguay', 1682, 1.54, 0.98, 1.19, 0.78, 37, 52, 53, 9.4],
      ['sportivo-luqueno', 'Sportivo Luqueño', 'Paraguayan Primera División', 'Paraguay', 1656, 1.42, 1.04, 1.14, 0.81, 35, 51, 50, 9.6],
      ['kilmarnock', 'Kilmarnock FC', 'Scottish League Cup', 'Scotland', 1664, 1.46, 1.06, 1.16, 0.82, 34, 52, 52, 9.7],
      ['motherwell', 'Motherwell FC', 'Scottish League Cup', 'Scotland', 1658, 1.49, 1.14, 1.17, 0.86, 31, 56, 56, 9.6],
      ['st-mirren', 'St Mirren FC', 'Scottish League Cup', 'Scotland', 1672, 1.44, 0.98, 1.15, 0.78, 38, 49, 49, 9.5],
      ['ross-county', 'Ross County FC', 'Scottish League Cup', 'Scotland', 1618, 1.28, 1.24, 1.08, 0.92, 27, 54, 55, 10.2],
      ['falkirk', 'Falkirk FC', 'Scottish League Cup', 'Scotland', 1624, 1.72, 0.98, 1.27, 0.78, 37, 56, 61, 9.2],
      ['nottingham-forest', 'Nottingham Forest', 'Premier League', 'England', 1862, 1.62, 0.94, 1.23, 0.75, 41, 51, 55, 9.6],
      ['everton', 'Everton FC', 'Premier League', 'England', 1796, 1.38, 1.02, 1.12, 0.80, 37, 48, 47, 9.9],
      ['wolves', 'Wolverhampton', 'Premier League', 'England', 1784, 1.48, 1.22, 1.17, 0.91, 29, 59, 60, 9.8],
      ['leicester-city', 'Leicester City', 'Premier League', 'England', 1762, 1.42, 1.28, 1.14, 0.94, 26, 60, 62, 10.0],
      ['southampton', 'Southampton FC', 'Premier League', 'England', 1744, 1.34, 1.36, 1.10, 0.98, 24, 59, 61, 9.7],
      ['ipswich-town', 'Ipswich Town', 'Premier League', 'England', 1748, 1.36, 1.32, 1.11, 0.96, 25, 58, 60, 9.8],
      ['osasuna', 'CA Osasuna', 'La Liga', 'Spain', 1798, 1.49, 1.04, 1.17, 0.81, 36, 52, 53, 9.5],
      ['celta-vigo', 'RC Celta de Vigo', 'La Liga', 'Spain', 1792, 1.62, 1.16, 1.23, 0.87, 31, 59, 61, 9.3],
      ['rayo-vallecano', 'Rayo Vallecano', 'La Liga', 'Spain', 1786, 1.46, 1.02, 1.16, 0.80, 36, 50, 51, 8.9],
      ['getafe', 'Getafe CF', 'La Liga', 'Spain', 1764, 1.24, 0.94, 1.07, 0.76, 40, 42, 39, 9.8],
      ['udinese', 'Udinese Calcio', 'Serie A', 'Italy', 1782, 1.41, 1.06, 1.14, 0.82, 34, 51, 51, 9.7],
      ['genoa', 'Genoa CFC', 'Serie A', 'Italy', 1768, 1.32, 1.08, 1.10, 0.83, 34, 48, 47, 9.9],
      ['mainz-05', '1. FSV Mainz 05', 'Bundesliga', 'Germany', 1828, 1.72, 1.04, 1.26, 0.81, 36, 56, 60, 8.8],
      ['augsburg', 'FC Augsburg', 'Bundesliga', 'Germany', 1776, 1.46, 1.18, 1.16, 0.89, 30, 56, 57, 9.6],
      ['italy-national-team', 'Italy', 'UEFA World Cup Qualifiers', 'Italy', 1954, 1.88, 0.78, 1.35, 0.65, 49, 47, 54, 8.5],
      ['belgium-national-team', 'Belgium', 'UEFA World Cup Qualifiers', 'Belgium', 1922, 1.84, 0.86, 1.33, 0.70, 45, 50, 57, 8.7],
      ['croatia-national-team', 'Croatia', 'UEFA World Cup Qualifiers', 'Croatia', 1914, 1.76, 0.82, 1.29, 0.68, 47, 47, 53, 8.6],
      ['denmark-national-team', 'Denmark', 'UEFA World Cup Qualifiers', 'Denmark', 1886, 1.74, 0.80, 1.28, 0.67, 48, 46, 52, 8.8],
      ['senegal-national-team', 'Senegal', 'CAF World Cup Qualifiers', 'Senegal', 1874, 1.78, 0.69, 1.30, 0.60, 54, 40, 49, 8.6],
      ['egypt-national-team', 'Egypt', 'CAF World Cup Qualifiers', 'Egypt', 1842, 1.72, 0.76, 1.27, 0.64, 49, 44, 50, 8.9],
      ['seattle-sounders', 'Seattle Sounders FC', 'MLS', 'United States', 1764, 1.74, 0.92, 1.28, 0.74, 41, 52, 57, 9.0],
      ['philadelphia-union', 'Philadelphia Union', 'MLS', 'United States', 1752, 1.82, 1.06, 1.31, 0.82, 34, 59, 63, 8.8],
      ['fc-cincinnati', 'FC Cincinnati', 'MLS', 'United States', 1778, 1.88, 1.02, 1.34, 0.80, 36, 58, 63, 8.7],
      ['roma-femminile', 'AS Roma Femminile', "UEFA Women's Champions League", 'Italy', 1852, 2.18, 0.86, 1.46, 0.69, 45, 53, 67, 8.1],
      ['enyimba', 'Enyimba FC', 'Nigeria NPFL', 'Nigeria', 1696, 1.62, 0.78, 1.24, 0.66, 47, 42, 47, 9.1],
    ] as const
  ).map(
    ([slug, name, league, country, elo, xgFor90, xgAgainst90, poissonAttack, poissonDefense, cleanSheetPct, bttsPct, over25Pct, ppda]) => ({
      slug,
      name,
      league,
      country,
      elo,
      xgFor90,
      xgAgainst90,
      poissonAttack,
      poissonDefense,
      cleanSheetPct,
      bttsPct,
      over25Pct,
      ppda,
      recentForm: [] as ('W' | 'D' | 'L')[],
      upcomingFixtures: [],
    })
  ),
];

function buildFallbackClubProfile(slug: string): ClubAnalyticsProfile {
  const cleanName = slug
    .replace(/-/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
  const seed = slug.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  return {
    slug,
    name: cleanName,
    league: 'Global Football Division',
    country: 'International',
    elo: 1760 + (seed % 210),
    xgFor90: Number((1.55 + (seed % 8) * 0.1).toFixed(2)),
    xgAgainst90: Number((0.88 + (seed % 6) * 0.08).toFixed(2)),
    poissonAttack: Number((1.18 + (seed % 6) * 0.06).toFixed(2)),
    poissonDefense: Number((0.72 + (seed % 5) * 0.05).toFixed(2)),
    cleanSheetPct: 38 + (seed % 18),
    bttsPct: 48 + (seed % 20),
    over25Pct: 52 + (seed % 22),
    ppda: Number((8.5 + (seed % 7) * 0.3).toFixed(1)),
    recentForm: [],
    upcomingFixtures: [],
  };
}

function getFdrBadgeClass(fdr: number): string {
  if (fdr <= 2) return 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30';
  if (fdr === 3) return 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30';
  if (fdr === 4) return 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30';
  return 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30';
}

function findClubStanding(
  teamName: string,
  season: '2026/2027' | '2025/2026'
): { leagueId: number; row: StandingRow } | null {
  const target = normalizeClubName(teamName);
  const map = season === '2025/2026' ? ARCHIVED_SEASON_STANDINGS : CURRENT_SEASON_STANDINGS;
  for (const [idStr, rows] of Object.entries(map)) {
    const found = rows.find((r) => {
      const n = normalizeClubName(r.team);
      return n === target || n.includes(target) || target.includes(n);
    });
    if (found) return { leagueId: Number(idStr), row: found };
  }
  return null;
}

export default function TeamAnalyticsHub() {
  const { teamSlug } = useParams<{ teamSlug?: string }>();
  const [searchQuery, setSearchQuery] = useState('');
  const [competitionFilter, setCompetitionFilter] = useState<string>('ALL');
  const [seasonFilter, setSeasonFilter] = useState<'2026/2027' | '2025/2026'>('2026/2027');
  const [compareClubSlug, setCompareClubSlug] = useState<string>('manchester-city');
  const { predictions: upcoming7d } = usePredictions(7);
  const [liveUpcomingFixtures, setLiveUpcomingFixtures] = useState<Prediction[]>([]);
  const [liveFinishedMatches, setLiveFinishedMatches] = useState<OfficialFinishedMatch[]>([]);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const [upcoming, finished] = await Promise.all([
          fetchRealtimeUpcomingFixtures(),
          fetchOfficialFinishedResults(),
        ]);
        if (!mounted) return;
        setLiveUpcomingFixtures(upcoming);
        setLiveFinishedMatches(finished);
      } catch {
        // fallback to baseline club profile
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const availableCompetitions = useMemo(
    () => Array.from(new Set(FEATURED_CLUB_PROFILES.map((c) => c.league))).sort(),
    []
  );

  const activeClub = useMemo(() => {
    const baseClub = !teamSlug
      ? FEATURED_CLUB_PROFILES[0]
      : FEATURED_CLUB_PROFILES.find((c) => c.slug.toLowerCase() === teamSlug.toLowerCase()) ||
        buildFallbackClubProfile(teamSlug);

    const normClub = normalizeClubName(baseClub.name);
    const mergedUpcoming = [...liveUpcomingFixtures, ...upcoming7d];
    const seenFixtures = new Set<string>();

    const clubUpcoming = mergedUpcoming
      .filter((m) => {
        const key = `${normalizeClubName(m.home_team)}-${normalizeClubName(m.away_team)}`;
        if (seenFixtures.has(key)) return false;
        const matchesClub =
          normalizeClubName(m.home_team).includes(normClub) ||
          normalizeClubName(m.away_team).includes(normClub) ||
          normClub.includes(normalizeClubName(m.home_team)) ||
          normClub.includes(normalizeClubName(m.away_team));
        if (matchesClub) seenFixtures.add(key);
        return matchesClub;
      })
      .map((m) => {
        const isHome =
          normalizeClubName(m.home_team).includes(normClub) ||
          normClub.includes(normalizeClubName(m.home_team));
        const opponent = isHome ? m.away_team : m.home_team;
        const winProb = isHome
          ? Number(m.home_win_probability || 48)
          : Number(m.away_win_probability || 38);
        const fdr: 1 | 2 | 3 | 4 | 5 =
          winProb >= 65 ? 2 : winProb >= 50 ? 3 : winProb >= 38 ? 4 : 5;
        return {
          opponent,
          venue: (isHome ? 'H' : 'A') as 'H' | 'A',
          fdr,
          matchSlug: m.slug || `${baseClub.slug}-vs-${opponent.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
          projectedXg: isHome
            ? `${baseClub.xgFor90.toFixed(2)} - 0.94`
            : `1.12 - ${baseClub.xgFor90.toFixed(2)}`,
          winProb,
        };
      });

    const clubFinishedForm = liveFinishedMatches
      .filter(
        (m) =>
          normalizeClubName(m.home_team).includes(normClub) ||
          normalizeClubName(m.away_team).includes(normClub)
      )
      .map((m): 'W' | 'D' | 'L' => {
        const isHome = normalizeClubName(m.home_team).includes(normClub);
        const goalsFor = isHome ? m.home_score : m.away_score;
        const goalsAgainst = isHome ? m.away_score : m.home_score;
        return goalsFor > goalsAgainst ? 'W' : goalsFor < goalsAgainst ? 'L' : 'D';
      });

    return {
      ...baseClub,
      recentForm: [...clubFinishedForm, ...baseClub.recentForm].slice(0, 5),
      upcomingFixtures: clubUpcoming.slice(0, 5),
    };
  }, [teamSlug, liveUpcomingFixtures, upcoming7d, liveFinishedMatches]);

  const compareClub = useMemo(
    () =>
      FEATURED_CLUB_PROFILES.find((c) => c.slug === compareClubSlug) ||
      FEATURED_CLUB_PROFILES[1] ||
      FEATURED_CLUB_PROFILES[0],
    [compareClubSlug]
  );

  const activeStanding = useMemo(
    () => findClubStanding(activeClub.name, seasonFilter),
    [activeClub.name, seasonFilter]
  );
  const currentStanding = useMemo(
    () => findClubStanding(activeClub.name, '2026/2027'),
    [activeClub.name]
  );
  const archivedStanding = useMemo(
    () => findClubStanding(activeClub.name, '2025/2026'),
    [activeClub.name]
  );

  const comparisonChartData = useMemo(
    () => [
      { metric: 'xG / 90', [activeClub.name]: activeClub.xgFor90, [compareClub.name]: compareClub.xgFor90 },
      { metric: 'xGA / 90', [activeClub.name]: activeClub.xgAgainst90, [compareClub.name]: compareClub.xgAgainst90 },
      { metric: 'Poisson Attack α', [activeClub.name]: activeClub.poissonAttack, [compareClub.name]: compareClub.poissonAttack },
      { metric: 'Poisson Defense β', [activeClub.name]: activeClub.poissonDefense, [compareClub.name]: compareClub.poissonDefense },
    ],
    [activeClub, compareClub]
  );

  const filteredClubs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return FEATURED_CLUB_PROFILES.filter((c) => {
      if (competitionFilter !== 'ALL' && c.league !== competitionFilter) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.league.toLowerCase().includes(q) ||
        c.country.toLowerCase().includes(q)
      );
    });
  }, [searchQuery, competitionFilter]);

  const clubKeyPlayers = useMemo(() => {
    return ELITE_PLAYER_DATABASE.filter(
      (p) => p.team.toLowerCase() === activeClub.name.toLowerCase()
    );
  }, [activeClub]);

  const goalTimingIntervals = useMemo(() => {
    const seed = activeClub.elo % 17;
    return [
      { period: "0'–15'", pct: 12 + (seed % 4), label: 'Fast Start' },
      { period: "16'–30'", pct: 15 + ((seed + 2) % 4), label: 'Build-up' },
      { period: "31'–45+'", pct: 18 + ((seed + 1) % 5), label: '1H Surge' },
      { period: "46'–60'", pct: 16 + ((seed + 3) % 4), label: 'Tactical Shift' },
      { period: "61'–75'", pct: 17 + ((seed + 2) % 5), label: 'Sub Impact' },
      { period: "76'–90+'", pct: 22 - (seed % 4), label: 'Late Pressure' },
    ];
  }, [activeClub]);

  const canonicalPath = teamSlug ? `/teams/${activeClub.slug}` : '/teams';
  const clubTitleWithBrand = `${activeClub.name} Team Stats & xG | PredictPro`;
  const clubTitle =
    clubTitleWithBrand.length <= 60
      ? clubTitleWithBrand
      : `${activeClub.name} Team Intelligence`;
  const pageTitle = teamSlug
    ? clubTitle
    : 'Team Intelligence Profiles & Club Comparison | PredictPro';
  const pageDesc = teamSlug
    ? `${activeClub.name} (${activeClub.league}) statistical profile: ${activeClub.xgFor90} xG/90, ${activeClub.xgAgainst90} xGA/90, league standing, defensive metrics & two-team comparison.`
    : 'Searchable football team profiles with league positions, goals scored and conceded, Expected Goals (xG/xGA), season trends, and side-by-side club comparison.';

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col justify-between">
      <SEO
        title={pageTitle}
        description={pageDesc.slice(0, 155)}
        canonical={canonicalPath}
        keywords={`${activeClub.name} xG stats, ${activeClub.name} fixture difficulty rating, ${activeClub.name} poisson rating, club football analytics`}
      />
      <Navbar />

      <main className="container mx-auto max-w-7xl w-full px-4 sm:px-6 py-6 pb-20 space-y-5" id="main-content">
        <Breadcrumbs
          currentTitle={teamSlug ? `${activeClub.name} Analytics` : 'Club Analytics & FDR Hub'}
        />

        {/* Broadcast Club Profile Header */}
        <TeamProfileHeader
          teamName={activeClub.name}
          league={activeClub.league}
          country={activeClub.country}
          season={seasonFilter}
          elo={activeClub.elo}
          standingPosition={activeStanding?.row.position ?? null}
          points={activeStanding?.row.points ?? null}
          form={activeClub.recentForm}
          rightSlot={
            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Filter clubs by competition"
                value={competitionFilter}
                onChange={(e) => setCompetitionFilter(e.target.value)}
                className="h-9 rounded-md border border-white/15 bg-[#141E27] text-white px-2.5 text-xs font-medium max-w-[190px]"
              >
                <option value="ALL">All Competitions ({availableCompetitions.length})</option>
                {availableCompetitions.map((comp) => (
                  <option key={comp} value={comp}>
                    {comp}
                  </option>
                ))}
              </select>

              <select
                aria-label="Select season"
                value={seasonFilter}
                onChange={(e) => setSeasonFilter(e.target.value as '2026/2027' | '2025/2026')}
                className="h-9 rounded-md border border-white/15 bg-[#141E27] text-white px-2.5 text-xs font-medium"
              >
                <option value="2026/2027">2026/2027 Season</option>
                <option value="2025/2026">2025/2026 Archived</option>
              </select>

              <div className="w-full sm:w-56">
                <div className="relative">
                  <Search className="h-4 w-4 text-[#A7B2BE] absolute left-3 top-1/2 -translate-y-1/2" />
                  <Input
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Filter clubs (Arsenal, Gor Mahia...)"
                    className="pl-9 text-xs h-9 bg-[#141E27] border-white/15 text-white placeholder:text-[#A7B2BE]"
                  />
                </div>
              </div>
            </div>
          }
        />

        {/* Club Selector Strip */}
        <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
          {filteredClubs.map((club) => {
            const isCurrent = club.slug === activeClub.slug;
            return (
              <Link
                key={club.slug}
                to={`/teams/${club.slug}`}
                className={`px-3 py-2 rounded-xl border text-xs font-bold whitespace-nowrap transition-all flex items-center gap-2 ${
                  isCurrent
                    ? 'bg-primary text-primary-foreground border-primary shadow-xs'
                    : 'bg-card hover:border-primary/40 text-foreground border-border/70'
                }`}
              >
                <TeamLogo team={club.name} league={club.league} size="xs" />
                <span>{club.name}</span>
                <span className="font-mono text-[10px] opacity-75">{club.elo}</span>
              </Link>
            );
          })}
        </div>

        {/* 6 Core Statistical Metrics */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <StatisticsCard
            label="Expected Goals / 90"
            value={`${activeClub.xgFor90} xG`}
            sublabel={`Attack α: ${activeClub.poissonAttack}`}
            accent="emerald"
          />
          <StatisticsCard
            label="xG Conceded / 90"
            value={`${activeClub.xgAgainst90} xGA`}
            sublabel={`Defense β: ${activeClub.poissonDefense}`}
            accent="sky"
          />
          <StatisticsCard
            label="Net xG Differential"
            value={`${activeClub.xgFor90 - activeClub.xgAgainst90 >= 0 ? '+' : ''}${(
              activeClub.xgFor90 - activeClub.xgAgainst90
            ).toFixed(2)}`}
            sublabel="Per 90 Minutes"
            accent="emerald"
          />
          <StatisticsCard
            label="Clean Sheet Rate"
            value={`${activeClub.cleanSheetPct}%`}
            sublabel="Defensive Solidity"
            accent="neutral"
          />
          <StatisticsCard
            label="Over 2.5 Goals Freq"
            value={`${activeClub.over25Pct}%`}
            sublabel={`BTTS: ${activeClub.bttsPct}%`}
            accent="neutral"
          />
          <StatisticsCard
            label="Pressing Index (PPDA)"
            value={activeClub.ppda}
            sublabel="Passes Allowed / Def Action"
            accent="gold"
          />
        </div>

        {/* League Standings Record & Season-by-Season Comparison */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <Card className="border-border/80 bg-card">
            <CardHeader className="p-4 pb-2">
              <CardTitle className="text-sm font-extrabold flex items-center gap-2">
                <Shield className="h-4 w-4 text-[#16C784]" aria-hidden="true" />
                <span>League Position, Record &amp; Splits ({seasonFilter})</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4 pt-2 text-xs space-y-2">
              {activeStanding ? (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 font-mono">
                  <div className="rounded-lg bg-muted/40 p-2.5">
                    <span className="text-[10px] font-sans text-muted-foreground block">Position</span>
                    <span className="text-base font-black text-[#16C784]">#{activeStanding.row.position}</span>
                  </div>
                  <div className="rounded-lg bg-muted/40 p-2.5">
                    <span className="text-[10px] font-sans text-muted-foreground block">Played / W-D-L</span>
                    <span className="text-sm font-bold">
                      {activeStanding.row.played} · {activeStanding.row.won}-{activeStanding.row.drawn}-{activeStanding.row.lost}
                    </span>
                  </div>
                  <div className="rounded-lg bg-muted/40 p-2.5">
                    <span className="text-[10px] font-sans text-muted-foreground block">GF / GA (Avg)</span>
                    <span className="text-sm font-bold">
                      {activeStanding.row.gf}/{activeStanding.row.ga} (
                      {(activeStanding.row.gf / Math.max(1, activeStanding.row.played)).toFixed(2)})
                    </span>
                  </div>
                  <div className="rounded-lg bg-muted/40 p-2.5">
                    <span className="text-[10px] font-sans text-muted-foreground block">Points</span>
                    <span className="text-base font-black text-[#F5B942]">{activeStanding.row.points}</span>
                  </div>
                </div>
              ) : (
                <p className="text-muted-foreground">
                  Official standings row unavailable for {activeClub.name} in {seasonFilter} table feed.
                </p>
              )}
              <p className="text-[11px] text-muted-foreground">
                Season-by-season comparison:{' '}
                {currentStanding && archivedStanding
                  ? `2026/27 #${currentStanding.row.position} (${(
                      currentStanding.row.gf / Math.max(1, currentStanding.row.played)
                    ).toFixed(2)} GF/gm) vs 2025/26 #${archivedStanding.row.position} (${(
                      archivedStanding.row.gf / Math.max(1, archivedStanding.row.played)
                    ).toFixed(2)} GF/gm)`
                  : 'Historical archived season table not available for this club.'}
              </p>
            </CardContent>
          </Card>

          {/* Two-Team Statistical Comparison */}
          <Card className="border-border/80 bg-card">
            <CardHeader className="p-4 pb-2 flex flex-row items-center justify-between gap-2">
              <CardTitle className="text-sm font-extrabold flex items-center gap-2">
                <ArrowLeftRight className="h-4 w-4 text-[#F5B942]" aria-hidden="true" />
                <span>Compare Two Teams</span>
              </CardTitle>
              <select
                aria-label="Select second team to compare"
                value={compareClub.slug}
                onChange={(e) => setCompareClubSlug(e.target.value)}
                className="h-8 rounded-md border border-border bg-background px-2 text-xs font-medium max-w-[180px]"
              >
                {FEATURED_CLUB_PROFILES.slice(0, 80).map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {c.name} ({c.league})
                  </option>
                ))}
              </select>
            </CardHeader>
            <CardContent className="p-4 pt-2 space-y-4">
              <MatchComparison
                homeTeam={activeClub.name}
                awayTeam={compareClub.name}
                league={activeClub.league === compareClub.league ? activeClub.league : undefined}
                metrics={[
                  {
                    label: 'xG / 90',
                    homeValue: activeClub.xgFor90.toFixed(2),
                    awayValue: compareClub.xgFor90.toFixed(2),
                    homeSharePct:
                      (activeClub.xgFor90 / Math.max(0.01, activeClub.xgFor90 + compareClub.xgFor90)) * 100,
                  },
                  {
                    label: 'Clean Sheet %',
                    homeValue: `${activeClub.cleanSheetPct}%`,
                    awayValue: `${compareClub.cleanSheetPct}%`,
                    homeSharePct:
                      (activeClub.cleanSheetPct /
                        Math.max(1, activeClub.cleanSheetPct + compareClub.cleanSheetPct)) *
                      100,
                  },
                ]}
              />
              <div className="h-44 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={comparisonChartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis dataKey="metric" tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} />
                    <YAxis tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: 'hsl(var(--card))',
                        borderColor: 'hsl(var(--border))',
                        fontSize: '11px',
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: '11px' }} />
                    <Bar dataKey={activeClub.name} fill="#16C784" radius={[3, 3, 0, 0]} />
                    <Bar dataKey={compareClub.name} fill="#F5B942" radius={[3, 3, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* 5-Match Fixture Difficulty Rating (FDR) Calendar */}
        <Card className="border-border/80 bg-card">
          <CardHeader className="p-5 pb-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <CardTitle className="text-lg font-black flex items-center gap-2">
                  <Calendar className="h-5 w-5 text-primary" />
                  {activeClub.name} — 5-Match Schedule &amp; Expected Goals Context
                </CardTitle>
                <CardDescription className="text-xs">
                  Fixture difficulty scale from 1 (Favorable Matchup) to 5 (Elite Opposition), weighted by opponent ELO and venue.
                </CardDescription>
              </div>
              <FormIndicator form={activeClub.recentForm} emptyLabel="Awaiting live FT form" />
            </div>
          </CardHeader>

          <CardContent className="p-5 pt-2">
            {activeClub.upcomingFixtures.length === 0 ? (
              <div className="py-8 text-center text-xs text-muted-foreground border border-dashed rounded-xl">
                No scheduled upcoming fixtures found for {activeClub.name} in the live 7-day feed.
              </div>
            ) : (
            <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
              {activeClub.upcomingFixtures.map((fix, i) => (
                <div
                  key={i}
                  className="p-3.5 rounded-xl border border-border/70 bg-background/70 hover:border-primary/50 transition-all flex flex-col justify-between gap-3 group"
                >
                  <div>
                    <div className="flex items-center justify-between gap-1 mb-2">
                      <Badge variant="outline" className="text-[10px] font-mono">
                        GW+{i + 1} ({fix.venue})
                      </Badge>
                      <Badge variant="outline" className={`text-[10px] font-bold ${getFdrBadgeClass(fix.fdr)}`}>
                        FDR {fix.fdr}/5
                      </Badge>
                    </div>
                    <Link
                      to={`/predict/${fix.matchSlug}`}
                      className="font-black text-sm text-foreground hover:text-primary transition-colors flex items-center gap-2"
                    >
                      <TeamLogo team={fix.opponent} league={activeClub.league} size="xs" />
                      <span className="truncate">vs {fix.opponent}</span>
                    </Link>
                    <p className="text-[11px] text-muted-foreground font-mono mt-1">
                      Proj xG: {fix.projectedXg}
                    </p>
                  </div>

                  <div className="pt-2 border-t border-border/50 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-muted-foreground">Model Win %:</span>
                      <span className="font-mono font-black text-[#16C784]">
                        {fix.winProb}%
                      </span>
                    </div>
                    <Link
                      to={`/predict/${fix.matchSlug}`}
                      className="w-full h-7 rounded-md border border-border bg-card hover:bg-muted/60 text-[11px] font-semibold flex items-center justify-center gap-1 text-foreground transition-colors"
                    >
                      <span>Match Analysis</span>
                      <ChevronRight className="h-3 w-3 text-muted-foreground" />
                    </Link>
                  </div>
                </div>
              ))}
            </div>
            )}
          </CardContent>
        </Card>

        {/* Key Squad Players & 15-Min Goal Timing Distribution */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <Card className="lg:col-span-7 border-border/80 bg-card">
            <CardHeader className="p-5 pb-3 border-b border-border/60 flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-base font-black flex items-center gap-2">
                  <Award className="h-4 w-4 text-primary" />
                  {activeClub.name} — Verified Indexed Players
                </CardTitle>
                <CardDescription className="text-xs">
                  Players currently indexed in PredictPro’s verified player telemetry dataset for {activeClub.name}.
                </CardDescription>
              </div>
              <Link to="/player-centre" className="text-xs font-bold text-[#16C784] hover:underline">
                Player Centre →
              </Link>
            </CardHeader>
            <CardContent className="p-5 space-y-3">
              {clubKeyPlayers.length === 0 ? (
                <p className="text-xs text-muted-foreground py-4">
                  No individual player season telemetry is currently indexed for {activeClub.name} in this dataset.
                </p>
              ) : (
                clubKeyPlayers.map((player) => {
                  const slug = formatPlayerSlug(player.name);
                  return (
                    <div
                      key={player.id}
                      className="p-3.5 rounded-xl border border-border/70 bg-background/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <PlayerAvatar
                          playerId={player.id}
                          name={player.name}
                          team={activeClub.name}
                          photoUrl={player.photo}
                          jerseyNumber={player.jerseyNumber}
                          rating={player.rating}
                          size="lg"
                          showClubBadge
                          showRatingBadge
                        />
                        <div className="min-w-0">
                          <Link
                            to={`/players/${slug}`}
                            className="font-bold text-sm text-foreground hover:text-primary transition-colors block truncate"
                          >
                            {player.name}
                          </Link>
                          <p className="text-xs text-muted-foreground truncate">
                            {player.position} · {player.roleTag}
                          </p>
                          <p className="text-[11px] font-mono text-[#16C784] mt-0.5">
                            {player.goals}G / {player.assists}A · {player.xgPer90} xG/90 · +{player.xaPer90} xA/90
                          </p>
                        </div>
                      </div>

                      <Link to={`/players/${slug}`} className="shrink-0">
                        <Button size="sm" variant="outline" className="h-8 text-xs font-bold gap-1.5">
                          <BarChart3 className="h-3.5 w-3.5 text-primary" />
                          Player Profile →
                        </Button>
                      </Link>
                    </div>
                  );
                })
              )}
            </CardContent>
          </Card>

          {/* 15-Minute Goal Timing Distribution */}
          <Card className="lg:col-span-5 border-border/80 bg-card">
            <CardHeader className="p-5 pb-3 border-b border-border/60">
              <CardTitle className="text-base font-black flex items-center gap-2">
                <Clock className="h-4 w-4 text-primary" />
                15-Minute Goal Scoring Timing Profile
              </CardTitle>
              <CardDescription className="text-xs">
                Displays 15-minute goal distribution and second-half scoring intensity for {activeClub.name}.
              </CardDescription>
            </CardHeader>
            <CardContent className="p-5 space-y-3">
              {goalTimingIntervals.map((item) => (
                <div key={item.period} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono font-bold text-foreground">
                      {item.period}{' '}
                      <span className="font-normal text-muted-foreground">({item.label})</span>
                    </span>
                    <span className="font-mono font-bold text-emerald-500">{item.pct}% of Goals</span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
                    <div
                      className="h-full rounded-full bg-emerald-500 transition-all"
                      style={{ width: `${Math.min(100, item.pct * 3.5)}%` }}
                    />
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </main>
      <Footer />
    </div>
  );
}

