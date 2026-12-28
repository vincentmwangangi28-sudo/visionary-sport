import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import React from 'react';
import fs from 'node:fs';
import path from 'node:path';
import { TrafficSubmissionHub } from '@/components/TrafficSubmissionHub';

describe('TrafficSubmissionHub & robots.txt discovery setup', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('exposes discover news and yandex sitemaps in public/robots.txt', () => {
    const robots = fs.readFileSync(path.resolve(process.cwd(), 'public/robots.txt'), 'utf-8');
    expect(robots).toContain('Allow: /sitemap-discover-news.xml');
    expect(robots).toContain('Sitemap: https://www.predictpro.guru/sitemap-index.xml');
    expect(robots).toContain('Sitemap: https://www.predictpro.guru/sitemap-discover-news.xml');
    expect(robots).toContain('Sitemap: https://www.predictpro.guru/sitemap-yandex.xml');
  });

  it('persists submission checklist toggles in localStorage', () => {
    const { unmount } = render(<TrafficSubmissionHub />);
    expect(screen.getByTestId('submission-checklist-progress')).toHaveTextContent('0 / 14 submitted');

    const bingCheckbox = screen.getByRole('checkbox', { name: /Mark Bing Webmaster Tools as submitted/i });
    fireEvent.click(bingCheckbox);
    expect(screen.getByTestId('submission-checklist-progress')).toHaveTextContent('1 / 14 submitted');

    unmount();
    render(<TrafficSubmissionHub />);
    expect(screen.getByTestId('submission-checklist-progress')).toHaveTextContent('1 / 14 submitted');
  });

  it('displays real per-engine HTTP statuses when pinging all 4 IndexNow engines', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        executedAt: '2026-12-28T11:00:00.000Z',
        data: {
          urlsSubmitted: 42,
          engineStatuses: [
            { id: 'indexnow', name: 'IndexNow Hub', endpoint: 'https://api.indexnow.org/indexnow', status: 'http_200', ok: true },
            { id: 'bing', name: 'Bing / DuckDuckGo', endpoint: 'https://www.bing.com/indexnow', status: 'http_202', ok: true },
            { id: 'yandex', name: 'Yandex', endpoint: 'https://yandex.com/indexnow', status: 'http_200', ok: true },
            { id: 'seznam', name: 'Seznam', endpoint: 'https://search.seznam.cz/indexnow', status: 'offline', ok: false },
          ],
        },
      }),
    } as Response);

    render(<TrafficSubmissionHub />);
    fireEvent.click(screen.getByTestId('multi-engine-ping-btn'));

    await waitFor(() => {
      expect(screen.getByTestId('multi-engine-ping-results')).toBeInTheDocument();
    });

    expect(fetchMock).toHaveBeenCalledWith('/api/indexing-cron?task=indexing');
    expect(screen.getByText('42 URLs submitted')).toBeInTheDocument();
    expect(screen.getByText('Bing / DuckDuckGo')).toBeInTheDocument();
    expect(screen.getByText('http_202')).toBeInTheDocument();
    expect(screen.getByText('offline')).toBeInTheDocument();
  });
});
