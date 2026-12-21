/**
 * Cloudflare Pages Function for /mcp endpoint
 */
import mcpHandler from '../src/api/mcp';

export async function onRequest(context: {
  request: Request;
  env?: Record<string, unknown>;
}): Promise<Response> {
  if (context.env && typeof process !== 'undefined' && process.env) {
    for (const [key, value] of Object.entries(context.env)) {
      if (typeof value === 'string' && value.length > 0 && !process.env[key]) {
        process.env[key] = value;
      }
    }
  }
  return mcpHandler(context.request);
}
