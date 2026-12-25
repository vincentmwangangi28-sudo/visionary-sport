import { useState, useEffect } from 'react';
import { X, Send, Share2 } from 'lucide-react';
import { buildUtmUrl } from '@/utils/seoTrafficGuard';

const DISMISS_KEY = 'pp_telegram_banner_dismissed_until';
const DISMISS_DURATION_MS = 7 * 24 * 60 * 60 * 1000;
const TELEGRAM_BASE_URL = 'https://t.me/predictproAi';

export interface TelegramPromoBannerProps {
  shareUrl?: string;
  shareTitle?: string;
  campaign?: string;
  content?: string;
  message?: string;
  className?: string;
}

function readIsDismissed(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    const raw = window.localStorage.getItem(DISMISS_KEY);
    if (!raw) return false;
    const until = Number.parseInt(raw, 10);
    return Number.isFinite(until) && Date.now() < until;
  } catch {
    return false;
  }
}

export const TelegramPromoBanner = ({
  shareUrl = 'https://www.predictpro.guru/',
  shareTitle = 'Daily football xG forecasts, score matrices & live stats on PredictPro',
  campaign = 'matchday_alerts',
  content,
  message = 'Get daily xG previews before kickoff on Telegram or share with friends on WhatsApp.',
  className = '',
}: TelegramPromoBannerProps = {}) => {
  const [dismissed, setDismissed] = useState(true);

  useEffect(() => {
    setDismissed(readIsDismissed());
  }, []);

  const dismiss = () => {
    try {
      window.localStorage.setItem(DISMISS_KEY, String(Date.now() + DISMISS_DURATION_MS));
    } catch {
      // Ignore storage errors
    }
    setDismissed(true);
  };

  if (dismissed) return null;

  const telegramUrl = `${TELEGRAM_BASE_URL}?start=${encodeURIComponent(`web_${campaign}`)}`;
  const taggedShareUrl = buildUtmUrl(shareUrl, {
    source: 'whatsapp',
    medium: 'share',
    campaign,
    content,
  });
  const whatsappShareUrl = `https://wa.me/?text=${encodeURIComponent(`${shareTitle}: ${taggedShareUrl}`)}`;

  return (
    <aside
      aria-label="Daily Matchday Alerts"
      data-testid="matchday-alerts-funnel"
      className={`w-full rounded-xl border border-border bg-card px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2.5 text-xs ${className}`}
    >
      <div className="flex items-center gap-2 min-w-0 flex-1">
        <Send className="h-4 w-4 text-sky-600 dark:text-sky-400 shrink-0" aria-hidden="true" />
        <p className="text-foreground/90 truncate">
          <strong className="font-semibold text-foreground">Free Matchday Alerts:</strong>{' '}
          <span className="text-muted-foreground">{message}</span>
        </p>
      </div>

      <div className="flex items-center gap-1.5 shrink-0">
        <a
          href={telegramUrl}
          target="_blank"
          rel="noopener noreferrer"
          data-testid="alerts-telegram-link"
          className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-sky-700 hover:bg-sky-800 text-white font-semibold transition-colors whitespace-nowrap"
        >
          <Send className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>Join Telegram</span>
        </a>
        <a
          href={whatsappShareUrl}
          target="_blank"
          rel="noopener noreferrer"
          data-testid="alerts-whatsapp-link"
          className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-emerald-600/40 bg-emerald-600/10 hover:bg-emerald-600/20 text-emerald-900 dark:text-emerald-200 font-semibold transition-colors whitespace-nowrap"
        >
          <Share2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>Share on WhatsApp</span>
        </a>
        <button
          type="button"
          onClick={dismiss}
          aria-label="Dismiss matchday alerts bar"
          className="inline-flex items-center justify-center h-8 w-8 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    </aside>
  );
};
