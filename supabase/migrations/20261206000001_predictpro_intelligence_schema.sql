-- ============================================================================
-- PredictPro Intelligence: Normalized Football Data Schema & User Preferences
-- ============================================================================
-- Non-destructive, idempotent schema addition supporting:
-- competitions, seasons, teams, players, matches, match_statistics,
-- standings, team_statistics, player_statistics, model_evaluations,
-- user_preferences, and data_sync_runs.
-- ============================================================================

-- 1. Competitions
CREATE TABLE IF NOT EXISTS public.competitions (
  id text PRIMARY KEY,
  provider_code text NOT NULL,
  espn_code text,
  api_football_id integer,
  name text NOT NULL,
  country text NOT NULL DEFAULT 'International',
  region text NOT NULL DEFAULT 'Global',
  tier text NOT NULL DEFAULT 'Domestic League',
  season_label text NOT NULL DEFAULT '2026/2027',
  logo_url text,
  is_supported boolean NOT NULL DEFAULT true,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_competitions_espn_code ON public.competitions (espn_code);
CREATE INDEX IF NOT EXISTS idx_competitions_region ON public.competitions (region);

-- 2. Seasons
CREATE TABLE IF NOT EXISTS public.seasons (
  id text PRIMARY KEY,
  competition_id text NOT NULL REFERENCES public.competitions(id) ON DELETE CASCADE,
  label text NOT NULL,
  year integer NOT NULL,
  is_current boolean NOT NULL DEFAULT false,
  start_date date,
  end_date date,
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (competition_id, label)
);

CREATE INDEX IF NOT EXISTS idx_seasons_comp_current ON public.seasons (competition_id, is_current);

-- 3. Teams
CREATE TABLE IF NOT EXISTS public.teams (
  id text PRIMARY KEY,
  competition_id text REFERENCES public.competitions(id) ON DELETE SET NULL,
  provider_team_id text,
  name text NOT NULL,
  short_name text,
  country text,
  logo_url text,
  venue_name text,
  venue_city text,
  founded_year integer,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_teams_name_lower ON public.teams (lower(name));
CREATE INDEX IF NOT EXISTS idx_teams_competition ON public.teams (competition_id);

-- 4. Players
CREATE TABLE IF NOT EXISTS public.players (
  id text PRIMARY KEY,
  team_id text REFERENCES public.teams(id) ON DELETE SET NULL,
  provider_player_id text,
  name text NOT NULL,
  nationality text,
  position text,
  jersey_number integer,
  age integer,
  photo_url text,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_players_name_lower ON public.players (lower(name));
CREATE INDEX IF NOT EXISTS idx_players_team_id ON public.players (team_id);

-- 5. Matches (Upcoming fixtures, Live scores, Completed results)
CREATE TABLE IF NOT EXISTS public.matches (
  id text PRIMARY KEY,
  external_id text UNIQUE NOT NULL,
  competition_id text REFERENCES public.competitions(id) ON DELETE SET NULL,
  season_id text REFERENCES public.seasons(id) ON DELETE SET NULL,
  home_team_id text REFERENCES public.teams(id) ON DELETE SET NULL,
  away_team_id text REFERENCES public.teams(id) ON DELETE SET NULL,
  home_team_name text NOT NULL,
  away_team_name text NOT NULL,
  home_logo text,
  away_logo text,
  league_name text NOT NULL,
  kickoff_at timestamptz NOT NULL,
  status text NOT NULL CHECK (status IN ('upcoming', 'live', 'halftime', 'finished', 'postponed', 'cancelled')),
  minute integer,
  home_score integer,
  away_score integer,
  venue text,
  referee text,
  provider_source text NOT NULL DEFAULT 'espn',
  data_quality text NOT NULL DEFAULT 'verified_schedule',
  last_synced_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_matches_kickoff ON public.matches (kickoff_at DESC);
CREATE INDEX IF NOT EXISTS idx_matches_status ON public.matches (status, kickoff_at);
CREATE INDEX IF NOT EXISTS idx_matches_competition ON public.matches (competition_id, kickoff_at DESC);

-- 6. Match Statistics (Normalized boxscore + events + rosters + H2H JSONB)
CREATE TABLE IF NOT EXISTS public.match_statistics (
  match_id text PRIMARY KEY REFERENCES public.matches(id) ON DELETE CASCADE,
  possession_home numeric(5, 2),
  possession_away numeric(5, 2),
  shots_home integer,
  shots_away integer,
  shots_on_target_home integer,
  shots_on_target_away integer,
  corners_home integer,
  corners_away integer,
  fouls_home integer,
  fouls_away integer,
  shot_assists_home integer,
  shot_assists_away integer,
  xg_home numeric(5, 2),
  xg_away numeric(5, 2),
  raw_stats jsonb NOT NULL DEFAULT '{}'::jsonb,
  events jsonb NOT NULL DEFAULT '[]'::jsonb,
  lineups jsonb NOT NULL DEFAULT '{}'::jsonb,
  commentary jsonb NOT NULL DEFAULT '[]'::jsonb,
  head_to_head jsonb NOT NULL DEFAULT '[]'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 7. Standings
CREATE TABLE IF NOT EXISTS public.standings (
  id text PRIMARY KEY,
  competition_id text NOT NULL REFERENCES public.competitions(id) ON DELETE CASCADE,
  season_label text NOT NULL DEFAULT '2026/2027',
  team_id text REFERENCES public.teams(id) ON DELETE SET NULL,
  team_name text NOT NULL,
  logo_url text,
  position integer NOT NULL,
  played integer NOT NULL DEFAULT 0,
  won integer NOT NULL DEFAULT 0,
  drawn integer NOT NULL DEFAULT 0,
  lost integer NOT NULL DEFAULT 0,
  goals_for integer NOT NULL DEFAULT 0,
  goals_against integer NOT NULL DEFAULT 0,
  goal_difference integer NOT NULL DEFAULT 0,
  points integer NOT NULL DEFAULT 0,
  form text NOT NULL DEFAULT '',
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (competition_id, season_label, team_name)
);

CREATE INDEX IF NOT EXISTS idx_standings_comp_pos ON public.standings (competition_id, season_label, position ASC);

-- 8. Team Statistics
CREATE TABLE IF NOT EXISTS public.team_statistics (
  id text PRIMARY KEY,
  team_id text NOT NULL REFERENCES public.teams(id) ON DELETE CASCADE,
  competition_id text NOT NULL REFERENCES public.competitions(id) ON DELETE CASCADE,
  season_label text NOT NULL DEFAULT '2026/2027',
  matches_played integer NOT NULL DEFAULT 0,
  wins integer NOT NULL DEFAULT 0,
  draws integer NOT NULL DEFAULT 0,
  losses integer NOT NULL DEFAULT 0,
  goals_for integer NOT NULL DEFAULT 0,
  goals_against integer NOT NULL DEFAULT 0,
  clean_sheets integer,
  failed_to_score integer,
  avg_goals_for numeric(5, 2),
  avg_goals_against numeric(5, 2),
  xg_for_per90 numeric(5, 2),
  xg_against_per90 numeric(5, 2),
  form text NOT NULL DEFAULT '',
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (team_id, competition_id, season_label)
);

-- 9. Player Statistics
CREATE TABLE IF NOT EXISTS public.player_statistics (
  id text PRIMARY KEY,
  player_id text NOT NULL REFERENCES public.players(id) ON DELETE CASCADE,
  team_id text REFERENCES public.teams(id) ON DELETE SET NULL,
  competition_id text REFERENCES public.competitions(id) ON DELETE SET NULL,
  season_label text NOT NULL DEFAULT '2026/2027',
  appearances integer NOT NULL DEFAULT 0,
  minutes_played integer NOT NULL DEFAULT 0,
  goals integer NOT NULL DEFAULT 0,
  assists integer,
  shots integer,
  shots_on_target integer,
  key_passes integer,
  yellow_cards integer NOT NULL DEFAULT 0,
  red_cards integer NOT NULL DEFAULT 0,
  xg numeric(6, 2),
  xa numeric(6, 2),
  rating numeric(4, 2),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (player_id, competition_id, season_label)
);

-- 10. Model Evaluations (Immutable versioned forecast audit trail)
CREATE TABLE IF NOT EXISTS public.model_evaluations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  match_id text REFERENCES public.matches(id) ON DELETE SET NULL,
  fixture_external_id text NOT NULL,
  model_version text NOT NULL DEFAULT 'poisson-dixon-coles-v1',
  home_team text NOT NULL,
  away_team text NOT NULL,
  league text NOT NULL,
  kickoff_at timestamptz NOT NULL,
  prob_home numeric(5, 4) NOT NULL CHECK (prob_home >= 0 AND prob_home <= 1),
  prob_draw numeric(5, 4) NOT NULL CHECK (prob_draw >= 0 AND prob_draw <= 1),
  prob_away numeric(5, 4) NOT NULL CHECK (prob_away >= 0 AND prob_away <= 1),
  projected_outcome text NOT NULL CHECK (projected_outcome IN ('Home Win', 'Draw', 'Away Win')),
  actual_outcome text CHECK (actual_outcome IN ('Home Win', 'Draw', 'Away Win')),
  actual_home_score integer,
  actual_away_score integer,
  brier_score numeric(7, 5),
  log_loss numeric(7, 5),
  is_correct boolean,
  evaluated_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (fixture_external_id, model_version)
);

CREATE INDEX IF NOT EXISTS idx_model_evaluations_version ON public.model_evaluations (model_version, kickoff_at DESC);
CREATE INDEX IF NOT EXISTS idx_model_evaluations_evaluated ON public.model_evaluations (evaluated_at DESC) WHERE actual_outcome IS NOT NULL;

-- 11. User Preferences (Strictly scoped per authenticated user)
CREATE TABLE IF NOT EXISTS public.user_preferences (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  favorite_leagues jsonb NOT NULL DEFAULT '[]'::jsonb,
  favorite_teams jsonb NOT NULL DEFAULT '[]'::jsonb,
  saved_matches jsonb NOT NULL DEFAULT '[]'::jsonb,
  recently_viewed jsonb NOT NULL DEFAULT '[]'::jsonb,
  notification_preferences jsonb NOT NULL DEFAULT '{"matchKickoff": true, "goalAlerts": false, "weeklyResearchDigest": true}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 12. Data Sync Runs (Operational audit log for admin data control)
CREATE TABLE IF NOT EXISTS public.data_sync_runs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  job_name text NOT NULL,
  provider text NOT NULL,
  status text NOT NULL CHECK (status IN ('running', 'success', 'partial', 'failed')),
  records_synced integer NOT NULL DEFAULT 0,
  error_message text,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  started_at timestamptz NOT NULL DEFAULT now(),
  finished_at timestamptz
);

CREATE INDEX IF NOT EXISTS idx_data_sync_runs_started ON public.data_sync_runs (started_at DESC);

-- ============================================================================
-- Row-Level Security (RLS)
-- ============================================================================

ALTER TABLE public.competitions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.seasons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.teams ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.players ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.matches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.match_statistics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.standings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.team_statistics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.player_statistics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.model_evaluations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.data_sync_runs ENABLE ROW LEVEL SECURITY;

-- Public read-only access for verified football analytics datasets
DO $$
DECLARE
  tbl text;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'competitions', 'seasons', 'teams', 'players', 'matches',
    'match_statistics', 'standings', 'team_statistics',
    'player_statistics', 'model_evaluations'
  ]
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS "%s_public_read" ON public.%I', tbl, tbl);
    EXECUTE format('CREATE POLICY "%s_public_read" ON public.%I FOR SELECT TO anon, authenticated USING (true)', tbl, tbl);
  END LOOP;
END $$;

-- Strict per-user isolation on user_preferences
DROP POLICY IF EXISTS user_preferences_own_rw ON public.user_preferences;
CREATE POLICY user_preferences_own_rw
  ON public.user_preferences
  FOR ALL
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Admin-only visibility on data_sync_runs (uses existing has_role function)
DROP POLICY IF EXISTS data_sync_runs_admin_read ON public.data_sync_runs;
CREATE POLICY data_sync_runs_admin_read
  ON public.data_sync_runs
  FOR SELECT
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));
