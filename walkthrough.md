# Security Summary

PredictPro underwent a comprehensive security, performance, and accessibility audit targeting client-side script execution boundaries, DOM injection vectors, HTTP/HTML Content Security Policy (CSP) parity, and third-party dependency exposure.

## Key Security Findings & Remediations

1. **Permissive Content Security Policy & Missing Script Execution Guardrails**
   - **Finding**: `index.html`, `public/_headers`, `vercel.json`, and `src/server/apiRouter.ts` previously allowed `'unsafe-inline'`, `'unsafe-eval'`, broad `http:`/`ws:` schemes (in `apiRouter.ts`), and `frame-ancestors *`, leaving script execution overly permissive and allowing clickjacking framing. Additionally, placing `frame-ancestors` or conflicting directives inside `<meta>` CSP can produce browser warnings.
   - **Remediation**:
     - Replaced permissive `default-src` wildcards with strict directives (`default-src 'self'`, `object-src 'none'`, `base-uri 'self'`, `form-action 'self' https://checkout.stripe.com`, `worker-src 'self' blob:`).
     - Eliminated `'unsafe-eval'` and removed `'unsafe-inline'` from production `script-src`, using exact SHA-256 hashes for the bootstrap inline `<script>` blocks alongside explicit Google AdSense and GA4 HTTPS script origins.
     - Enforced `frame-ancestors 'self'` and `X-Frame-Options: SAMEORIGIN` in HTTP headers (`public/_headers`, `vercel.json`, `src/server/apiRouter.ts`), while omitting `frame-ancestors` from the HTML `<meta>` CSP tag for browser compliance.
     - Restricted `apiRouter.ts` production transport directives strictly to `https:` and `wss:`.

2. **Lack of Trusted Types Protection Against DOM-Based XSS**
   - **Finding**: No `require-trusted-types-for 'script'` enforcement or `default` TrustedTypePolicy existed to intercept untrusted DOM sink writes (`innerHTML`, `script.src`, `script.textContent`).
   - **Remediation**:
     - Created `src/lib/trustedTypes.ts` and initialized `initTrustedTypesPolicy()` at application startup in `src/main.tsx`.
     - Added strict origin allowlisting for `createScriptURL` (permitting only first-party relative/same-origin paths and verified Google AdSense/Tag Manager HTTPS origins while blocking `javascript:`, `data:`, `http:`, and unknown hosts), HTML attribute/tag sanitization in `createHTML`, and strict JSON-LD-only validation in `createScript`.
     - Enabled `require-trusted-types-for 'script'; trusted-types default goog#html googlesyndication#default 'allow-duplicates';` across HTML `<meta>` and HTTP response headers.

3. **Unescaped DOM Injection Sinks (`dangerouslySetInnerHTML` and Dynamic CSS Rules)**
   - **Finding**: `src/components/ui/chart.tsx` injected raw CSS strings via `dangerouslySetInnerHTML` without identifier or color value allowlisting, creating a CSS injection vector if untrusted chart configuration values were supplied. JSON-LD components (`FooterFAQ.tsx`, `Testimonials.tsx`, `Shop.tsx`) also used `dangerouslySetInnerHTML`.
   - **Remediation**:
     - Eliminated `dangerouslySetInnerHTML` from `ChartStyle` (`src/components/ui/chart.tsx`), implementing `sanitizeChartIdentifier` and `sanitizeChartColor` allowlist validators and rendering `<style>{cssText}</style>`.
     - Created `src/lib/safeJsonLd.ts` to escape `<`, `>`, `&`, and Unicode line separators (`\u2028`, `\u2029`) and replaced `dangerouslySetInnerHTML` across `FooterFAQ.tsx`, `Testimonials.tsx`, and `Shop.tsx`.
     - Replaced `innerHTML` emptiness inspection in `src/components/AdBanner.tsx` with `childNodes.length === 0`.

4. **Server SDK Decoupling & Dependency Audit**
   - **Finding**: `src/server/footballDataEngine.ts` imported `./cronScheduler.ts`, causing server-only `@google/genai` SDK code to enter client bundles. Running `bun audit` also identified transitive build-tool advisories (`micromatch`, `postcss-selector-parser`, `yaml`) and major-version advisories on `react-router` (v6 vs v7) and `zod` (v3 vs v4).
   - **Remediation**:
     - Decoupled `cronScheduler` via `registerCronStatusProvider()` so server-only AI dependencies remain isolated to Node/serverless execution.
     - Kept `react-router-dom` v6 and `zod` v3 stable to preserve schema resolver and router compatibility without breaking runtime routes; documented major-version upgrade paths for scheduled maintenance.

---

## PoC Verification

All remediations were verified via automated unit tests in `src/test/unit/lighthouseAuditRepairVerification.test.tsx`, `npm run typecheck`, `npm run lint`, and `npm run build`:

1. **CSS Injection Breakout Prevention (`ChartStyle`)**:
   - Verified `sanitizeChartColor('red; } body { background: url(javascript:alert(1))')` and `'expression(alert(1))'` return `null`.
   - Verified `buildSafeChartCss` strips unsafe selectors (`chart-test" onclick="alert(1)` -> `chart`), drops malicious keys (`bad;key`), rejects injected CSS rules, and preserves safe color tokens (`#10b981`, `var(--primary)`).
2. **Script Breakout Prevention (`safeJsonLd`)**:
   - Verified `safeJsonLd({ headline: '</script><script>alert(1)</script> & Analysis' })` escapes `<`/`>`/`&` into `\u003c`/`\u003e`/`\u0026` while remaining 100% valid for `JSON.parse()`.
3. **Trusted Types Sink Validation**:
   - Verified `isAllowedScriptUrl` rejects `javascript:alert(1)`, `http://pagead2.googlesyndication.com/...`, and untrusted third-party HTTPS domains, while allowing same-origin `/assets/...` and `https://pagead2.googlesyndication.com/...`.
   - Verified `sanitizeTrustedHtml` strips `<script>` tags, `onclick=` handlers, and `javascript:` URLs.
4. **CSP Parity & Header Verification**:
   - Verified `index.html`, `public/_headers`, `vercel.json`, and `src/server/apiRouter.ts` omit `'unsafe-eval'`, enforce `object-src 'none'`, `base-uri 'self'`, and `require-trusted-types-for 'script'`, enforce `frame-ancestors 'self'` in HTTP headers, and keep client bundles free of `@google/genai`.
