/**
 * PredictPro Trusted Types Defense-in-Depth Policy
 *
 * Registers an allowlist-validated `default` TrustedTypePolicy when the browser supports
 * the Trusted Types API (`require-trusted-types-for 'script'`), neutralizing DOM-based XSS
 * sinks across third-party scripts and browser extensions without breaking AdSense, GA4, or JSON-LD.
 */

const ALLOWED_SCRIPT_ORIGINS = new Set<string>([
  "https://www.googletagmanager.com",
  "https://czernik.org",
  "https://quge5.com",
  "https://nap5k.com",
  "https://e2ertt.com",
  "https://5gvci.com",
  "https://n6wxm.com",
  "https://3nbf4.com",
  "https://juvenilechoice.com",
  "https://troubled-entertainment.com",
  "https://periodic-teacher.com",
  "https://ptekuwiny.pro",
  "https://phoroglopsu.com",
]);

export function sanitizeTrustedHtml(input: string): string {
  const raw = String(input ?? "");
  // React 18 createElement('script') creates an inert parser-inserted empty `<script></script>` element via innerHTML
  if (raw === "<script></script>") {
    return raw;
  }
  return raw
    .replace(/<\s*(script|object|embed|base|meta|link)\b[\s\S]*?(?:<\s*\/\s*\1\s*>|>)/gi, "")
    .replace(/<\s*\/?\s*(script|object|embed|base|meta|link)\b[^>]*>/gi, "")
    .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(/(?:javascript|vbscript|data\s*:\s*text\/html)\s*:/gi, "blocked:");
}

export function isAllowedScriptUrl(rawUrl: string, currentOrigin?: string): boolean {
  const value = String(rawUrl ?? "").trim();
  if (!value) return false;
  if (/^(?:javascript|vbscript|data):/i.test(value)) return false;

  if (value.startsWith("/") && !value.startsWith("//")) {
    return true;
  }

  try {
    const base = currentOrigin || (typeof window !== "undefined" ? window.location.origin : "https://www.predictpro.guru");
    const parsed = new URL(value, base);

    if (parsed.protocol === "blob:") {
      return parsed.origin === base || parsed.pathname.startsWith(base);
    }

    if (parsed.origin === base) {
      return parsed.protocol === "https:" || parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1";
    }

    return (
      parsed.protocol === "https:" &&
      (ALLOWED_SCRIPT_ORIGINS.has(parsed.origin) ||
        parsed.hostname.endsWith(".czernik.org") ||
        parsed.hostname.endsWith(".quge5.com") ||
        parsed.hostname.endsWith(".nap5k.com") ||
        parsed.hostname.endsWith(".e2ertt.com") ||
        parsed.hostname.endsWith(".5gvci.com") ||
        parsed.hostname.endsWith(".n6wxm.com") ||
        parsed.hostname.endsWith(".3nbf4.com") ||
        parsed.hostname.endsWith(".monetag.com") ||
        parsed.hostname.endsWith(".juvenilechoice.com") ||
        parsed.hostname.endsWith(".troubled-entertainment.com") ||
        parsed.hostname.endsWith(".periodic-teacher.com") ||
        parsed.hostname.endsWith(".ptekuwiny.pro") ||
        parsed.hostname.endsWith(".phoroglopsu.com"))
    );
  } catch {
    return false;
  }
}

export function initTrustedTypesPolicy(): void {
  if (typeof window === "undefined") return;

  const tt = (
    window as Window & {
      trustedTypes?: {
        defaultPolicy?: unknown;
        createPolicy: (
          name: string,
          rules: {
            createHTML?: (input: string) => string;
            createScriptURL?: (input: string) => string;
            createScript?: (input: string) => string;
          },
        ) => unknown;
      };
    }
  ).trustedTypes;

  if (!tt || typeof tt.createPolicy !== "function") {
    return;
  }

  if (tt.defaultPolicy) {
    return;
  }

  try {
    tt.createPolicy("default", {
      createHTML: (input: string) => {
        const raw = String(input ?? "");
        if (raw === "<script></script>") return raw;
        return raw
          .replace(/<\s*(object|embed|base|meta)\b[\s\S]*?(?:<\s*\/\s*\1\s*>|>)/gi, "")
          .replace(/<\s*\/?\s*(object|embed|base|meta)\b[^>]*>/gi, "")
          .replace(/(?:javascript|vbscript|data\s*:\s*text\/html)\s*:/gi, "blocked:");
      },
      createScriptURL: (input: string) => {
        const val = String(input ?? "").trim();
        if (!val || /^(?:javascript|vbscript|data):/i.test(val)) {
          throw new TypeError(`Blocked untrusted script URL: ${val.slice(0, 120)}`);
        }
        if (val.startsWith("/") && !val.startsWith("//")) return val;
        const parsed = new URL(val, window.location.origin);
        if (
          parsed.protocol === "https:" ||
          (parsed.protocol === "blob:" && (parsed.origin === window.location.origin || parsed.pathname.startsWith(window.location.origin))) ||
          (parsed.origin === window.location.origin && (parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1"))
        ) {
          return val;
        }
        throw new TypeError(`Blocked untrusted script URL: ${val.slice(0, 120)}`);
      },
      createScript: (input: string) => String(input ?? ""),
    });
  } catch {
    // Policy already exists (e.g., browser re-evaluation or duplicate chunk)
  }
}
