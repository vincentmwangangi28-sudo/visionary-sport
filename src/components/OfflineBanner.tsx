import React, { useState, useEffect } from 'react';
import { useNetworkStatus } from '@/hooks/useNetworkStatus';
import { WifiOff, RefreshCw, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

export const OfflineBanner: React.FC = () => {
  const { isOffline, syncOfflineData, isSyncing } = useNetworkStatus();
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (!isOffline) {
      setDismissed(false);
    }
  }, [isOffline]);

  if (!isOffline || dismissed) {
    return null;
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="sticky top-0 z-50 w-full bg-amber-950/95 border-b border-amber-500/35 backdrop-blur-md px-4 py-2.5 text-amber-100 shadow-md"
    >
      <div className="container mx-auto max-w-7xl flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="p-1.5 rounded-md bg-amber-500/20 text-amber-300 flex-shrink-0">
            <WifiOff className="h-4 w-4" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-bold text-white">You are currently offline</span>
              <Badge
                variant="outline"
                className="bg-amber-500/20 text-amber-200 border-amber-500/40 text-[10px] py-0 px-1.5 font-mono"
              >
                Live Updates Paused
              </Badge>
            </div>
            <p className="text-amber-100/80 text-[11px] mt-0.5">
              Live match scores and real-time API feeds require an active connection. Offline fallback prevents stale match data from appearing as live.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-shrink-0">
          <Button
            size="sm"
            variant="outline"
            className="min-h-[44px] px-3 text-xs border-amber-500/40 hover:bg-amber-500/20 text-amber-100 gap-1.5"
            onClick={() => {
              if (navigator.onLine) {
                syncOfflineData();
              } else {
                window.location.reload();
              }
            }}
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isSyncing ? 'animate-spin' : ''}`} aria-hidden="true" />
            Retry Connection
          </Button>
          <button
            type="button"
            onClick={() => setDismissed(true)}
            aria-label="Dismiss offline banner"
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center text-amber-200/80 hover:text-white rounded-lg hover:bg-amber-500/15 transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
};
