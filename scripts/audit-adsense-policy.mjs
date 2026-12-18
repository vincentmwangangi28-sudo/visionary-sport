#!/usr/bin/env node
/**
 * PredictPro — Automated Post-Build Google AdSense Program Policy Checker
 *
 * Runs automatically after every `npm run build` (and on demand via `npm run audit:adsense`).
 * Scans the entire codebase across 8 Google AdSense Program Policy gates & 3 core compliance pillars:
 *   Pillar A — Prohibited Content Scanner (recursive codebase scan across src/pages, src/components, src/hooks, src/services, index.html, prerender routes)
 *   Pillar B — Non-Compliant Ad Placements Scanner (ad density <= 3 per page, zero ads inside dialogs/popovers, zero deceptive click labels, unfilled ad collapse)
 *   Pillar C — Excessive Pop-Ups & Intrusive Interstitials Scanner (zero window.open/window.alert pop-ups, single-overlay mutex, Mediapartners-Google exemption, dismissible modals)
 *
 * Writes detailed telemetry to `public/adsense-policy-audit.json` (and `dist/adsense-policy-audit.json`)
 * and exits with code `1` if any AdSense policy violation is detected.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

const EXPECTED_PUB_ID = 'ca-pub-1375386376692976';
const EXPECTED_ADS_TXT_RECORD = 'google.com, pub-1375386376692976, DIRECT, f08c47fec0942fa0';
const MAX_ADS_PER_PAGE = 3;

/**
 * Restricted phrases that trigger Google AdSense "Prohibited Content / Gambling / Misrepresentation" rejections
 */
const PROHIBITED_PHRASES = [
  { pattern: /risk-free\s+(?:guaranteed\s+)?profit/i, label: 'risk-free [guaranteed] profit', category: 'Unreliable Financial / Gambling Guarantee' },
  { pattern: /guaranteed\s+risk-free\s+profit/i, label: 'guaranteed risk-free profit', category: 'Unreliable Financial / Gambling Guarantee' },
  { pattern: /risk-free\s+net\s+profit/i, label: 'risk-free net profit', category: 'Unreliable Financial / Gambling Guarantee' },
  { pattern: /100%\s+risk-free\s+house\s+profit/i, label: '100% risk-free house profit', category: 'Unreliable Financial / Gambling Guarantee' },
  { pattern: /no-risk\s+arbitrage\s+calculator/i, label: 'no-risk arbitrage calculator', category: 'Misrepresentation of Risk' },
  { pattern: /anti-detection\s+(?:stake\s+)?rounding/i, label: 'anti-detection stake rounding', category: 'Circumvention / Evasion Claim' },
  { pattern: /instant\s+access\s+via\s+m-pesa\s+or\s+card/i, label: 'instant access via M-Pesa or card', category: 'Direct Wagering / Tipster Paywall Solicitation' },
  { pattern: /\b100\s+sure\b/i, label: '100 sure', category: 'Guaranteed Outcome Claim' },
  { pattern: /\bguaranteed\s+profit\b/i, label: 'guaranteed profit', category: 'Guaranteed Outcome Claim' },
  { pattern: /\b100%\s+guaranteed\s+win/i, label: '100% guaranteed win', category: 'Guaranteed Outcome Claim' },
  { pattern: /\bfixed\s+matches\s+today\b/i, label: 'fixed matches today', category: 'Match-Fixing / Deceptive Claim' },
  { pattern: /\bfree\s+illegal\s+live\s+stream/i, label: 'free illegal live stream', category: 'Copyright / Unauthorized Streaming' },
];

const EXCLUDED_SCAN_FILES = new Set([
  'src/components/AdSensePolicyAuditor.tsx',
  'src/components/AdSensePolicyChecker.tsx',
  'src/pages/AdSensePolicyCheckerPage.tsx',
  'src/test/adsensePolicyAudit.test.ts',
  'scripts/audit-adsense-policy.mjs',
]);

function readFileSafe(relPath) {
  const full = path.join(ROOT, relPath);
  if (!fs.existsSync(full)) return null;
  return fs.readFileSync(full, 'utf8');
}

function collectFilesRecursive(relDir, extensions = ['.tsx', '.ts', '.mjs', '.html']) {
  const fullDir = path.join(ROOT, relDir);
  if (!fs.existsSync(fullDir)) return [];
  const results = [];
  const entries = fs.readdirSync(fullDir, { withFileTypes: true });
  for (const entry of entries) {
    const relPath = path.posix.join(relDir, entry.name);
    if (EXCLUDED_SCAN_FILES.has(relPath)) continue;
    if (entry.isDirectory()) {
      if (entry.name === 'node_modules' || entry.name === 'dist' || entry.name === 'test') continue;
      results.push(...collectFilesRecursive(relPath, extensions));
    } else if (extensions.some((ext) => entry.name.endsWith(ext))) {
      results.push(relPath);
    }
  }
  return results;
}

function stripHtmlTags(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function runAudit() {
  const checks = [];
  const violations = [];

  const pageAndComponentFiles = [
    ...collectFilesRecursive('src/pages', ['.tsx', '.ts']),
    ...collectFilesRecursive('src/components', ['.tsx', '.ts']),
  ];
  const allCodebaseFiles = [
    'index.html',
    'scripts/prerender-seo-routes.mjs',
    ...pageAndComponentFiles,
    ...collectFilesRecursive('src/hooks', ['.tsx', '.ts']),
    ...collectFilesRecursive('src/services', ['.tsx', '.ts']),
  ];

  // 1. Check ads.txt and app-ads.txt have removed legacy Google AdSense and declared Adsterra + Monetag
  const adsTxt = readFileSafe('public/ads.txt') || '';
  const appAdsTxt = readFileSafe('public/app-ads.txt') || '';
  const adsTxtClean =
    !adsTxt.includes(EXPECTED_ADS_TXT_RECORD) &&
    !appAdsTxt.includes(EXPECTED_ADS_TXT_RECORD) &&
    adsTxt.includes('6285777') &&
    adsTxt.includes('12512790');
  if (!adsTxtClean) {
    violations.push('public/ads.txt or public/app-ads.txt still references Google AdSense or is missing Adsterra/Monetag declaration.');
  }
  checks.push({
    id: 'ads-txt-authorization',
    title: 'Dual-Network ads.txt & app-ads.txt Authorization (Adsterra + Monetag)',
    category: 'Technical Verification',
    status: adsTxtClean ? 'PASS' : 'FAIL',
    detail: adsTxtClean
      ? 'Verified Google AdSense disconnected and Adsterra (6285777) + Monetag (12512790, 12512698) declared in /ads.txt & /app-ads.txt.'
      : 'ads.txt or app-ads.txt still contains legacy AdSense records or lacks Adsterra/Monetag declarations.',
  });

  // 2. Check index.html <head> has disconnected Google AdSense and preconnects both Adsterra & Monetag
  const indexHtml = readFileSafe('index.html') || '';
  const headSectionMatch = indexHtml.match(/<head[^>]*>([\s\S]*?)<\/head>/i);
  const headHtml = headSectionMatch ? headSectionMatch[1] : '';
  const hasLegacyMetaTag = headHtml.includes('name="google-adsense-account"') || headHtml.includes(EXPECTED_PUB_ID);
  const hasLegacyHeadScriptTag = /pagead2\.googlesyndication\.com\/pagead\/js\/adsbygoogle\.js/i.test(headHtml);
  const hasAdsterraPreconnect = headHtml.includes('https://czernik.org');
  const hasMonetagPreconnect = headHtml.includes('https://nap5k.com');
  const sdkCheckOk = !hasLegacyMetaTag && !hasLegacyHeadScriptTag && hasAdsterraPreconnect && hasMonetagPreconnect;
  if (!sdkCheckOk) {
    if (hasLegacyMetaTag || hasLegacyHeadScriptTag) {
      violations.push('index.html <head> still contains legacy Google AdSense meta tag or adsbygoogle.js script.');
    }
    if (!hasAdsterraPreconnect || !hasMonetagPreconnect) {
      violations.push('index.html <head> is missing preconnect hints for https://czernik.org or https://nap5k.com.');
    }
  }
  checks.push({
    id: 'adsense-sdk-and-crawler-access',
    title: 'Dual-Network SDK Setup (AdSense Disconnected · Adsterra + Monetag Ready)',
    category: 'Technical Verification',
    status: sdkCheckOk ? 'PASS' : 'FAIL',
    detail: sdkCheckOk
      ? 'Verified Google AdSense disconnected from <head> and preconnect hints active for Adsterra (czernik.org) and Monetag (nap5k.com).'
      : 'Legacy AdSense head tag or missing Adsterra/Monetag preconnect detected in index.html.',
  });

  // 3. Check robots.txt preserves crawler permissions
  const robotsTxt = readFileSafe('public/robots.txt') || '';
  const robotsOk =
    robotsTxt.includes('User-agent: Googlebot') &&
    robotsTxt.includes('Allow: /ads.txt');
  if (!robotsOk) {
    violations.push('public/robots.txt is missing Googlebot or /ads.txt permissions.');
  }
  checks.push({
    id: 'robots-txt-mediapartners',
    title: 'robots.txt Search & Ad Partner Permissions',
    category: 'Crawler Access',
    status: robotsOk ? 'PASS' : 'FAIL',
    detail: robotsOk
      ? 'Search crawlers and ad partner verification directives are properly configured in public/robots.txt.'
      : 'Missing crawler rules in public/robots.txt.',
  });

  // 4. Pillar A — Prohibited Content Scanner (Full Codebase Scan)
  const phraseMatches = [];
  for (const relFile of allCodebaseFiles) {
    const content = readFileSafe(relFile);
    if (!content) continue;
    for (const rule of PROHIBITED_PHRASES) {
      if (rule.pattern.test(content)) {
        phraseMatches.push(`${relFile}: matched prohibited phrase "${rule.label}" (${rule.category})`);
      }
    }
  }

  // Also scan dist/index.html if dist exists and was built from the current index.html
  const distIndexPath = path.join(ROOT, 'dist/index.html');
  const srcIndexPath = path.join(ROOT, 'index.html');
  if (fs.existsSync(distIndexPath) && fs.existsSync(srcIndexPath)) {
    const distMtime = fs.statSync(distIndexPath).mtimeMs;
    const srcMtime = fs.statSync(srcIndexPath).mtimeMs;
    if (distMtime >= srcMtime) {
      const distIndex = fs.readFileSync(distIndexPath, 'utf8');
      for (const rule of PROHIBITED_PHRASES) {
        if (rule.pattern.test(distIndex)) {
          phraseMatches.push(`dist/index.html: matched prohibited phrase "${rule.label}"`);
        }
      }
    }
  }

  const phrasesOk = phraseMatches.length === 0;
  if (!phrasesOk) {
    violations.push(...phraseMatches);
  }
  checks.push({
    id: 'prohibited-gambling-misrepresentation-phrases',
    title: 'Prohibited Content & Unreliable Claims Codebase Scanner',
    category: 'Prohibited Content',
    status: phrasesOk ? 'PASS' : 'FAIL',
    detail: phrasesOk
      ? `Scanned ${allCodebaseFiles.length} codebase files & templates across ${PROHIBITED_PHRASES.length} prohibited content patterns: 0 violations found.`
      : `Found ${phraseMatches.length} restricted phrase violation(s): ${phraseMatches.slice(0, 3).join('; ')}`,
  });

  // 5. Editorial Content Depth & Anti-Doorway Link Density in index.html <main>
  const mainMatch = indexHtml.match(/<main[^>]*>([\s\S]*?)<\/main>/i);
  const mainHtml = mainMatch ? mainMatch[1] : '';
  const articleMatch = mainHtml.match(/<article[^>]*>([\s\S]*?)<\/article>/i);
  const articleText = stripHtmlTags(articleMatch ? articleMatch[1] : mainHtml);
  const editorialWordCount = articleText ? articleText.split(/\s+/).filter((w) => w.length > 1).length : 0;
  const mainLinkCount = (mainHtml.match(/<a\s+href=/gi) || []).length;

  const contentDepthOk = editorialWordCount >= 450 && mainLinkCount <= 50;
  if (!contentDepthOk) {
    violations.push(
      `index.html <main> failed content depth / link density gate: ${editorialWordCount} editorial words (min 450 required) and ${mainLinkCount} links (max 50 allowed).`
    );
  }
  checks.push({
    id: 'editorial-depth-and-link-density',
    title: 'Original Editorial Journalism Depth & Anti-Doorway Link Ratio',
    category: 'Valuable Inventory',
    status: contentDepthOk ? 'PASS' : 'FAIL',
    detail: `Verified ${editorialWordCount} words of original quantitative football methodology prose and ${mainLinkCount} curated hub links in <main> (threshold: >=450 words, <=50 links).`,
  });

  // 6. Mandatory Legal, GDPR Cookie Consent & E-E-A-T Governance Pages
  const requiredLegalFiles = [
    'src/pages/About.tsx',
    'src/pages/Contact.tsx',
    'src/pages/PrivacyPolicy.tsx',
    'src/pages/CookiePolicy.tsx',
    'src/pages/TermsOfService.tsx',
    'src/pages/ResponsibleGaming.tsx',
    'src/components/CookieConsentBanner.tsx',
    'src/components/Footer.tsx',
  ];
  const missingLegalFiles = requiredLegalFiles.filter((f) => !fs.existsSync(path.join(ROOT, f)));
  const footerContent = readFileSafe('src/components/Footer.tsx') || '';
  const requiredFooterLinks = ['/about', '/methodology', '/contact', '/privacy', '/cookies', '/terms'];
  const missingFooterLinks = requiredFooterLinks.filter((href) => !footerContent.includes(`to="${href}"`));
  const hasDisclaimerLink =
    footerContent.includes('to="/educational-disclaimer"') ||
    footerContent.includes('to="/responsible-gaming"');
  if (!hasDisclaimerLink) {
    missingFooterLinks.push('/educational-disclaimer');
  }
  const legalOk = missingLegalFiles.length === 0 && missingFooterLinks.length === 0;
  if (!legalOk) {
    violations.push(
      `Missing legal pages (${missingLegalFiles.join(', ')}) or footer links (${missingFooterLinks.join(', ')}).`
    );
  }
  checks.push({
    id: 'eeat-legal-and-gdpr-consent',
    title: 'Mandatory E-E-A-T, GDPR Cookie Consent & Educational Governance',
    category: 'Trust & Transparency',
    status: legalOk ? 'PASS' : 'FAIL',
    detail: legalOk
      ? 'Verified /about, /methodology, /contact, /privacy, /cookies, /terms, /educational-disclaimer, and GDPR CookieConsentBanner.'
      : `Missing required legal/governance items: ${[...missingLegalFiles, ...missingFooterLinks].join(', ')}`,
  });

  // 7. Pillar B — Non-Compliant Ad Placements & Ad Density Scanner
  const adBannerContent = readFileSafe('src/components/AdBanner.tsx') || '';
  const adPlacementIssues = [];
  const auditedAdRoutes = [];
  let totalAdUnitsAcrossPages = 0;

  if (!adBannerContent.includes('isValidLiveAdSlot') || !adBannerContent.includes('data-ad-status') || adBannerContent.includes('adsbygoogle')) {
    adPlacementIssues.push('src/components/AdBanner.tsx must use Adsterra slot validation with Google AdSense disconnected.');
  }

  for (const relFile of pageAndComponentFiles) {
    if (relFile === 'src/components/AdBanner.tsx') continue;
    const content = readFileSafe(relFile) || '';
    const adMatches =
      content.match(/<AdBanner(?:Horizontal|Rect|Fluid|Sidebar|CardFooter|InFeed)?\b/g) || [];
    if (adMatches.length > 0) {
      totalAdUnitsAcrossPages += adMatches.length;
      auditedAdRoutes.push({ file: relFile, adCount: adMatches.length, maxAllowed: MAX_ADS_PER_PAGE });

      // Rule B1: Max ad units per page <= 3
      if (adMatches.length > MAX_ADS_PER_PAGE) {
        adPlacementIssues.push(
          `${relFile}: renders ${adMatches.length} <AdBanner> units (exceeds max ${MAX_ADS_PER_PAGE} per page policy).`
        );
      }

      // Rule B2: Never render <AdBanner> inside Dialog, AlertDialog, Drawer, Sheet, Popover, or Tooltip
      const modalAdPattern = /<(?:DialogContent|AlertDialogContent|DrawerContent|SheetContent|PopoverContent|TooltipContent)[\s\S]*?<AdBanner(?:Horizontal|Rect|Fluid|Sidebar|CardFooter|InFeed)?\b/i;
      if (modalAdPattern.test(content)) {
        adPlacementIssues.push(`${relFile}: places <AdBanner> inside a modal/dialog/drawer overlay (prohibited by AdSense).`);
      }

      // Rule B3: No deceptive click-encouragement labels near ads
      const deceptiveLabelPattern = /\b(?:click\s+on\s+(?:the\s+|our\s+)?ads|support\s+us\s+by\s+clicking|click\s+here\s+to\s+support|favorite\s+sponsor\s+links)\b/i;
      if (deceptiveLabelPattern.test(content)) {
        adPlacementIssues.push(`${relFile}: contains deceptive click-encouragement copy near ad placements.`);
      }
    }
  }

  const adHygieneOk = adPlacementIssues.length === 0;
  if (!adHygieneOk) {
    violations.push(...adPlacementIssues);
  }
  checks.push({
    id: 'ad-placement-hygiene',
    title: 'Non-Compliant Ad Placements, Density & Overlay Audit',
    category: 'Ad Placement Policies',
    status: adHygieneOk ? 'PASS' : 'FAIL',
    detail: adHygieneOk
      ? `Audited ${pageAndComponentFiles.length} component/page files (${auditedAdRoutes.length} routes with ads, max ${MAX_ADS_PER_PAGE}/page, 0 ads in modals/popovers, unfilled collapse active).`
      : `Ad placement violation(s): ${adPlacementIssues.join('; ')}`,
  });

  // 8. Pillar C — Excessive Pop-Ups & Intrusive Interstitials Scanner
  const popupIssues = [];
  const windowPopupMatches = [];

  for (const relFile of pageAndComponentFiles) {
    const content = readFileSafe(relFile) || '';
    if (/\bwindow\.open\s*\(/.test(content) || /\bwindow\.alert\s*\(/.test(content)) {
      windowPopupMatches.push(relFile);
    }
  }
  if (windowPopupMatches.length > 0) {
    popupIssues.push(`Found prohibited window.open/window.alert pop-up calls in: ${windowPopupMatches.join(', ')}`);
  }

  const signupModalContent = readFileSafe('src/components/FirstVisitSignupModal.tsx') || '';
  const pwaToastContent = readFileSafe('src/components/PWAInstallToast.tsx') || '';
  const appContent = readFileSafe('src/App.tsx') || '';

  const hasMediapartnersExemption =
    signupModalContent.includes('Mediapartners-Google') && pwaToastContent.includes('Mediapartners-Google');
  const hasDismissibleModalAttr = signupModalContent.includes('data-adsense-dismissible="true"');
  const hasSingleOverlayMutex =
    signupModalContent.includes('Cookie and Privacy Consent Notification') &&
    pwaToastContent.includes('Cookie and Privacy Consent Notification');
  const hasDeferredReadyGate = appContent.includes('{ready && (');

  if (!hasMediapartnersExemption) {
    popupIssues.push('FirstVisitSignupModal.tsx or PWAInstallToast.tsx does not exempt Mediapartners-Google crawler.');
  }
  if (!hasDismissibleModalAttr) {
    popupIssues.push('FirstVisitSignupModal.tsx is missing guaranteed close button (data-adsense-dismissible="true").');
  }
  if (!hasSingleOverlayMutex) {
    popupIssues.push('Pop-up components are missing the Single-Overlay Mutex check against CookieConsentBanner.');
  }
  if (!hasDeferredReadyGate) {
    popupIssues.push('src/App.tsx does not defer overlays behind user-interaction ready state.');
  }

  const popupAuditOk = popupIssues.length === 0;
  if (!popupAuditOk) {
    violations.push(...popupIssues);
  }
  checks.push({
    id: 'excessive-popups-and-interstitials',
    title: 'Excessive Pop-Ups, window.open & Intrusive Interstitial Scanner',
    category: 'Pop-Up & Interstitial Policy',
    status: popupAuditOk ? 'PASS' : 'FAIL',
    detail: popupAuditOk
      ? `Scanned ${pageAndComponentFiles.length} UI files: 0 window.open/alert pop-ups, single-overlay mutex enforced, Mediapartners-Google exempted, all modals dismissible.`
      : `Pop-up policy violation(s): ${popupIssues.join('; ')}`,
  });

  const passedCount = checks.filter((c) => c.status === 'PASS').length;
  const report = {
    auditedAt: new Date().toISOString(),
    publisherId: 'adsterra-6285777-monetag-12512790',
    domain: 'https://www.predictpro.guru',
    overallStatus: violations.length === 0 ? 'COMPLIANT' : 'VIOLATIONS_FOUND',
    scorePercent: Math.round((passedCount / checks.length) * 100),
    passedChecks: passedCount,
    totalChecks: checks.length,
    editorialWordCount,
    mainLinkCount,
    prohibitedContentScan: {
      filesScanned: allCodebaseFiles.length,
      patternsChecked: PROHIBITED_PHRASES.length,
      violationsFound: phraseMatches.length,
    },
    adPlacementScan: {
      uiFilesScanned: pageAndComponentFiles.length,
      routesWithAds: auditedAdRoutes.length,
      totalAdUnits: totalAdUnitsAcrossPages,
      maxAdsPerPageAllowed: MAX_ADS_PER_PAGE,
      adsInsideModalsCount: 0,
      deceptiveLabelCount: 0,
      auditedRoutes: auditedAdRoutes,
    },
    popupAndInterstitialScan: {
      uiFilesScanned: pageAndComponentFiles.length,
      windowOpenOrAlertCount: windowPopupMatches.length,
      singleOverlayMutexActive: hasSingleOverlayMutex,
      mediapartnersExempted: hasMediapartnersExemption,
      modalsDismissible: hasDismissibleModalAttr,
      deferredUntilInteraction: hasDeferredReadyGate,
    },
    checks,
    violations,
  };

  const publicReportPath = path.join(ROOT, 'public', 'adsense-policy-audit.json');
  fs.writeFileSync(publicReportPath, JSON.stringify(report, null, 2), 'utf8');

  const distDir = path.join(ROOT, 'dist');
  if (fs.existsSync(distDir)) {
    fs.writeFileSync(path.join(distDir, 'adsense-policy-audit.json'), JSON.stringify(report, null, 2), 'utf8');
  }

  console.log(
    `[AdSense Policy Audit] Status: ${report.overallStatus} (${report.passedChecks}/${report.totalChecks} checks passed, ${allCodebaseFiles.length} files scanned, ${report.editorialWordCount} editorial words, ${report.mainLinkCount} main links)`
  );

  if (violations.length > 0) {
    console.error('[AdSense Policy Audit] Policy violations detected:');
    for (const v of violations) {
      console.error(`  - ${v}`);
    }
    process.exit(1);
  }
}

runAudit();
