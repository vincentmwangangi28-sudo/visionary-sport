import React, { useState, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import {
  Smartphone,
  Download,
  Share,
  X,
  CheckCircle2,
  PlusSquare,
  Zap,
  ShieldCheck,
  Monitor,
  ExternalLink,
  Copy,
  Check,
} from 'lucide-react';
import { usePWAInstall } from '@/hooks/usePWAInstall';
import { Button } from '@/components/ui/button';

const toast = {
  success: (msg: string, opts?: Record<string, unknown>) =>
    import('sonner').then(({ toast: t }) => t.success(msg, opts)).catch(() => {}),
};

export const PWAInstallButton: React.FC = () => {
  const {
    isInstallable,
    isInstalled,
    isIOS,
    isAndroid,
    isDesktop,
    isInIframe,
    install,
  } = usePWAInstall();

  const [showModal, setShowModal] = useState(false);
  const [activeTab, setActiveTab] = useState<'mobile' | 'desktop'>(() =>
    isDesktop ? 'desktop' : 'mobile'
  );
  const [installing, setInstalling] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    setActiveTab(isDesktop ? 'desktop' : 'mobile');
  }, [isDesktop]);

  useEffect(() => {
    if (!showModal) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowModal(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showModal]);

  const handleNativeOrModalInstall = useCallback(
    async (preferredTab?: 'mobile' | 'desktop') => {
      if (preferredTab) {
        setActiveTab(preferredTab);
      }
      if (isInstallable) {
        setInstalling(true);
        const accepted = await install();
        setInstalling(false);
        if (accepted) {
          toast.success('PredictPro Intelligence installed successfully!');
          setShowModal(false);
          return;
        }
      }
      setShowModal(true);
    },
    [isInstallable, install]
  );

  useEffect(() => {
    const onOpenModal = async () => {
      if (isInstallable) {
        setInstalling(true);
        const accepted = await install();
        setInstalling(false);
        if (accepted) {
          toast.success('PredictPro Intelligence installed successfully!');
          return;
        }
      }
      setShowModal(true);
    };
    window.addEventListener('predictpro:open-pwa-install-modal', onOpenModal);
    return () => window.removeEventListener('predictpro:open-pwa-install-modal', onOpenModal);
  }, [isInstallable, install]);

  const handleCopyInstallUrl = () => {
    const url = 'https://www.predictpro.guru/?install=1';
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard
        .writeText(url)
        .then(() => {
          setCopiedLink(true);
          toast.success('Copied PredictPro App link to clipboard!');
          setTimeout(() => setCopiedLink(false), 2500);
        })
        .catch(() => {});
    }
  };

  const modalContent = showModal ? (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pwa-install-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          setShowModal(false);
        }
      }}
      className="fixed inset-0 z-[9995] flex items-center justify-center bg-black/75 backdrop-blur-sm p-3 sm:p-4 overflow-y-auto"
    >
      <div className="w-full max-w-lg rounded-2xl border border-border bg-card p-5 sm:p-6 text-foreground shadow-2xl space-y-4 my-auto">
        {/* Modal Header */}
        <div className="flex items-start justify-between gap-3 pb-3 border-b border-border">
          <div className="flex items-center gap-3">
            <img
              src="/icon-192.png"
              alt="PredictPro Intelligence App Icon"
              className="h-12 w-12 rounded-xl border border-border object-cover bg-primary/10 shrink-0"
            />
            <div>
              <h3 id="pwa-install-modal-title" className="text-base sm:text-lg font-extrabold text-foreground">
                Install PredictPro Intelligence
              </h3>
              <p className="text-xs text-muted-foreground">
                Install as a standalone Progressive Web App via your browser — no extra executable downloads required.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowModal(false)}
            aria-label="Close install app dialog"
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center text-muted-foreground hover:text-foreground rounded-lg hover:bg-muted transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* 1-Click Native Browser Install Banner */}
        {isInstallable && (
          <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-extrabold text-emerald-950 dark:text-emerald-200 flex items-center gap-1.5">
                <Zap className="w-4 h-4" aria-hidden="true" /> Native Browser Install Ready
              </span>
              <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-emerald-900/15 text-emerald-950 dark:bg-emerald-500/20 dark:text-emerald-200">
                {isDesktop ? 'Desktop App' : 'Mobile App'}
              </span>
            </div>
            <Button
              type="button"
              disabled={installing}
              onClick={() => handleNativeOrModalInstall()}
              data-testid="modal-native-oneclick-install-btn"
              className="w-full min-h-[44px] font-bold text-xs sm:text-sm gap-2 bg-emerald-800 hover:bg-emerald-900 text-white cursor-pointer"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              <span>
                {installing
                  ? 'Installing PredictPro Intelligence...'
                  : isDesktop
                  ? 'Install Desktop Web App (1-Click)'
                  : 'Add to Home Screen Now (1-Click)'}
              </span>
            </Button>
          </div>
        )}

        {/* Platform Switcher Tabs */}
        <div
          role="tablist"
          aria-label="Choose device platform"
          className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-muted border border-border"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'mobile'}
            onClick={() => setActiveTab('mobile')}
            data-testid="download-tab-mobile"
            className={`min-h-[44px] py-2 px-3 rounded-lg text-xs font-extrabold flex items-center justify-center gap-1.5 transition-all select-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
              activeTab === 'mobile'
                ? 'bg-card text-foreground shadow-xs border border-border'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <Smartphone className="w-3.5 h-3.5 text-emerald-500" aria-hidden="true" />
            <span>Mobile (Android &amp; iOS)</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'desktop'}
            onClick={() => setActiveTab('desktop')}
            data-testid="download-tab-desktop"
            className={`min-h-[44px] py-2 px-3 rounded-lg text-xs font-extrabold flex items-center justify-center gap-1.5 transition-all select-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
              activeTab === 'desktop'
                ? 'bg-card text-foreground shadow-xs border border-border'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <Monitor className="w-3.5 h-3.5 text-primary" aria-hidden="true" />
            <span>Desktop (Chrome / Edge / Safari)</span>
          </button>
        </div>

        {/* TAB 1: MOBILE */}
        {activeTab === 'mobile' && (
          <div className="space-y-3 text-xs">
            <div
              className={`rounded-xl border p-3.5 space-y-2 ${
                isAndroid
                  ? 'border-emerald-500/40 bg-emerald-500/10'
                  : 'border-border bg-muted/30'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="font-extrabold text-foreground flex items-center gap-1.5">
                  <Smartphone className="w-4 h-4 text-emerald-500" aria-hidden="true" />
                  <span>Android (Chrome / Edge / Samsung Internet)</span>
                </div>
                {isAndroid && (
                  <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-emerald-900/15 text-emerald-950 dark:bg-emerald-500/20 dark:text-emerald-200">
                    Current Device
                  </span>
                )}
              </div>
              <ol className="list-decimal list-inside space-y-1.5 text-muted-foreground text-[11px]">
                <li>
                  Open the browser menu (<strong className="text-foreground">⋮</strong>) at the top-right of Chrome or Edge.
                </li>
                <li>
                  Tap <strong className="text-foreground">Install app</strong> or <strong className="text-foreground">Add to Home screen</strong>.
                </li>
                <li>
                  Confirm <strong className="text-foreground">Install</strong> for a dedicated app icon with standalone launch.
                </li>
              </ol>
            </div>

            <div
              className={`rounded-xl border p-3.5 space-y-2 ${
                isIOS ? 'border-primary/40 bg-primary/10' : 'border-border bg-muted/30'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="font-extrabold text-foreground flex items-center gap-1.5">
                  <Share className="w-4 h-4 text-primary" aria-hidden="true" />
                  <span>iPhone &amp; iPad (Safari)</span>
                </div>
                {isIOS && (
                  <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-primary/20 text-primary">
                    Current Device
                  </span>
                )}
              </div>
              <ol className="list-decimal list-inside space-y-1.5 text-muted-foreground text-[11px]">
                <li>
                  In Safari, tap the <strong className="text-foreground">Share</strong> icon{' '}
                  <Share className="w-3 h-3 inline text-primary" aria-hidden="true" /> on the navigation bar.
                </li>
                <li>
                  Scroll down and select{' '}
                  <strong className="text-foreground inline-flex items-center gap-1">
                    Add to Home Screen <PlusSquare className="w-3 h-3 inline text-primary" aria-hidden="true" />
                  </strong>
                  .
                </li>
                <li>
                  Tap <strong className="text-foreground">Add</strong> in the top-right corner to launch in full-screen app mode.
                </li>
              </ol>
            </div>
          </div>
        )}

        {/* TAB 2: DESKTOP */}
        {activeTab === 'desktop' && (
          <div className="space-y-3 text-xs">
            <div className="rounded-xl border border-primary/35 bg-primary/5 p-3.5 space-y-2.5">
              <div className="font-extrabold text-foreground flex items-center gap-1.5">
                <Monitor className="w-4 h-4 text-primary" aria-hidden="true" />
                <span>In-Browser Desktop App Installation</span>
              </div>
              <p className="text-[11px] text-muted-foreground leading-relaxed">
                Install PredictPro Intelligence directly from your browser without downloading external scripts or installers:
              </p>
              <ul className="list-disc list-inside space-y-1.5 text-muted-foreground text-[11px]">
                <li>
                  <strong className="text-foreground">Chrome, Edge &amp; Brave:</strong> Click the{' '}
                  <strong className="text-foreground">Install PredictPro Intelligence</strong> icon on the right side of the address bar, or open menu (<strong className="text-foreground">⋮</strong> / <strong className="text-foreground">⋯</strong>) → <strong className="text-foreground">Apps → Install this site as an app</strong>.
                </li>
                <li>
                  <strong className="text-foreground">Safari on macOS:</strong> Choose{' '}
                  <strong className="text-foreground">File → Add to Dock…</strong> from the top menu bar.
                </li>
              </ul>

              {isInIframe && (
                <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-2.5 flex items-center justify-between gap-2 text-[11px]">
                  <span className="text-muted-foreground">
                    Preview frame active — open directly in a new tab to trigger browser installation:
                  </span>
                  <a
                    href="/?install=1"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 px-3 py-2 min-h-[44px] rounded-md bg-amber-500 text-slate-950 font-bold shrink-0"
                  >
                    <span>Open Tab</span>
                    <ExternalLink className="w-3 h-3" aria-hidden="true" />
                  </a>
                </div>
              )}
            </div>

            <div className="rounded-xl border border-border bg-muted/20 p-3 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="font-bold text-foreground">Open on another device</div>
                <div className="text-[11px] text-muted-foreground truncate">
                  Copy the direct PredictPro Intelligence link for mobile installation:
                </div>
              </div>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={handleCopyInstallUrl}
                className="min-h-[44px] px-3 text-xs font-bold gap-1.5 shrink-0 cursor-pointer"
              >
                {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-500" aria-hidden="true" /> : <Copy className="w-3.5 h-3.5" aria-hidden="true" />}
                <span>{copiedLink ? 'Copied' : 'Copy Link'}</span>
              </Button>
            </div>
          </div>
        )}

        {/* Verified Capabilities */}
        <div className="rounded-xl border border-border bg-muted/20 p-3 space-y-1.5 text-xs">
          <div className="font-bold text-foreground">Included in the Installed App:</div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5 text-[11px] text-muted-foreground">
            <div className="flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" aria-hidden="true" />
              <span>1-Tap Standalone Launch</span>
            </div>
            <div className="flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-500 shrink-0" aria-hidden="true" />
              <span>Saved Clubs &amp; Articles</span>
            </div>
            <div className="flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" aria-hidden="true" />
              <span>Clean Offline Notice</span>
            </div>
          </div>
        </div>

        <div className="flex justify-end pt-1">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setShowModal(false)}
            className="min-h-[44px] px-4 text-xs font-semibold cursor-pointer"
          >
            Close
          </Button>
        </div>
      </div>
    </div>
  ) : null;

  return (
    <>
      {!isInstalled && (
        <button
          type="button"
          onClick={() => handleNativeOrModalInstall()}
          data-testid="navbar-download-app-btn"
          aria-haspopup="dialog"
          aria-expanded={showModal}
          aria-label="Install App — Add PredictPro Intelligence to your Mobile or Desktop"
          title="Install App — Add PredictPro Intelligence to Mobile or Desktop"
          className="inline-flex min-h-[44px] px-3 rounded-lg text-xs font-bold items-center justify-center gap-1.5 bg-emerald-800 hover:bg-emerald-900 text-white dark:bg-emerald-800 dark:hover:bg-emerald-700 dark:text-white border border-emerald-900 dark:border-emerald-600 transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 focus-visible:ring-offset-background cursor-pointer select-none whitespace-nowrap shrink-0"
        >
          <Download className="h-3.5 w-3.5 shrink-0 pointer-events-none" aria-hidden="true" />
          <span className="inline sm:hidden leading-none pointer-events-none">App</span>
          <span className="hidden sm:inline leading-none pointer-events-none">Install App</span>
        </button>
      )}

      {modalContent && typeof document !== 'undefined'
        ? createPortal(modalContent, document.body)
        : modalContent}
    </>
  );
};

export const HomeDownloadAppBanner: React.FC = () => {
  const {
    isInstallable,
    isInstalled,
    isIOS,
    isDesktop,
    install,
    shouldShowPrompt,
    dismissPrompt,
    openInstallModal,
  } = usePWAInstall();

  const handleInstallAction = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (accepted) {
        toast.success('PredictPro Intelligence installed successfully!');
        return;
      }
    }
    openInstallModal();
  };

  if (isInstalled || !shouldShowPrompt) {
    return null;
  }

  return (
    <section
      aria-label="Install PredictPro Intelligence App"
      data-testid="home-download-app-banner"
      className="container mx-auto max-w-7xl px-4 sm:px-6 pt-4"
    >
      <div className="rounded-xl border border-emerald-500/35 bg-gradient-to-r from-emerald-500/10 via-card to-primary/10 p-3.5 sm:p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3.5 shadow-2xs">
        <div className="flex items-start sm:items-center gap-3 min-w-0">
          <div className="h-10 w-10 rounded-xl bg-emerald-800 text-white flex items-center justify-center shrink-0 shadow-xs">
            {isDesktop ? (
              <Monitor className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Smartphone className="h-5 w-5" aria-hidden="true" />
            )}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs sm:text-sm font-extrabold text-foreground">
                Install PredictPro Intelligence — Mobile &amp; Desktop
              </span>
              <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-md bg-emerald-900/15 text-emerald-950 dark:bg-emerald-500/20 dark:text-emerald-200">
                Progressive Web App
              </span>
            </div>
            <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">
              Add to your phone Home Screen or Desktop Dock for standalone launch and fast access to team stats, Expected Goals (xG), and saved articles.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Button
            type="button"
            size="sm"
            onClick={handleInstallAction}
            data-testid="home-banner-download-app-btn"
            className="min-h-[44px] px-4 text-xs font-bold gap-1.5 bg-emerald-800 hover:bg-emerald-900 text-white shadow-xs cursor-pointer"
          >
            {isDesktop ? (
              <Monitor className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Smartphone className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>
              {isInstallable
                ? 'Install App (1-Click)'
                : isIOS
                ? 'Install on iPhone / iPad'
                : 'How to Install App'}
            </span>
          </Button>

          <button
            type="button"
            onClick={() => dismissPrompt(72)}
            aria-label="Hide app install banner"
            title="Dismiss"
            className="min-h-[44px] min-w-[44px] rounded-lg inline-flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </section>
  );
};
