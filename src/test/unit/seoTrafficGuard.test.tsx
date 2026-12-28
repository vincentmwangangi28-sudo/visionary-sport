import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import {
  buildUtmUrl,
  isOrganicSearchReferrer,
  recordSessionPageview,
  shouldSoftenIntrusiveAds,
} from '@/utils/seoTrafficGuard';
import { TelegramPromoBanner } from '@/components/TelegramPromoBanner';

describe('seoTrafficGuard & owned traffic alerts funnel', () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
  });

  it('recognizes organic search and AI-answer referrers accurately', () => {
    expect(isOrganicSearchReferrer('https://www.google.com/search?q=arsenal+xg')).toBe(true);
    expect(isOrganicSearchReferrer('https://www.google.co.ke/')).toBe(true);
    expect(isOrganicSearchReferrer('https://www.bing.com/search?q=epl')).toBe(true);
    expect(isOrganicSearchReferrer('https://www.perplexity.ai/search/123')).toBe(true);
    expect(isOrganicSearchReferrer('https://chatgpt.com/')).toBe(true);
    expect(isOrganicSearchReferrer('https://duckduckgo.com/')).toBe(true);
    expect(isOrganicSearchReferrer('https://t.me/predictproAi')).toBe(false);
    expect(isOrganicSearchReferrer('')).toBe(false);
  });

  it('softens intrusive ads only on the first pageview of an organic session', () => {
    Object.defineProperty(document, 'referrer', {
      value: 'https://www.google.com/search?q=premier+league+predictions',
      configurable: true,
    });

    const first = recordSessionPageview('/premier-league-predictions');
    expect(first.isOrganicSession).toBe(true);
    expect(first.pageviews).toBe(1);
    expect(shouldSoftenIntrusiveAds(first)).toBe(true);

    const sameRouteRepeat = recordSessionPageview('/premier-league-predictions');
    expect(sameRouteRepeat.pageviews).toBe(1);
    expect(shouldSoftenIntrusiveAds(sameRouteRepeat)).toBe(true);

    const second = recordSessionPageview('/live');
    expect(second.isOrganicSession).toBe(true);
    expect(second.pageviews).toBe(2);
    expect(shouldSoftenIntrusiveAds(second)).toBe(false);

    Object.defineProperty(document, 'referrer', { value: '', configurable: true });
  });

  it('appends clean UTM attribution parameters', () => {
    const tagged = buildUtmUrl('https://www.predictpro.guru/', {
      source: 'whatsapp',
      medium: 'share',
      campaign: 'matchday_alerts',
      content: 'hero_strip',
    });
    expect(tagged).toContain('utm_source=whatsapp');
    expect(tagged).toContain('utm_medium=share');
    expect(tagged).toContain('utm_campaign=matchday_alerts');
    expect(tagged).toContain('utm_content=hero_strip');
  });

  it('renders Telegram and WhatsApp UTM links and persists 7-day dismissal', () => {
    render(<TelegramPromoBanner />);
    const telegramLink = screen.getByTestId('alerts-telegram-link');
    const whatsappLink = screen.getByTestId('alerts-whatsapp-link');

    expect(telegramLink).toHaveAttribute('href', 'https://t.me/predictproAi?start=web_matchday_alerts');
    expect(whatsappLink.getAttribute('href')).toContain('https://wa.me/?text=');
    expect(whatsappLink.getAttribute('href')).toContain('utm_source%3Dwhatsapp');

    fireEvent.click(screen.getByLabelText('Dismiss matchday alerts bar'));
    expect(screen.queryByTestId('matchday-alerts-funnel')).not.toBeInTheDocument();
    expect(window.localStorage.getItem('pp_telegram_banner_dismissed_until')).toBeTruthy();
  });

  it('supports match-specific share URLs and campaign UTM tags', () => {
    render(
      <TelegramPromoBanner
        shareUrl="https://www.predictpro.guru/predict/arsenal-vs-chelsea"
        shareTitle="Arsenal vs Chelsea xG preview"
        campaign="match_preview"
        content="arsenal-vs-chelsea"
      />
    );
    expect(screen.getByTestId('alerts-telegram-link')).toHaveAttribute(
      'href',
      'https://t.me/predictproAi?start=web_match_preview'
    );
    const waHref = screen.getByTestId('alerts-whatsapp-link').getAttribute('href') || '';
    expect(waHref).toContain('arsenal-vs-chelsea');
    expect(waHref).toContain('utm_campaign%3Dmatch_preview');
    expect(waHref).toContain('utm_content%3Darsenal-vs-chelsea');
  });
});
