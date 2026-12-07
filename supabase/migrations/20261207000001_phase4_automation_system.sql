-- ============================================================================
-- PredictPro Phase 4: Autonomous Operations, Job Logs, Alerts & Daily Reports
-- ============================================================================
-- Non-destructive, idempotent schema addition.
-- Never truncates, drops, or deletes existing production football or user data.
-- ============================================================================

-- 1. Automation Job Runs (audit trail of every scheduled & manual Phase 4 job)
CREATE TABLE IF NOT EXISTS public.automation_job_runs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id text NOT NULL,
  job_name text NOT NULL,
  trigger_source text NOT NULL DEFAULT 'scheduler',
  status text NOT NULL CHECK (status IN ('idle', 'running', 'success', 'partial', 'skipped', 'paused_budget', 'error')),
  error_category text NOT NULL DEFAULT 'none',
  error_message text,
  records_processed integer NOT NULL DEFAULT 0,
  duration_ms integer NOT NULL DEFAULT 0,
  started_at timestamptz NOT NULL DEFAULT now(),
  finished_at timestamptz,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb
);

CREATE INDEX IF NOT EXISTS idx_automation_job_runs_job_started
  ON public.automation_job_runs (job_id, started_at DESC);

CREATE INDEX IF NOT EXISTS idx_automation_job_runs_status
  ON public.automation_job_runs (status, started_at DESC);

-- 2. Daily Automation Reports (1 row per UTC date)
CREATE TABLE IF NOT EXISTS public.daily_automation_reports (
  report_date date PRIMARY KEY,
  jobs_executed integer NOT NULL DEFAULT 0,
  successful_jobs integer NOT NULL DEFAULT 0,
  failed_jobs integer NOT NULL DEFAULT 0,
  skipped_jobs integer NOT NULL DEFAULT 0,
  records_updated integer NOT NULL DEFAULT 0,
  api_errors integer NOT NULL DEFAULT 0,
  database_errors integer NOT NULL DEFAULT 0,
  data_freshness jsonb NOT NULL DEFAULT '{}'::jsonb,
  outstanding_issues jsonb NOT NULL DEFAULT '[]'::jsonb,
  ai_summary text,
  generated_at timestamptz NOT NULL DEFAULT now()
);

-- 3. System Alerts (deduplicated notifications & acknowledgement tracking)
CREATE TABLE IF NOT EXISTS public.system_alerts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  alert_key text NOT NULL,
  severity text NOT NULL CHECK (severity IN ('warning', 'critical')),
  title text NOT NULL,
  message text NOT NULL,
  channel text NOT NULL DEFAULT 'dashboard_only',
  dispatched boolean NOT NULL DEFAULT false,
  acknowledged boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_system_alerts_created
  ON public.system_alerts (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_system_alerts_key_created
  ON public.system_alerts (alert_key, created_at DESC);

-- ============================================================================
-- Row-Level Security (Strict Admin Read Isolation; Writes via Service Role)
-- ============================================================================

ALTER TABLE public.automation_job_runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.daily_automation_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.system_alerts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS automation_job_runs_admin_read ON public.automation_job_runs;
CREATE POLICY automation_job_runs_admin_read
  ON public.automation_job_runs
  FOR SELECT
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS daily_automation_reports_admin_read ON public.daily_automation_reports;
CREATE POLICY daily_automation_reports_admin_read
  ON public.daily_automation_reports
  FOR SELECT
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS system_alerts_admin_read ON public.system_alerts;
CREATE POLICY system_alerts_admin_read
  ON public.system_alerts
  FOR SELECT
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

-- ============================================================================
-- Optional Supabase pg_cron + pg_net Keepalive Heartbeat Verification
-- (Safe no-op if pg_cron is unavailable on current Supabase tier)
-- ============================================================================
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_cron') THEN
    PERFORM cron.schedule(
      'predictpro-phase4-heartbeat-15m',
      '*/15 * * * *',
      $cron$
        SELECT public.record_site_heartbeat('pg_cron_phase4_15m', '{"phase": 4, "automation": "active"}'::jsonb);
      $cron$
    );
  END IF;
EXCEPTION
  WHEN OTHERS THEN
    RAISE NOTICE 'pg_cron extension unavailable in current tier; serverless cron & Node scheduler remain active.';
END $$;
