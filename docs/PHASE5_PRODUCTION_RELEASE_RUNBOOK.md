# PredictPro Intelligence — Phase 5 Production Release Runbook

## 1. Hosting & Runtime Architecture (Render Node.js Web Service)

- **Service Type**: Render Web Service (`render.yaml`) running Node.js on port `3000` (`server.ts` compiled to `dist-server/server.mjs`).
- **Build Command**: `npm install && npm run build`
  - Runs `vite build`, generates sitemaps (`sitemap-index.xml`, `sitemap.xml`, `sitemap-matches.xml`, `sitemap-core.xml`, `sitemap-leagues.xml`, `sitemap-blog.xml`, `sitemap-discover-news.xml`, `sitemap-yandex.xml`), generates RSS/Atom feeds (`rss.xml`, `feed.xml`, `feed-predictions.xml`), prerenders canonical SEO HTML shells, runs the AdSense policy audit (`scripts/audit-adsense-policy.mjs`), and compiles the Node server bundle (`dist-server/server.mjs`).
- **Start Command**: `npm start` (`node dist-server/server.mjs`)
- **Health Check Endpoint**: `/api/health`
- **Production Static Directory**: `./dist`

## 2. Environment Variables Required in Render Dashboard

Configure these in **Render Dashboard -> Service -> Environment** (never commit secrets or prefix private keys with `VITE_`):

### Public Client Variables (`VITE_*` safe for browser bundle)
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY` (or `VITE_SUPABASE_PUBLISHABLE_KEY`)

### Server-Only Secrets & Runtime Variables
- `NODE_ENV=production`
- `SITE_URL=https://www.predictpro.guru`
- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`
- `CRON_SECRET` (shared secret for `/api/analytics/summary`, `/api/automation*`, and cron routes)
- `GEMINI_API_KEY` (server-side AI Football Research Assistant)
- `API_FOOTBALL_KEY` / `FOOTBALL_DATA_API_KEY` / `SPORTMONKS_API_KEY` (as provisioned)
- `PAGESPEED_API_KEY` (optional, enables live PageSpeed v5 queries in `/api/pagespeed-insights`)
- Optional Phase 4 alerting vars: `ALERT_WEBHOOK_URL`, `RESEND_API_KEY`, `ADMIN_ALERT_EMAIL`, `ALERT_FROM_EMAIL`, `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`

## 3. Supabase Authentication URL Configuration

Verify inside **Supabase Dashboard -> Authentication -> URL Configuration**:
- **Site URL**: `https://www.predictpro.guru`
- **Additional Redirect URLs**: `https://www.predictpro.guru/**`

Ensure Google OAuth providers and email confirmations never point to the misspelled `predicpro.guru` domain.

## 4. Pre-Deployment Verification Checklist

Run locally or in CI before merging to `main`:

```bash
npm run typecheck
npm run lint
npm run audit:seo
npm run audit:adsense
npm run test
npm run build
```

Verify post-build static artifacts exist inside `./dist/`:
- `dist/manifest.json`
- `dist/offline.html`
- `dist/sw.js`
- `dist/ads.txt`
- `dist/robots.txt`
- `dist/sitemap-index.xml`, `dist/sitemap.xml`, `dist/sitemap-matches.xml`, `dist/sitemap-core.xml`, `dist/sitemap-blog.xml`, `dist/sitemap-leagues.xml`
- `dist/rss.xml`, `dist/feed.xml`, `dist/feed-predictions.xml`

## 5. Post-Deploy Smoke Checks

After Render marks the deployment **Live**:

1. **Core & Health**
   - `GET https://www.predictpro.guru/api/health` -> HTTP `200` JSON with `status: "ok"`
   - `GET https://www.predictpro.guru/` -> HTTP `200` with `<title>PredictPro Intelligence | Global Football Statistics & Analytics</title>`
   - `GET https://www.predictpro.guru/offline.html` and `/manifest.json` -> HTTP `200`
2. **Cookieless Telemetry & Auth Gate**
   - `POST https://www.predictpro.guru/api/analytics/event` with valid `{"eventType":"homepage_view"}` -> HTTP `202`
   - `GET https://www.predictpro.guru/api/analytics/summary` without credentials -> HTTP `401`
3. **Educational Routes & Governance**
   - Verify `/live`, `/match-centre`, `/teams`, `/player-centre`, `/football-explorer`, `/beyond-the-scoreline`, `/beyond-the-scoreline/01-the-xg-detective`, `/model-transparency`, `/editorial-policy`, `/about`, `/contact`, `/privacy`, `/terms`, `/cookies` all load cleanly on mobile (`375px`) and desktop (`1280px+`).

## 6. External Console & Launch Tasks (Outside Repository)

Complete these directly in external provider dashboards after production deploy:
1. **Google Search Console**: Verify domain ownership (`www.predictpro.guru`) and submit `https://www.predictpro.guru/sitemap-index.xml`, `https://www.predictpro.guru/sitemap.xml`, and `https://www.predictpro.guru/sitemap-matches.xml`.
2. **Google AdSense Dashboard**: Confirm `https://www.predictpro.guru/ads.txt` resolves cleanly and request site review once production deploy is live.
3. **Render & GitHub Actions**: Confirm `.github/workflows` uptime/cron workflows have matching `CRON_SECRET` repository secrets so scheduled match/standings syncs stay active 24/7.
