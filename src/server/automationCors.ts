/**
 * Trusted-Origin CORS Helper for Authenticated Admin & Cron Endpoints
 * Never emits wildcard '*' on credentialed or admin/cron endpoints.
 */

const TRUSTED_EXACT_ORIGINS = new Set([
  'https://www.predictpro.guru',
  'https://predictpro.guru',
  'http://localhost:3000',
  'http://127.0.0.1:3000',
]);

export function resolveTrustedCorsOrigin(originHeader?: string | string[] | null): string {
  const raw = Array.isArray(originHeader) ? originHeader[0] : originHeader;
  const trimmed = String(raw || '').trim();
  if (!trimmed) return 'https://www.predictpro.guru';

  try {
    const parsed = new URL(trimmed);
    const origin = parsed.origin;
    if (TRUSTED_EXACT_ORIGINS.has(origin)) {
      return origin;
    }
    if (
      parsed.protocol === 'https:' &&
      (parsed.hostname.endsWith('.run.app') ||
        parsed.hostname.endsWith('.vercel.app') ||
        parsed.hostname.endsWith('.onrender.com') ||
        parsed.hostname.endsWith('.predictpro.guru'))
    ) {
      return origin;
    }
  } catch {
    // invalid origin string
  }

  return 'https://www.predictpro.guru';
}

export function buildTrustedCorsHeaders(
  originHeader?: string | string[] | null,
  methods = 'GET, POST, OPTIONS'
): Record<string, string> {
  return {
    'Access-Control-Allow-Origin': resolveTrustedCorsOrigin(originHeader),
    'Access-Control-Allow-Methods': methods,
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, x-cron-secret',
    'Vary': 'Origin',
  };
}
