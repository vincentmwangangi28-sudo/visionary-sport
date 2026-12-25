import React, { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ShieldCheck, RefreshCw, Activity } from 'lucide-react';
import {
  fetchPrivacyAnalyticsSummary,
  PRIVACY_ANALYTICS_EVENT_TYPES,
  type PrivacyAnalyticsEventType,
  type PrivacyAnalyticsSummaryResponse,
} from '@/services/privacyAnalyticsService';

const EVENT_LABELS: Record<PrivacyAnalyticsEventType, string> = {
  homepage_view: 'Homepage Views',
  match_centre_view: 'Match Centre Views',
  team_profile_view: 'Team Profile Views',
  player_profile_view: 'Player Profile Views',
  competition_view: 'Competition Views',
  article_view: 'Research Article Views',
  beyond_scoreline_view: 'Beyond the Scoreline Views',
  search_query: 'Unified Search Queries',
  favourite_add: 'Favourites & Bookmarks Added',
  pwa_prompt_shown: 'PWA Prompts Shown',
  pwa_install_accepted: 'PWA Installs Accepted',
  ad_requested: 'Ad Slot Requests',
  ad_filled: 'Ad Slot Fills',
  ad_unfilled: 'Ad Slot Unfilled',
  ad_fallback: 'Ad Fallback Cards',
  ad_viewable: 'MRC Viewable Impressions',
};

interface AdminPrivacyAnalyticsCardProps {
  accessToken?: string | null;
}

export const AdminPrivacyAnalyticsCard: React.FC<AdminPrivacyAnalyticsCardProps> = ({
  accessToken,
}) => {
  const [summary, setSummary] = useState<PrivacyAnalyticsSummaryResponse['summary'] | null>(null);
  const [loading, setLoading] = useState(true);

  const loadSummary = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchPrivacyAnalyticsSummary(accessToken);
      setSummary(data);
    } finally {
      setLoading(false);
    }
  }, [accessToken]);

  useEffect(() => {
    void loadSummary();
  }, [loadSummary]);

  return (
    <Card className="border-emerald-500/30 bg-card shadow-sm" data-testid="admin-privacy-analytics-card">
      <CardHeader className="pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-emerald-500" aria-hidden="true" />
            <CardTitle className="text-base font-bold">
              Privacy-Conscious Aggregate Analytics
            </CardTitle>
            <Badge
              variant="outline"
              className="text-[10px] border-emerald-500/30 bg-emerald-500/10 text-emerald-500"
            >
              Zero PII
            </Badge>
          </div>
          <CardDescription className="text-xs mt-1">
            Cookieless, non-identifying counter totals across the {PRIVACY_ANALYTICS_EVENT_TYPES.length} platform telemetry events. No IP addresses, user IDs, or personal search strings are stored.
          </CardDescription>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={loadSummary}
          disabled={loading}
          className="h-8 gap-1.5 text-xs shrink-0"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
          Refresh Counters
        </Button>
      </CardHeader>

      <CardContent className="space-y-4">
        {loading && !summary ? (
          <div className="py-8 text-center text-xs text-muted-foreground">
            Loading aggregate counters...
          </div>
        ) : !summary ? (
          <div className="py-8 text-center text-xs text-muted-foreground border border-dashed rounded-xl">
            Aggregate analytics endpoint requires an active administrator token or has not yet received events.
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border bg-muted/30 px-4 py-2.5 text-xs">
              <div className="flex items-center gap-2">
                <Activity className="h-4 w-4 text-emerald-500" aria-hidden="true" />
                <span>
                  Total Recorded Events:{' '}
                  <strong className="font-mono">{summary.totalEvents.toLocaleString()}</strong>
                </span>
              </div>
              <span className="text-[11px] text-muted-foreground font-mono">
                Last Updated: {new Date(summary.lastUpdated).toLocaleString()}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {PRIVACY_ANALYTICS_EVENT_TYPES.map((eventKey) => (
                <div
                  key={eventKey}
                  className="rounded-lg border border-border/70 bg-muted/20 px-3 py-2.5 flex items-center justify-between gap-2"
                >
                  <span className="text-xs font-medium text-foreground truncate">
                    {EVENT_LABELS[eventKey]}
                  </span>
                  <span className="font-mono text-sm font-bold text-emerald-500 tabular-nums">
                    {(summary.totals[eventKey] || 0).toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
};
