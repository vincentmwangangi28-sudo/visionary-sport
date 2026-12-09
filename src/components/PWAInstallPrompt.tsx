import React, { useState, useEffect } from 'react';
import { usePWAInstall } from '@/hooks/usePWAInstall';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Download,
  Smartphone,
  Share,
  PlusSquare,
  X,
  Zap,
  ShieldCheck,
  Sparkles,
  ChevronDown,
  ChevronUp,
  Monitor,
} from 'lucide-react';
import { toast } from 'sonner';

export const PWAInstallPrompt: React.FC = () => {
  const {
    isInstallable,
    isInstalled,
    isIOS,
    isDesktop,
    visitCount,
    shouldShowPrompt,
    install,
    dismissPrompt,
    openInstallModal,
  } = usePWAInstall();

  const [hasWaitedDelay, setHasWaitedDelay] = useState(false);
  const [showIOSSteps, setShowIOSSteps] = useState(false);
  const [isInstalling, setIsInstalling] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setHasWaitedDelay(true);
    }, 2500);
    return () => clearTimeout(timer);
  }, []);

  if (isInstalled || !shouldShowPrompt || !hasWaitedDelay) {
    return null;
  }

  const handleInstallClick = async () => {
    if (isInstallable) {
      setIsInstalling(true);
      const success = await install();
      setIsInstalling(false);
      if (success) {
        toast.success('PredictPro Intelligence installed successfully!');
        dismissPrompt(8760);
        return;
      }
    }
    if (isIOS) {
      setShowIOSSteps((prev) => !prev);
      return;
    }
    openInstallModal();
    dismissPrompt(168);
  };

  const handleDismiss = () => {
    dismissPrompt(48);
  };

  return (
    <aside
      role="dialog"
      aria-labelledby="pwa-prompt-title"
      aria-describedby="pwa-prompt-desc"
      className="fixed bottom-18 sm:bottom-6 left-3 right-3 sm:left-auto sm:right-6 z-50 sm:max-w-md w-auto animate-fade-in"
    >
      <div className="relative overflow-hidden rounded-2xl border border-primary/40 bg-card/95 backdrop-blur-xl p-4 sm:p-5 shadow-2xl ring-1 ring-primary/20">
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-primary via-emerald-500 to-teal-500" />

        <button
          type="button"
          onClick={handleDismiss}
          className="absolute top-2 right-2 min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-full text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring select-none cursor-pointer"
          aria-label="Dismiss install prompt"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>

        <div className="flex items-start gap-3">
          <div className="relative shrink-0">
            <img
              src="/icon-192.png"
              alt="PredictPro Intelligence Icon"
              className="w-12 h-12 rounded-xl border border-border shadow-md object-cover bg-background"
              onError={(e) => {
                (e.target as HTMLElement).style.display = 'none';
              }}
            />
          </div>

          <div className="flex-1 pr-8">
            <div className="flex items-center gap-1.5 mb-1 flex-wrap">
              <Badge
                variant="outline"
                className="text-[10px] font-black uppercase px-2 py-0.5 bg-primary/10 text-primary border-primary/30"
              >
                <Sparkles className="w-3 h-3 mr-1 inline" aria-hidden="true" /> Web App
              </Badge>
              <span className="text-[10px] text-muted-foreground font-semibold">
                Visit #{visitCount}
              </span>
            </div>
            <h3
              id="pwa-prompt-title"
              className="text-base font-black text-foreground tracking-tight leading-tight"
            >
              Install PredictPro Intelligence
            </h3>
            <p id="pwa-prompt-desc" className="text-xs text-muted-foreground mt-0.5 leading-relaxed">
              Add PredictPro to your Home Screen or Desktop Dock for fast standalone access to Expected Goals (xG) research.
            </p>
          </div>
        </div>

        <div className="mt-3 grid grid-cols-3 gap-2 py-2 border-y border-border/50 text-[11px]">
          <div className="flex flex-col items-center text-center p-1.5 rounded-lg bg-muted/30">
            <Zap className="w-3.5 h-3.5 text-primary mb-0.5" aria-hidden="true" />
            <span className="font-extrabold text-foreground leading-tight">1-Tap Launch</span>
            <span className="text-[9px] text-muted-foreground">Standalone</span>
          </div>
          <div className="flex flex-col items-center text-center p-1.5 rounded-lg bg-muted/30">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-500 mb-0.5" aria-hidden="true" />
            <span className="font-extrabold text-foreground leading-tight">Live Integrity</span>
            <span className="text-[9px] text-muted-foreground">Online Telemetry</span>
          </div>
          <div className="flex flex-col items-center text-center p-1.5 rounded-lg bg-muted/30">
            <Smartphone className="w-3.5 h-3.5 text-teal-500 mb-0.5" aria-hidden="true" />
            <span className="font-extrabold text-foreground leading-tight">Mobile Ready</span>
            <span className="text-[9px] text-muted-foreground">Home Screen</span>
          </div>
        </div>

        {showIOSSteps && (
          <div className="mt-3 p-3 rounded-xl bg-muted/50 border border-border/60 text-xs space-y-2 animate-fade-in">
            <div className="font-extrabold text-foreground flex items-center justify-between">
              <span>iOS Safari Steps</span>
            </div>
            <div className="space-y-1.5 text-muted-foreground text-[11px]">
              <div className="flex items-start gap-2">
                <span className="w-4 h-4 rounded-full bg-primary/20 text-primary flex items-center justify-center font-bold text-[10px] shrink-0 mt-0.5">
                  1
                </span>
                <span>
                  Tap <strong>Share</strong> <Share className="inline w-3 h-3 text-primary mx-0.5" aria-hidden="true" /> on the Safari toolbar.
                </span>
              </div>
              <div className="flex items-start gap-2">
                <span className="w-4 h-4 rounded-full bg-primary/20 text-primary flex items-center justify-center font-bold text-[10px] shrink-0 mt-0.5">
                  2
                </span>
                <span>
                  Select <strong>&quot;Add to Home Screen&quot;</strong>{' '}
                  <PlusSquare className="inline w-3 h-3 text-primary mx-0.5" aria-hidden="true" />.
                </span>
              </div>
              <div className="flex items-start gap-2">
                <span className="w-4 h-4 rounded-full bg-emerald-500/20 text-emerald-600 flex items-center justify-center font-bold text-[10px] shrink-0 mt-0.5">
                  3
                </span>
                <span>
                  Tap <strong>Add</strong> to complete setup.
                </span>
              </div>
            </div>
          </div>
        )}

        <div className="mt-3.5 flex items-center gap-2">
          <Button
            type="button"
            variant="default"
            size="sm"
            onClick={handleInstallClick}
            disabled={isInstalling}
            className="flex-1 gap-1.5 font-black text-xs shadow-md bg-primary hover:bg-primary/90 text-primary-foreground min-h-[44px] cursor-pointer"
            id="pwa-prompt-install-btn"
          >
            {isInstallable ? (
              <>
                <Download className="w-4 h-4" aria-hidden="true" />
                <span>
                  {isInstalling
                    ? 'Installing...'
                    : isDesktop
                    ? 'Install Desktop App'
                    : 'Add to Home Screen'}
                </span>
              </>
            ) : isIOS ? (
              <>
                <Smartphone className="w-4 h-4" aria-hidden="true" />
                <span>{showIOSSteps ? 'Hide Instructions' : 'Install on iPhone / iPad'}</span>
                {showIOSSteps ? (
                  <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                )}
              </>
            ) : isDesktop ? (
              <>
                <Monitor className="w-4 h-4" aria-hidden="true" />
                <span>Install Guide</span>
              </>
            ) : (
              <>
                <Download className="w-4 h-4" aria-hidden="true" />
                <span>Install Guide</span>
              </>
            )}
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleDismiss}
            className="font-bold text-xs text-muted-foreground hover:text-foreground min-h-[44px] px-3 shrink-0 border-border/60"
            id="pwa-prompt-dismiss-btn"
          >
            Maybe Later
          </Button>
        </div>
      </div>
    </aside>
  );
};

export { PWAInstallToast } from '@/components/PWAInstallToast';
export default PWAInstallPrompt;
