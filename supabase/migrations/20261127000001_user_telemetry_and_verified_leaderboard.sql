-- ============================================================================
-- Real User Telemetry Sync, Multi-Table Admin Analytics Access &
-- Verified Public Prediction Leaderboard
-- ============================================================================

-- 1. Cross-device session telemetry table
CREATE TABLE IF NOT EXISTS public.user_telemetry_sessions (
  visitor_key text PRIMARY KEY,
  user_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  visit_count integer NOT NULL DEFAULT 1 CHECK (visit_count >= 1),
  pwa_installed boolean NOT NULL DEFAULT false,
  device_platform text NOT NULL DEFAULT 'unknown',
  country text,
  favorite_feature text,
  last_route text,
  features_used jsonb NOT NULL DEFAULT '{}'::jsonb,
  first_seen_at timestamptz NOT NULL DEFAULT now(),
  last_seen_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_user_telemetry_user_id
  ON public.user_telemetry_sessions (user_id);
CREATE INDEX IF NOT EXISTS idx_user_telemetry_last_seen
  ON public.user_telemetry_sessions (last_seen_at DESC);

ALTER TABLE public.user_telemetry_sessions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS user_telemetry_admin_read_all ON public.user_telemetry_sessions;
CREATE POLICY user_telemetry_admin_read_all
  ON public.user_telemetry_sessions
  FOR SELECT
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS user_telemetry_own_rw ON public.user_telemetry_sessions;
CREATE POLICY user_telemetry_own_rw
  ON public.user_telemetry_sessions
  FOR ALL
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- 2. Admin read-all policies across existing user engagement tables
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'user_predictions') THEN
    DROP POLICY IF EXISTS user_predictions_admin_select ON public.user_predictions;
    CREATE POLICY user_predictions_admin_select
      ON public.user_predictions FOR SELECT TO authenticated
      USING (public.has_role(auth.uid(), 'admin'));
  END IF;

  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'predictions_unlocked') THEN
    DROP POLICY IF EXISTS predictions_unlocked_admin_select ON public.predictions_unlocked;
    CREATE POLICY predictions_unlocked_admin_select
      ON public.predictions_unlocked FOR SELECT TO authenticated
      USING (public.has_role(auth.uid(), 'admin'));
  END IF;

  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'predictions_history') THEN
    DROP POLICY IF EXISTS predictions_history_admin_select ON public.predictions_history;
    CREATE POLICY predictions_history_admin_select
      ON public.predictions_history FOR SELECT TO authenticated
      USING (public.has_role(auth.uid(), 'admin'));
  END IF;

  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'referrals') THEN
    DROP POLICY IF EXISTS referrals_admin_select ON public.referrals;
    CREATE POLICY referrals_admin_select
      ON public.referrals FOR SELECT TO authenticated
      USING (public.has_role(auth.uid(), 'admin'));
  END IF;

  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'spin_wheel_entries') THEN
    DROP POLICY IF EXISTS spin_wheel_admin_select ON public.spin_wheel_entries;
    CREATE POLICY spin_wheel_admin_select
      ON public.spin_wheel_entries FOR SELECT TO authenticated
      USING (public.has_role(auth.uid(), 'admin'));
  END IF;
END $$;

-- 3. Privacy-safe SECURITY DEFINER RPC to record real browser/user telemetry pings
CREATE OR REPLACE FUNCTION public.sync_user_telemetry_heartbeat(
  _visitor_key text,
  _visit_count integer DEFAULT 1,
  _pwa_installed boolean DEFAULT false,
  _device_platform text DEFAULT 'unknown',
  _country text DEFAULT NULL,
  _favorite_feature text DEFAULT NULL,
  _last_route text DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _uid uuid := auth.uid();
  _clean_key text := left(trim(coalesce(_visitor_key, '')), 128);
  _clean_platform text := left(lower(trim(coalesce(_device_platform, 'unknown'))), 32);
  _clean_country text := NULLIF(left(trim(coalesce(_country, '')), 64), '');
  _clean_feature text := NULLIF(left(trim(coalesce(_favorite_feature, '')), 80), '');
  _clean_route text := NULLIF(left(trim(coalesce(_last_route, '')), 120), '');
  _safe_visits integer := GREATEST(1, LEAST(100000, coalesce(_visit_count, 1)));
BEGIN
  IF _clean_key = '' THEN
    RETURN;
  END IF;

  INSERT INTO public.user_telemetry_sessions (
    visitor_key,
    user_id,
    visit_count,
    pwa_installed,
    device_platform,
    country,
    favorite_feature,
    last_route,
    features_used,
    first_seen_at,
    last_seen_at,
    updated_at
  )
  VALUES (
    _clean_key,
    _uid,
    _safe_visits,
    coalesce(_pwa_installed, false),
    _clean_platform,
    _clean_country,
    _clean_feature,
    _clean_route,
    CASE WHEN _clean_feature IS NOT NULL
      THEN jsonb_build_object(_clean_feature, 1)
      ELSE '{}'::jsonb
    END,
    now(),
    now(),
    now()
  )
  ON CONFLICT (visitor_key) DO UPDATE SET
    user_id = COALESCE(EXCLUDED.user_id, public.user_telemetry_sessions.user_id),
    visit_count = GREATEST(public.user_telemetry_sessions.visit_count, EXCLUDED.visit_count),
    pwa_installed = public.user_telemetry_sessions.pwa_installed OR EXCLUDED.pwa_installed,
    device_platform = CASE
      WHEN EXCLUDED.device_platform <> 'unknown' THEN EXCLUDED.device_platform
      ELSE public.user_telemetry_sessions.device_platform
    END,
    country = COALESCE(EXCLUDED.country, public.user_telemetry_sessions.country),
    favorite_feature = COALESCE(EXCLUDED.favorite_feature, public.user_telemetry_sessions.favorite_feature),
    last_route = COALESCE(EXCLUDED.last_route, public.user_telemetry_sessions.last_route),
    features_used = CASE
      WHEN _clean_feature IS NOT NULL THEN
        jsonb_set(
          coalesce(public.user_telemetry_sessions.features_used, '{}'::jsonb),
          ARRAY[_clean_feature],
          to_jsonb(
            coalesce((public.user_telemetry_sessions.features_used ->> _clean_feature)::integer, 0) + 1
          ),
          true
        )
      ELSE public.user_telemetry_sessions.features_used
    END,
    last_seen_at = now(),
    updated_at = now();

  IF _uid IS NOT NULL THEN
    UPDATE public.profiles
    SET updated_at = now()
    WHERE id = _uid;
  END IF;
END;
$$;

GRANT EXECUTE ON FUNCTION public.sync_user_telemetry_heartbeat(text, integer, boolean, text, text, text, text)
  TO anon, authenticated;

-- 4. Public Verified Leaderboard RPC grounded in real settled picks & contest entries (no emails exposed)
CREATE OR REPLACE FUNCTION public.get_verified_prediction_leaderboard(limit_count integer DEFAULT 100)
RETURNS TABLE (
  user_id uuid,
  display_name text,
  avatar_url text,
  settled_picks integer,
  wins integer,
  losses integer,
  accuracy_pct numeric,
  current_streak integer,
  contest_score integer,
  community_tips_count integer,
  community_likes integer
)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  WITH settled_user_picks AS (
    SELECT
      up.user_id,
      coalesce(
        up.is_correct,
        CASE
          WHEN lower(coalesce(p.result, '')) IN ('won', 'win') THEN true
          WHEN lower(coalesce(p.result, '')) IN ('lost', 'loss') THEN false
          ELSE NULL
        END
      ) AS is_won,
      coalesce(p.match_date, up.created_at) AS event_at
    FROM public.user_predictions up
    LEFT JOIN public.predictions p ON p.id = up.prediction_id
  ),
  settled_history_picks AS (
    SELECT
      ph.user_id,
      ph.is_correct AS is_won,
      coalesce(ph.match_date, ph.created_at) AS event_at
    FROM public.predictions_history ph
    WHERE ph.is_correct IS NOT NULL
  ),
  settled_tip_picks AS (
    SELECT
      ct.user_id,
      CASE
        WHEN lower(coalesce(ct.result, '')) IN ('won', 'win') THEN true
        WHEN lower(coalesce(ct.result, '')) IN ('lost', 'loss') THEN false
        ELSE NULL
      END AS is_won,
      ct.created_at AS event_at
    FROM public.community_tips ct
    WHERE lower(coalesce(ct.result, '')) IN ('won', 'win', 'lost', 'loss')
  ),
  all_settled AS (
    SELECT user_id, is_won, event_at FROM settled_user_picks WHERE is_won IS NOT NULL
    UNION ALL
    SELECT user_id, is_won, event_at FROM settled_history_picks WHERE is_won IS NOT NULL
    UNION ALL
    SELECT user_id, is_won, event_at FROM settled_tip_picks WHERE is_won IS NOT NULL
  ),
  ranked_picks AS (
    SELECT
      user_id,
      is_won,
      row_number() OVER (PARTITION BY user_id ORDER BY event_at DESC) AS rn
    FROM all_settled
  ),
  first_loss AS (
    SELECT
      user_id,
      min(rn) AS loss_rn
    FROM ranked_picks
    WHERE is_won = false
    GROUP BY user_id
  ),
  pick_aggs AS (
    SELECT
      rp.user_id,
      count(*)::integer AS settled_picks,
      count(*) FILTER (WHERE rp.is_won = true)::integer AS wins,
      count(*) FILTER (WHERE rp.is_won = false)::integer AS losses,
      count(*) FILTER (
        WHERE rp.is_won = true AND rp.rn < coalesce(fl.loss_rn, 999999)
      )::integer AS current_streak
    FROM ranked_picks rp
    LEFT JOIN first_loss fl ON fl.user_id = rp.user_id
    GROUP BY rp.user_id
  ),
  contest_aggs AS (
    SELECT
      user_id,
      coalesce(sum(score), 0)::integer AS contest_score
    FROM public.contest_entries
    GROUP BY user_id
  ),
  tip_aggs AS (
    SELECT
      user_id,
      count(*)::integer AS community_tips_count,
      coalesce(sum(likes), 0)::integer AS community_likes
    FROM public.community_tips
    GROUP BY user_id
  ),
  candidate_users AS (
    SELECT user_id FROM pick_aggs
    UNION
    SELECT user_id FROM contest_aggs
    UNION
    SELECT user_id FROM tip_aggs
  )
  SELECT
    cu.user_id,
    coalesce(NULLIF(trim(pr.full_name), ''), 'PredictPro Analyst') AS display_name,
    pr.avatar_url,
    coalesce(pa.settled_picks, 0) AS settled_picks,
    coalesce(pa.wins, 0) AS wins,
    coalesce(pa.losses, 0) AS losses,
    CASE
      WHEN coalesce(pa.settled_picks, 0) > 0
      THEN round((pa.wins::numeric / pa.settled_picks::numeric) * 100, 1)
      ELSE 0
    END AS accuracy_pct,
    coalesce(pa.current_streak, 0) AS current_streak,
    coalesce(ca.contest_score, 0) AS contest_score,
    coalesce(ta.community_tips_count, 0) AS community_tips_count,
    coalesce(ta.community_likes, 0) AS community_likes
  FROM candidate_users cu
  LEFT JOIN public.profiles pr ON pr.id = cu.user_id
  LEFT JOIN pick_aggs pa ON pa.user_id = cu.user_id
  LEFT JOIN contest_aggs ca ON ca.user_id = cu.user_id
  LEFT JOIN tip_aggs ta ON ta.user_id = cu.user_id
  WHERE coalesce(pa.settled_picks, 0) > 0 OR coalesce(ca.contest_score, 0) > 0
  ORDER BY
    CASE WHEN coalesce(pa.settled_picks, 0) > 0 THEN 0 ELSE 1 END ASC,
    accuracy_pct DESC,
    wins DESC,
    contest_score DESC,
    community_likes DESC
  LIMIT GREATEST(1, LEAST(250, coalesce(limit_count, 100)));
$$;

GRANT EXECUTE ON FUNCTION public.get_verified_prediction_leaderboard(integer)
  TO anon, authenticated;
