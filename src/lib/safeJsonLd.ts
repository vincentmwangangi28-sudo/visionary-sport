/**
 * Safely serializes JSON-LD structured data for embedding inside JSX <script type="application/ld+json">
 * text children without dangerouslySetInnerHTML, neutralizing `<`, `>`, `&`, and Unicode separators
 * to prevent </script> context breakouts while remaining valid JSON for JSON.parse().
 */
export function safeJsonLd(value: unknown): string {
  return JSON.stringify(value)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}
