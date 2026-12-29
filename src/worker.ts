/**
 * Cloudflare Worker Entrypoint (Static Assets + /api/* & /mcp Serverless Router)
 * Supports `npx wrangler deploy` for project `predictpro`.
 */
import {
  onRequest as handleApiRequest,
  syncCloudflareEnvToProcess,
} from '../functions/api/[[path]]';
import mcpHandler from './api/mcp';

export interface Env {
  ASSETS?: {
    fetch: (request: Request | string) => Promise<Response>;
  };
  [key: string]: unknown;
}

const ADSTERRA_FRAME_CSP =
  "default-src 'none'; script-src 'self' 'unsafe-inline' 'unsafe-eval' https:; style-src 'unsafe-inline' https:; img-src https: data: blob:; font-src https: data:; media-src https: data: blob:; connect-src https:; frame-src https:; base-uri 'none'; object-src 'none'; form-action 'none'; frame-ancestors 'self';";

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    syncCloudflareEnvToProcess(env);
    const url = new URL(request.url);

    // 0. Canonicalize apex predictpro.guru -> https://www.predictpro.guru (301) now that both
    //    domains are active in Cloudflare. Preserve API, MCP, Adsterra frame, SW, and OAuth callbacks.
    const isApexHost = url.hostname.toLowerCase() === 'predictpro.guru';
    const isReadMethod = request.method === 'GET' || request.method === 'HEAD';
    const isOAuthCallback =
      url.searchParams.has('code') ||
      url.searchParams.has('access_token') ||
      url.searchParams.has('error_description');
    const isExcludedPath =
      url.pathname.startsWith('/api/') ||
      url.pathname === '/mcp' ||
      url.pathname === '/sw.js' ||
      url.pathname === '/adsterra-frame' ||
      url.pathname === '/adsterra-frame.html';
    if (isApexHost && isReadMethod && !isOAuthCallback && !isExcludedPath) {
      return Response.redirect(
        `https://www.predictpro.guru${url.pathname}${url.search}`,
        301
      );
    }

    // 1. Handle /mcp agentic protocol discovery
    if (url.pathname === '/mcp' || url.pathname === '/api/a2a') {
      try {
        return await mcpHandler(request);
      } catch {
        return new Response(JSON.stringify({ error: 'MCP handler error' }), {
          status: 500,
          headers: { 'Content-Type': 'application/json' },
        });
      }
    }

    // 2. Handle all /api/* serverless endpoints
    if (url.pathname.startsWith('/api/')) {
      try {
        return await handleApiRequest({ request, env });
      } catch {
        return new Response(JSON.stringify({ error: 'API handler error' }), {
          status: 500,
          headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
        });
      }
    }

    // 3. Enforce single isolated CSP header strictly on the sandboxed Adsterra banner frame.
    //    Handle both /adsterra-frame.html and /adsterra-frame (Cloudflare's html_handling strips .html).
    if (
      (url.pathname === '/adsterra-frame.html' || url.pathname === '/adsterra-frame') &&
      env.ASSETS
    ) {
      const targetUrl = new URL('/adsterra-frame', request.url);
      let assetRes = await env.ASSETS.fetch(targetUrl.toString());
      if (assetRes.status === 307 || assetRes.status === 308 || assetRes.status === 404) {
        assetRes = await env.ASSETS.fetch(request);
      }
      const headers = new Headers(assetRes.headers);
      headers.set('Content-Security-Policy', ADSTERRA_FRAME_CSP);
      headers.set('X-Robots-Tag', 'noindex, nofollow');
      headers.set('Cache-Control', 'public, max-age=3600');
      return new Response(assetRes.body, {
        status: assetRes.status,
        statusText: assetRes.statusText,
        headers,
      });
    }

    // 4. Delegate static assets & SPA routes to Cloudflare Assets binding
    if (env.ASSETS) {
      return env.ASSETS.fetch(request);
    }

    return new Response('PredictPro Worker Running', { status: 200 });
  },
};
